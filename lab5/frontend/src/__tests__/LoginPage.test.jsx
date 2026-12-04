import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import { authApi } from '../api/auth';

vi.mock('../api/auth');

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
  });

  it('renderiza email, password e botão', () => {
    renderLogin();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Entrar/i })).toBeInTheDocument();
  });

  it('mostra erros de validação se submetido vazio', async () => {
    renderLogin();
    await userEvent.click(screen.getByRole('button', { name: /Entrar/i }));
    await waitFor(() => {
      expect(screen.getByText('O email é obrigatório')).toBeInTheDocument();
      expect(screen.getByText('A password é obrigatória')).toBeInTheDocument();
    });
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('submete com sucesso e navega para /tarefas', async () => {
    authApi.login.mockResolvedValue({
      token: 'token-falso',
      user: { id: 1, nome: 'Ana', email: 'ana@exemplo.pt', role: 'admin' },
    });

    renderLogin();
    await userEvent.type(screen.getByLabelText(/Email/i), 'ana@exemplo.pt');
    await userEvent.type(screen.getByLabelText(/Password/i), 'password123');
    await userEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    await waitFor(() => expect(screen.getByText('Lista de Tarefas')).toBeInTheDocument());
  });

  it('mostra "Credenciais inválidas" quando o login falha', async () => {
    authApi.login.mockRejectedValue(
      Object.assign(new Error('Credenciais inválidas'), { status: 401, code: 'CREDENCIAIS_INVALIDAS' })
    );

    renderLogin();
    await userEvent.type(screen.getByLabelText(/Email/i), 'ana@exemplo.pt');
    await userEvent.type(screen.getByLabelText(/Password/i), 'errada');
    await userEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciais inválidas')).toBeInTheDocument();
    });
  });
});