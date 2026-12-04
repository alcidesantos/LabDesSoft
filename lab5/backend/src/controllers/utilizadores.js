const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const asyncHandler = require('../middleware/asyncHandler');

// Campos públicos (nunca incluir passwordHash)
const SELECT_PUBLICO = {
  id: true,
  nome: true,
  email: true,
  role: true,
};

const listar = asyncHandler(async (req, res) => {
  const { q, page, limit } = req.query;
  const where = q
    ? { OR: [{ nome: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] }
    : {};

  if (page !== undefined || limit !== undefined) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const [total, items] = await Promise.all([
      prisma.utilizador.count({ where }),
      prisma.utilizador.findMany({ where, skip, take: limitNum, orderBy: { id: 'asc' }, select: SELECT_PUBLICO }),
    ]);
    return res.status(200).json({ page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), items });
  }

  const utilizadores = await prisma.utilizador.findMany({ where, orderBy: { id: 'asc' }, select: SELECT_PUBLICO });
  return res.status(200).json(utilizadores);
});

const obter = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err;
  }
  const utilizador = await prisma.utilizador.findUnique({ where: { id }, select: SELECT_PUBLICO });
  if (!utilizador) { const err = new Error('Utilizador não encontrado'); err.status = 404; err.code = 'NAO_ENCONTRADO'; throw err; }
  return res.status(200).json(utilizador);
});

const criar = asyncHandler(async (req, res) => {
  const { nome, email, password, role } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const novo = await prisma.utilizador.create({
      data: { nome, email, passwordHash, role },
      select: SELECT_PUBLICO,
    });
    return res.status(201).json(novo);
  } catch (error) {
    if (error.code === 'P2002') { const err = new Error('Já existe um utilizador com este email'); err.status = 409; err.code = 'CONFLITO'; throw err; }
    throw error;
  }
});

const atualizar = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  const { nome, email, password, role } = req.body;
  const data = { nome, email, role };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);
  // Remover chaves undefined para não sobrescrever com null
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);
  try {
    const atualizado = await prisma.utilizador.update({ where: { id }, data, select: SELECT_PUBLICO });
    return res.status(200).json(atualizado);
  } catch (error) {
    if (error.code === 'P2025') { const err = new Error('Utilizador não encontrado'); err.status = 404; err.code = 'NAO_ENCONTRADO'; throw err; }
    if (error.code === 'P2002') { const err = new Error('Já existe um utilizador com este email'); err.status = 409; err.code = 'CONFLITO'; throw err; }
    throw error;
  }
});

const eliminar = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  try {
    await prisma.utilizador.delete({ where: { id } });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') { const err = new Error('Utilizador não encontrado'); err.status = 404; err.code = 'NAO_ENCONTRADO'; throw err; }
    if (error.code === 'P2003') { const err = new Error('Não é possível eliminar: existem tarefas associadas a este utilizador'); err.status = 409; err.code = 'CONFLITO_FK'; throw err; }
    throw error;
  }
});

const tarefasDoUtilizador = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  const utilizador = await prisma.utilizador.findUnique({ where: { id }, include: { tarefas: true } });
  if (!utilizador) { const err = new Error('Utilizador não encontrado'); err.status = 404; err.code = 'NAO_ENCONTRADO'; throw err; }
  return res.status(200).json(utilizador.tarefas);
});

// GET /api/utilizadores/opcoes — lista leve para dropdowns (qualquer autenticado)
const opcoes = asyncHandler(async (req, res) => {
  const utilizadores = await prisma.utilizador.findMany({
    orderBy: { nome: 'asc' },
    select: { id: true, nome: true },
  });
  return res.status(200).json(utilizadores);
});

module.exports = { listar, obter, criar, atualizar, eliminar, tarefasDoUtilizador, opcoes };