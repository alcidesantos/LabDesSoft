import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api, ApiError } from '../api/client';

describe('api/client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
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
});