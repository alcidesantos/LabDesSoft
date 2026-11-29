import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import TarefaFormPage from '../pages/TarefaFormPage';
import { AppDataProvider } from '../contexts/AppDataContext';
import { ToastProvider } from '../contexts/ToastContext';
import { tarefasApi } from '../api/tarefas';
import { projectosApi } from '../api/projectos';
import { utilizadoresApi } from '../api/utilizadores';

// Mock das APIs
vi.mock('../api/tarefas');
vi.mock('../api/projectos');
vi.mock('../api/utilizadores');

describe('TarefaFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    projectosApi.listar.mockResolvedValue([{ id: 1, nome: 'Projeto 1' }]);
    utilizadoresApi.listar.mockResolvedValue([{ id: 1, nome: 'User 1' }]);
    tarefasApi.criar.mockResolvedValue({ id: 1 });
  });

  it('mostra erros de validação se submetido vazio', async () => {
    render(
      <MemoryRouter initialEntries={['/tarefas/nova']}>
        <ToastProvider>
          <AppDataProvider>
            <Routes>
              <Route path="/tarefas/nova" element={<TarefaFormPage />} />
              <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
            </Routes>
          </AppDataProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    // Esperar que os dados auxiliares carreguem
    await waitFor(() => expect(screen.getByLabelText(/Projecto/i)).toBeInTheDocument());

    // Clicar em submeter sem preencher o título
    await userEvent.click(screen.getByRole('button', { name: /Criar tarefa/i }));

    // Verificar erro de validação no título
    await waitFor(() => {
      expect(screen.getByText('O título não pode estar vazio')).toBeInTheDocument();
    });
    expect(tarefasApi.criar).not.toHaveBeenCalled();
  });

  it('submete com sucesso e navega para a lista', async () => {
    render(
      <MemoryRouter initialEntries={['/tarefas/nova']}>
        <ToastProvider>
          <AppDataProvider>
            <Routes>
              <Route path="/tarefas/nova" element={<TarefaFormPage />} />
              <Route path="/tarefas" element={<div>Lista de Tarefas</div>} />
            </Routes>
          </AppDataProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByLabelText(/Projecto/i)).toBeInTheDocument());

    // Preencher o formulário
    await userEvent.type(screen.getByLabelText(/Título/i), 'Tarefa Teste');
    await userEvent.selectOptions(screen.getByLabelText(/Projecto/i), '1');

    // Submeter
    await userEvent.click(screen.getByRole('button', { name: /Criar tarefa/i }));

    // Verificar que a API foi chamada e navegou
    await waitFor(() => {
      expect(tarefasApi.criar).toHaveBeenCalledWith(expect.objectContaining({
        titulo: 'Tarefa Teste',
        id_projecto: 1, // o register do select pode devolver string '1', mas o zod coerce no submit
      }));
    });
    await waitFor(() => expect(screen.getByText('Lista de Tarefas')).toBeInTheDocument());
  });
});