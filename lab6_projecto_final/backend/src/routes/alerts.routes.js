// backend/src/routes/alerts.routes.js
const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../lib/asyncHandler");
const {
  createAlertSchema,
  updateAlertSchema,
  subscribeSchema,
  criar,
  listar,
  obter,
  atualizar,
  remover,
  subscrever,
  listarSubscricoes,
  removerSubscricao,
} = require("../services/alert.service");

// ---------- Alertas ----------
const alertsRouter = Router();
alertsRouter.use(authenticate);

// Listar alertas (por omissão, só ativos; ?all=true mostra todos)
alertsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const filtros = {
      region: req.query.region,
      level: req.query.level,
      all: req.query.all,
    };
    const alerts = await listar(filtros);
    res.json({ alerts });
  }),
);

alertsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const alert = await obter(req.params.id);
    res.json({ alert });
  }),
);

// Criar: apenas coordenador
alertsRouter.post(
  "/",
  authorize("COORDINATOR"),
  asyncHandler(async (req, res) => {
    const input = createAlertSchema.parse(req.body);
    const alert = await criar(req.user, input);
    res.status(201).json({ alert });
  }),
);

alertsRouter.patch(
  "/:id",
  authorize("COORDINATOR"),
  asyncHandler(async (req, res) => {
    const input = updateAlertSchema.parse(req.body);
    const alert = await atualizar(req.user, req.params.id, input);
    res.json({ alert });
  }),
);

alertsRouter.delete(
  "/:id",
  authorize("COORDINATOR"),
  asyncHandler(async (req, res) => {
    await remover(req.user, req.params.id);
    res.status(204).send();
  }),
);

// ---------- Subscrições ----------
const subscriptionsRouter = Router();
subscriptionsRouter.use(authenticate);

subscriptionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const subscriptions = await listarSubscricoes(req.user);
    res.json({ subscriptions });
  }),
);

subscriptionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { region } = subscribeSchema.parse(req.body);
    const sub = await subscrever(req.user, region);
    res.status(201).json({ subscription: sub });
  }),
);

subscriptionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await removerSubscricao(req.user, req.params.id);
    res.status(204).send();
  }),
);

module.exports = { alertsRouter, subscriptionsRouter };