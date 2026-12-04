import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { authApi } from '../api/auth';
import { getToken, setToken, limparToken } from '../api/client';

vi.mock('../api/auth');

function Consumidor() {
  const { user, loading, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="user">{user ? user.nome : 'null'}</span>
      <button onClick={() => login('ana@exemplo.pt', 'password123')}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('useAuth fora do provider lança erro', () => {
    const originalError = console.error;
    console.error = () => {};
    expect(() => render(<Consumidor />)).toThrow();
    console.error = originalError;
  });

  it('login guarda token e user no localStorage', async () => {
    authApi.login.mockResolvedValue({
      token: 'token-falso',
      user: { id: 1, nome: 'Ana', email: 'ana@exemplo.pt', role: 'admin' },
    });

    render(
      <AuthProvider>
        <Consumidor />
      </AuthProvider>
    );

    await act(async () => {
      screen.getByText('login').click();
    });

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('Ana'));
    expect(getToken()).toBe('token-falso');
  });

  it('logout limpa token e user', async () => {
    setToken('token-falso');
    localStorage.setItem('lab5_user', JSON.stringify({ id: 1, nome: 'Ana' }));
    authApi.me.mockResolvedValue({ id: 1, nome: 'Ana', email: 'ana@exemplo.pt', role: 'admin' });

    render(
      <AuthProvider>
        <Consumidor />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('Ana'));

    await act(async () => {
      screen.getByText('logout').click();
    });

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('null'));
    expect(getToken()).toBeNull();
    expect(localStorage.getItem('lab5_user')).toBeNull();
  });
});