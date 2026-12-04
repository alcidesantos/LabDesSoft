import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProjectosPage from '../pages/ProjectosPage';
import * as AuthContext from '../contexts/AuthContext';
import * as UseProjectos from '../hooks/useProjectos';

vi.mock('../contexts/AuthContext');
vi.mock('../hooks/useProjectos');

describe('ProjectosPage', () => {
  beforeEach(() => {
    UseProjectos.useProjectos.mockReturnValue({
      data: [], loading: false, error: null, refetch: vi.fn()
    });
  });

  it('mostra botão Novo projeto para admin', () => {
    AuthContext.useAuth.mockReturnValue({ user: { role: 'admin' } });
    render(
      <MemoryRouter>
        <ProjectosPage />
      </MemoryRouter>
    );
    expect(screen.getByText('+ Novo projeto')).toBeInTheDocument();
  });

  it('não mostra botão Novo projeto para user', () => {
    AuthContext.useAuth.mockReturnValue({ user: { role: 'user' } });
    render(
      <MemoryRouter>
        <ProjectosPage />
      </MemoryRouter>
    );
    expect(screen.queryByText('+ Novo projeto')).not.toBeInTheDocument();
  });
});