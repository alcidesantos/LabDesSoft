import { describe, it, expect } from 'vitest';
import { tarefaSchema } from '../schemas/tarefa';
import { projectoSchema } from '../schemas/projecto';
import { utilizadorSchema, utilizadorUpdateSchema } from '../schemas/utilizador';
import { loginSchema } from '../schemas/auth';

describe('schemas', () => {
  it('tarefa válida', () => {
    const r = tarefaSchema.safeParse({
      titulo: 'Tarefa X',
      estado: 'aberta',
      prioridade: 'alta',
      id_projecto: 1,
      id_utilizador: 2,
    });
    expect(r.success).toBe(true);
  });

  it('tarefa inválida (título vazio, id negativo)', () => {
    const r = tarefaSchema.safeParse({
      titulo: '',
      estado: 'aberta',
      prioridade: 'alta',
      id_projecto: -1,
    });
    expect(r.success).toBe(false);
    expect(r.error.flatten().fieldErrors.titulo).toBeDefined();
    expect(r.error.flatten().fieldErrors.id_projecto).toBeDefined();
  });

  it('tarefa com id_utilizador opcional', () => {
    const r = tarefaSchema.safeParse({
      titulo: 'Tarefa Y',
      estado: 'aberta',
      prioridade: 'media',
      id_projecto: 1,
    });
    expect(r.success).toBe(true);
    expect(r.data.id_utilizador).toBeNull();
  });

  it('projeto válido', () => {
    const r = projectoSchema.safeParse({ nome: 'Projeto', estado: 'ativo' });
    expect(r.success).toBe(true);
    expect(r.data.descricao).toBe('');
  });

  it('projeto inválido (nome vazio)', () => {
    const r = projectoSchema.safeParse({ nome: '', estado: 'ativo' });
    expect(r.success).toBe(false);
  });

  it('utilizador válido (email normalizado)', () => {
    const r = utilizadorSchema.safeParse({
      nome: 'Ana',
      email: 'ANA@EXEMPLO.PT',
      password: 'password123',
      role: 'user',
    });
    expect(r.success).toBe(true);
    expect(r.data.email).toBe('ana@exemplo.pt');
  });

  it('utilizador inválido (email mal formado)', () => {
    const r = utilizadorSchema.safeParse({
      nome: 'Ana',
      email: 'nao-e-email',
      password: 'password123',
      role: 'user',
    });
    expect(r.success).toBe(false);
  });

  it('utilizador inválido (password fraca)', () => {
    const r = utilizadorSchema.safeParse({
      nome: 'Ana',
      email: 'ana@exemplo.pt',
      password: '12345678', // 8 chars, mas sem letras
      role: 'user',
    });
    expect(r.success).toBe(false);
    expect(r.error.flatten().fieldErrors.password).toBeDefined();
  });

  it('utilizadorUpdate válido sem password', () => {
    const r = utilizadorUpdateSchema.safeParse({
      nome: 'Ana',
      email: 'ana@exemplo.pt',
      role: 'admin',
    });
    expect(r.success).toBe(true);
  });

  it('login válido', () => {
    const r = loginSchema.safeParse({ email: 'ana@exemplo.pt', password: 'x' });
    expect(r.success).toBe(true);
  });

  it('login inválido (email mal formado)', () => {
    const r = loginSchema.safeParse({ email: 'nao-e-email', password: 'x' });
    expect(r.success).toBe(false);
    expect(r.error.flatten().fieldErrors.email).toBeDefined();
  });

  it('login inválido (password vazia)', () => {
    const r = loginSchema.safeParse({ email: 'ana@exemplo.pt', password: '' });
    expect(r.success).toBe(false);
    expect(r.error.flatten().fieldErrors.password).toBeDefined();
  });
});