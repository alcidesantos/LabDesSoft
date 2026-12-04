import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api, ApiError, setToken, limparToken, getToken } from '../api/client';

describe('api/client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('faz GET e devolve JSON em 200', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => [{ id: 1 }],
    });
    const dados = await api.get('/tarefas');
    expect(dados).toEqual([{ id: 1 }]);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/tarefas'),
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('lança ApiError em 404 com code', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Tarefa não encontrada', code: 'NAO_ENCONTRADO' }),
    });
    await expect(api.get('/tarefas/999')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NAO_ENCONTRADO',
    });
  });

  it('lança ApiError de rede quando fetch falha', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.get('/tarefas')).rejects.toMatchObject({
      code: 'REDE',
      status: 0,
    });
  });

  it('envia Authorization: Bearer quando há token', async () => {
    setToken('token-de-teste');
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({}),
    });
    await api.get('/tarefas');
    const [, opcoes] = global.fetch.mock.calls[0];
    expect(opcoes.headers.Authorization).toBe('Bearer token-de-teste');
  });

  it('não envia Authorization quando não há token', async () => {
    limparToken();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({}),
    });
    await api.get('/tarefas');
    const [, opcoes] = global.fetch.mock.calls[0];
    expect(opcoes.headers.Authorization).toBeUndefined();
  });

  it('em 401 (fora do login) limpa o token', async () => {
    setToken('token-expirado');
    // Evitar que a atribuição a window.location.href rebente no jsdom
    const originalLocation = window.location;
    delete window.location;
    window.location = { ...originalLocation, href: '' };

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Não autenticado', code: 'NAO_AUTENTICADO' }),
    });

    await expect(api.get('/tarefas')).rejects.toMatchObject({ status: 401 });
    expect(getToken()).toBeNull();

    window.location = originalLocation;
  });

  it('204 No Content devolve null', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      headers: { get: () => '' },
    });
    const dados = await api.del('/tarefas/1');
    expect(dados).toBeNull();
  });
});