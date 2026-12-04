import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProjectoCard from '../components/ProjectoCard';
import * as AuthContext from '../contexts/AuthContext';

vi.mock('../contexts/AuthContext');

describe('ProjectoCard', () => {
  const projeto = { id: 1, nome: 'Projeto Teste', estado: 'ativo', descricao: 'Desc' };

  it('mostra botão Editar para admin', () => {
    AuthContext.useAuth.mockReturnValue({ user: { role: 'admin' } });
    render(
      <MemoryRouter>
        <ProjectoCard projecto={projeto} />
      </MemoryRouter>
    );
    expect(screen.getByText('Editar')).toBeInTheDocument();
  });

  it('não mostra botão Editar para user', () => {
    AuthContext.useAuth.mockReturnValue({ user: { role: 'user' } });
    render(
      <MemoryRouter>
        <ProjectoCard projecto={projeto} />
      </MemoryRouter>
    );
    expect(screen.queryByText('Editar')).not.toBeInTheDocument();
  });
});