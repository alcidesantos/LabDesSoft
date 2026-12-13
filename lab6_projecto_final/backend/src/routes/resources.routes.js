// backend/src/routes/resources.routes.js
const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../lib/asyncHandler");
const {
  createResourceSchema,
  updateResourceSchema,
  allocateSchema,
  criar,
  listar,
  obter,
  atualizar,
  remover,
  alocar,
  libertar,
} = require("../services/resource.service");

const resourcesRouter = Router();
resourcesRouter.use(authenticate);

resourcesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const filtros = {
      status: req.query.status,
      region: req.query.region,
      kind: req.query.kind,
    };
    const resources = await listar(filtros);
    res.json({ resources });
  }),
);

resourcesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const resource = await obter(req.params.id);
    res.json({ resource });
  }),
);

resourcesRouter.post(
  "/",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const input = createResourceSchema.parse(req.body);
    const resource = await criar(input);
    res.status(201).json({ resource });
  }),
);

resourcesRouter.patch(
  "/:id",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const input = updateResourceSchema.parse(req.body);
    const resource = await atualizar(req.params.id, input);
    res.json({ resource });
  }),
);

resourcesRouter.delete(
  "/:id",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    await remover(req.params.id);
    res.status(204).send();
  }),
);

// Rotas aninhadas em /incidents
const incidentResourcesRouter = Router();
incidentResourcesRouter.use(authenticate);

incidentResourcesRouter.post(
  "/:id/resources",
  authorize("OPERATOR", "COORDINATOR"),
  asyncHandler(async (req, res) => {
    const { resourceId } = allocateSchema.parse(req.body);
    const log = await alocar(req.user, req.params.id, resourceId);
    res.status(201).json({ allocation: log });
  }),
);

incidentResourcesRouter.delete(
  "/:id/resources/:resourceId",
  authorize("OPERATOR", "COORDINATOR"),
  asyncHandler(async (req, res) => {
    const log = await libertar(req.user, req.params.id, req.params.resourceId);
    res.json({ allocation: log });
  }),
);

module.exports = { resourcesRouter, incidentResourcesRouter };