// backend/src/routes/incidents.routes.js
const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../lib/asyncHandler");
const {
  createIncidentSchema,
  updateIncidentSchema,
  closeIncidentSchema,
  assignIncidentSchema,
  criar,
  listar,
  obter,
  atualizar,
  atribuir,
  fechar,
} = require("../services/incident.service");

const incidentsRouter = Router();

// Todas as rotas de ocorrências exigem autenticação.
incidentsRouter.use(authenticate);

// Criar ocorrência — qualquer utilizador autenticado (cidadão, operador, coordenador, admin)
incidentsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = createIncidentSchema.parse(req.body);
    const incident = await criar(req.user, input);
    res.status(201).json({ incident });
  }),
);

// Listar ocorrências — cidadão vê as suas; gestores veem todas
incidentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const filtros = {
      status: req.query.status,
      region: req.query.region,
      type: req.query.type,
    };
    const incidents = await listar(req.user, filtros);
    res.json({ incidents });
  }),
);

// Ver uma ocorrência
incidentsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const incident = await obter(req.user, req.params.id);
    res.json({ incident });
  }),
);

// Atualizar (parcial)
incidentsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const input = updateIncidentSchema.parse(req.body);
    const incident = await atualizar(req.user, req.params.id, input);
    res.json({ incident });
  }),
);

// Atribuir a um operador — apenas coordenador
incidentsRouter.post(
  "/:id/assign",
  authorize("COORDINATOR"),
  asyncHandler(async (req, res) => {
    const { assignedToId } = assignIncidentSchema.parse(req.body);
    const incident = await atribuir(req.user, req.params.id, assignedToId);
    res.json({ incident });
  }),
);

// Fechar — apenas coordenador
incidentsRouter.post(
  "/:id/close",
  authorize("COORDINATOR"),
  asyncHandler(async (req, res) => {
    const { resolutionNotes } = closeIncidentSchema.parse(req.body);
    const incident = await fechar(req.user, req.params.id, resolutionNotes);
    res.json({ incident });
  }),
);

module.exports = { incidentsRouter };