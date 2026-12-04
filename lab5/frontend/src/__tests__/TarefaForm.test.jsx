import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import TarefaFormPage from '../pages/TarefaFormPage';
import { AuthProvider } from '../contexts/AuthContext';
import { AppDataProvider } from '../contexts/AppDataContext';
import { ToastProvider } from '../contexts/ToastContext';
import { tarefasApi } from '../api/tarefas';
import { projectosApi } from '../api/projectos';
import { utilizadoresApi } from '../api/utilizadores';
import { authApi } from '../api/auth';
import { setToken } from '../api/client';

vi.mock('../api/tarefas');
vi.mock('../api/projectos');
vi.mock('../api/utilizadores');
vi.mock('../api/auth');

function renderComProviders(ui, { initialEntries = ['/tarefas/nova'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <AppDataProvider>
            <Routes>{ui}</Routes>
          </AppDataProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('TarefaFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    // Simular sessão activa (o AppDataProvider só carrega se houver user)
    setToken('token-de-teste');
    authApi.me.mockResolvedValue({
      id: 1,
      nome: 'Ana',
      email: 'ana@exemplo.pt',
      role: 'admin',
    });
    projectosApi.listar.mockResolvedValue([{ id: 1, nome: 'Projeto 1' }]);
    utilizadoresApi.opcoes.mockResolvedValue([{ id: 1, nome: 'User 1' }]);
    tarefasApi.criar.mockResolvedValue({ id: 1 });
    tarefasApi.obter.mockResolvedValue({
      id: 1,
      titulo: 'Tarefa X',
      estado: 'aberta',
      prioridade: 'media',
      id_projecto: 1,
      id_utilizador: 1,
    });
    tarefasApi.atualizar.mockResolvedValue({ id: 1 });
  });

  it('mostra erros de validação se submetido vazio', async () => {
    renderComProviders(
      <>
        <Route path="/tarefas/nova" element={<TarefaFormPage />} />
        <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
      </>
    );

    await waitFor(() => expect(screen.getByLabelText(/Projecto/i)).toBeInTheDocument());
    // Esperar que os projectos estejam carregados (option com value "1")
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Projeto 1' })).toBeInTheDocument()
    );

    await userEvent.click(screen.getByRole('button', { name: /Criar tarefa/i }));

    await waitFor(() => {
      expect(screen.getByText('O título não pode estar vazio')).toBeInTheDocument();
    });
    expect(tarefasApi.criar).not.toHaveBeenCalled();
  });

  it('submete com sucesso e navega para a lista', async () => {
    renderComProviders(
      <>
        <Route path="/tarefas/nova" element={<TarefaFormPage />} />
        <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
      </>
    );

    // Esperar que os projectos estejam carregados
    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'Projeto 1' })).toBeInTheDocument()
    );

    await userEvent.type(screen.getByLabelText(/Título/i), 'Nova tarefa');
    await userEvent.selectOptions(screen.getByLabelText(/Projecto/i), '1');

    await userEvent.click(screen.getByRole('button', { name: /Criar tarefa/i }));

    await waitFor(() => expect(tarefasApi.criar).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText('Lista de Tarefas')).toBeInTheDocument());
  });

  it('em modo edição, pré-preenche o formulário', async () => {
    renderComProviders(
      <>
        <Route path="/tarefas/:id/editar" element={<TarefaFormPage />} />
        <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
      </>,
      { initialEntries: ['/tarefas/1/editar'] }
    );

    await waitFor(() => expect(screen.getByLabelText(/Título/i)).toHaveValue('Tarefa X'));
  });
});