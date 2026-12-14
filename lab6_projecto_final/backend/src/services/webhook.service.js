// backend/src/services/webhook.service.js
// Registo de endpoints e enfileiramento de entregas.
// A entrega propriamente dita é feita pelo worker (async/worker.js).
const { z } = require("zod");
const { prisma } = require("../orm/prisma");
const { Errors } = require("../lib/errors");

const createWebhookSchema = z.object({
  name: z.string().min(2),
  url: z.string().url("URL inválido."),
  events: z.array(z.string().min(1)).min(1, "Pelo menos um evento."),
});

async function criar(actor, input) {
  // Gera segredo HMAC único por endpoint
  const crypto = require("crypto");
  const secret = crypto.randomBytes(32).toString("hex");

  const endpoint = await prisma.webhookEndpoint.create({
    data: { ...input, secret },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "webhook.create",
      target: `WebhookEndpoint:${endpoint.id}`,
    },
  });

  // O segredo só é devolvido UMA vez, na criação.
  return { ...endpoint, secret };
}

async function listar() {
  // Nunca devolver o segredo
  return prisma.webhookEndpoint.findMany({
    select: { id: true, name: true, url: true, events: true, active: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

async function remover(actor, id) {
  const ep = await prisma.webhookEndpoint.findUnique({ where: { id } });
  if (!ep) throw Errors.notFound("Endpoint não encontrado.");
  await prisma.webhookEndpoint.delete({ where: { id } });
  await prisma.auditLog.create({
    data: { actorId: actor.id, action: "webhook.delete", target: `WebhookEndpoint:${id}` },
  });
}

// Enfileira uma entrega para todos os endpoints ativos subscritos ao evento.
async function enfileirar(event, payload) {
  const endpoints = await prisma.webhookEndpoint.findMany({
    where: { active: true, events: { has: event } },
  });

  if (endpoints.length === 0) return;

  await prisma.webhookDelivery.createMany({
    data: endpoints.map((ep) => ({
      endpointId: ep.id,
      event,
      payload,
      status: "PENDING",
      nextAttemptAt: new Date(),
    })),
  });
}

module.exports = {
  createWebhookSchema,
  criar,
  listar,
  remover,
  enfileirar,
};