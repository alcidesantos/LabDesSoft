const prisma = require('../prisma');
const asyncHandler = require('../middleware/asyncHandler');
const { podeGerirProjectos } = require('../autorizacao/projectos');
const { naoEncontrado } = require('../middleware/ownership');

const listar = asyncHandler(async (req, res) => {
  const { q, page, limit } = req.query;
  const where = q ? { nome: { contains: q, mode: 'insensitive' } } : {};

  // Forçar paginação mesmo sem query params (conforme 3.4)
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [total, items] = await Promise.all([
    prisma.projecto.count({ where }),
    prisma.projecto.findMany({ where, skip, take: limitNum, orderBy: { id: 'asc' } }),
  ]);
  
  return res.status(200).json({ 
    page: pageNum, 
    limit: limitNum, 
    total, 
    totalPages: Math.ceil(total / limitNum), 
    items 
  });
});

const obter = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err;
  }
  const projecto = await prisma.projecto.findUnique({ where: { id } });
  if (!projecto) return naoEncontrado(res, 'Projeto não encontrado');
  return res.status(200).json(projecto);
});

const criar = asyncHandler(async (req, res) => {
  if (!podeGerirProjectos(req.user)) {
    const err = new Error('Sem autorização para esta operação'); err.status = 403; err.code = 'SEM_AUTORIZACAO'; throw err;
  }
  
  // ALLOWLIST EXPLÍCITA (Prevenção de Mass Assignment)
  const dados = {
    nome: req.body.nome,
    descricao: req.body.descricao,
    estado: req.body.estado,
  };

  try {
    const novo = await prisma.projecto.create({ data: dados });
    return res.status(201).json(novo);
  } catch (error) {
    if (error.code === 'P2002') { const err = new Error('Projeto duplicado'); err.status = 409; err.code = 'CONFLITO'; throw err; }
    throw error;
  }
});

const atualizar = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  if (!podeGerirProjectos(req.user)) {
    const err = new Error('Sem autorização para esta operação'); err.status = 403; err.code = 'SEM_AUTORIZACAO'; throw err;
  }

  // ALLOWLIST EXPLÍCITA
  const dados = {
    nome: req.body.nome,
    descricao: req.body.descricao,
    estado: req.body.estado,
  };

  try {
    const atualizado = await prisma.projecto.update({ where: { id }, data: dados });
    return res.status(200).json(atualizado);
  } catch (error) {
    if (error.code === 'P2025') return naoEncontrado(res, 'Projeto não encontrado');
    throw error;
  }
});

const eliminar = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  if (!podeGerirProjectos(req.user)) {
    const err = new Error('Sem autorização para esta operação'); err.status = 403; err.code = 'SEM_AUTORIZACAO'; throw err;
  }
  try {
    await prisma.projecto.delete({ where: { id } });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return naoEncontrado(res, 'Projeto não encontrado');
    if (error.code === 'P2003') { const err = new Error('Não é possível eliminar: existem tarefas associadas a este projeto'); err.status = 409; err.code = 'CONFLITO_FK'; throw err; }
    throw error;
  }
});

const tarefasDoProjecto = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) { const err = new Error('O id deve ser um inteiro positivo'); err.status = 400; err.code = 'ID_INVALIDO'; throw err; }
  const projecto = await prisma.projecto.findUnique({ where: { id }, include: { tarefas: true } });
  if (!projecto) return naoEncontrado(res, 'Projeto não encontrado');
  return res.status(200).json(projecto.tarefas);
});

module.exports = { listar, obter, criar, atualizar, eliminar, tarefasDoProjecto };