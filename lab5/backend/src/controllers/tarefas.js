const prisma = require('../prisma');
const asyncHandler = require('../middleware/asyncHandler');
const {
  ehAdmin,
  podeVerTarefa,
  podeEditarTarefa,
  podeEliminarTarefa,
  forcarDonoNoBody,
  forcarDonoNoUpdate,
} = require('../autorizacao/tarefas');
const { naoEncontrado } = require('../middleware/ownership');

// GET /api/tarefas?estado=&prioridade=&id_projecto=&id_utilizador=&q=&page=&limit=
const listar = asyncHandler(async (req, res) => {
  const { estado, prioridade, id_projecto, id_utilizador, q, page, limit } = req.query;

  const where = {};
  if (estado) where.estado = estado;
  if (prioridade) where.prioridade = prioridade;
  if (id_projecto) where.id_projecto = Number(id_projecto);
  if (q) where.titulo = { contains: q, mode: 'insensitive' };

  // Ownership: um user só vê as suas tarefas (ignora id_utilizador da query).
  if (ehAdmin(req.user)) {
    if (id_utilizador) where.id_utilizador = Number(id_utilizador);
  } else {
    where.id_utilizador = req.user.id;
  }

  if (page !== undefined || limit !== undefined) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const [total, items] = await Promise.all([
      prisma.tarefa.count({ where }),
      prisma.tarefa.findMany({ where, skip, take: limitNum, orderBy: { id: 'asc' } }),
    ]);
    return res.status(200).json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      items,
    });
  }

  const tarefas = await prisma.tarefa.findMany({ where, orderBy: { id: 'asc' } });
  return res.status(200).json(tarefas);
});

// GET /api/tarefas/:id
const obter = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('O id deve ser um inteiro positivo');
    err.status = 400;
    err.code = 'ID_INVALIDO';
    throw err;
  }

  const tarefa = await prisma.tarefa.findUnique({ where: { id } });
  if (!tarefa) return naoEncontrado(res, 'Tarefa não encontrada');
  if (!podeVerTarefa(req.user, tarefa)) return naoEncontrado(res, 'Tarefa não encontrada');

  return res.status(200).json(tarefa);
});

// POST /api/tarefas
const criar = asyncHandler(async (req, res) => {
  // Allowlist explícita (prevenção de Mass Assignment)
  const dados = {
    titulo: req.body.titulo,
    estado: req.body.estado,
    prioridade: req.body.prioridade,
    id_projecto: req.body.id_projecto,
    id_utilizador: req.body.id_utilizador,
  };

  // Ownership forçado
  const dadosForcados = forcarDonoNoBody(req.user, dados);
  try {
    const nova = await prisma.tarefa.create({ data: dadosForcados });
    try { require('../sse').emitir('tarefa-criada', nova); } catch (_) {}
    return res.status(201).json(nova);
  } catch (error) {
    if (error.code === 'P2003') {
      const err = new Error('id_projecto ou id_utilizador não existe');
      err.status = 400;
      err.code = 'FK_INVALIDA';
      throw err;
    }
    if (error.code === 'P2002') {
      const err = new Error('Tarefa duplicada');
      err.status = 409;
      err.code = 'CONFLITO';
      throw err;
    }
    throw error;
  }
});

// PUT /api/tarefas/:id
const atualizar = asyncHandler(async (req, res) => {
    // Allowlist explícita
  const dados = {
    titulo: req.body.titulo,
    estado: req.body.estado,
    prioridade: req.body.prioridade,
    id_projecto: req.body.id_projecto,
    id_utilizador: req.body.id_utilizador,
  };

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('O id deve ser um inteiro positivo');
    err.status = 400;
    err.code = 'ID_INVALIDO';
    throw err;
  }

  const existente = await prisma.tarefa.findUnique({ where: { id } });
  if (!existente) return naoEncontrado(res, 'Tarefa não encontrada');
  if (!podeEditarTarefa(req.user, existente)) return naoEncontrado(res, 'Tarefa não encontrada');

  // user não pode mudar id_utilizador
  const dadosForcados = forcarDonoNoUpdate(req.user, dados);

  try {
    const atualizada = await prisma.tarefa.update({ where: { id }, data: dadosForcados });
    try { require('../sse').emitir('tarefa-atualizada', atualizada); } catch (_) {}
    return res.status(200).json(atualizada);
  } catch (error) {
    if (error.code === 'P2025') return naoEncontrado(res, 'Tarefa não encontrada');
    if (error.code === 'P2003') {
      const err = new Error('id_projecto ou id_utilizador não existe');
      err.status = 400;
      err.code = 'FK_INVALIDA';
      throw err;
    }
    throw error;
  }
});

// DELETE /api/tarefas/:id
const eliminar = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    const err = new Error('O id deve ser um inteiro positivo');
    err.status = 400;
    err.code = 'ID_INVALIDO';
    throw err;
  }

  const existente = await prisma.tarefa.findUnique({ where: { id } });
  if (!existente) return naoEncontrado(res, 'Tarefa não encontrada');
  if (!podeEliminarTarefa(req.user, existente)) return naoEncontrado(res, 'Tarefa não encontrada');

  try {
    const removida = await prisma.tarefa.delete({ where: { id } });
    try { require('../sse').emitir('tarefa-apagada', { id: removida.id }); } catch (_) {}
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') return naoEncontrado(res, 'Tarefa não encontrada');
    throw error;
  }
});

module.exports = { listar, obter, criar, atualizar, eliminar };