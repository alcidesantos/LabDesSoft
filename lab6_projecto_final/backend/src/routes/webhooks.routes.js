// backend/src/routes/webhooks.routes.js
const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../lib/asyncHandler");
const {
  createWebhookSchema,
  criar,
  listar,
  remover,
} = require("../services/webhook.service");

const webhooksRouter = Router();
webhooksRouter.use(authenticate);

webhooksRouter.get(
  "/",
  authorize("ADMIN"),
  asyncHandler(async (_req, res) => {
    const endpoints = await listar();
    res.json({ endpoints });
  }),
);

webhooksRouter.post(
  "/",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const input = createWebhookSchema.parse(req.body);
    const endpoint = await criar(req.user, input);
    res.status(201).json({ endpoint });
  }),
);

webhooksRouter.delete(
  "/:id",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    await remover(req.user, req.params.id);
    res.status(204).send();
  }),
);

module.exports = { webhooksRouter };