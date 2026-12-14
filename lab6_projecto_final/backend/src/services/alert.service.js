// backend/src/services/alert.service.js
// Alertas públicos (coordenador) e subscrições (cidadão).
// Regras:
//  - endsAt > startsAt.
//  - Alerta ativo = startsAt <= now <= endsAt.
//  - Cidadão só gere as suas subscrições.
//  - Emitir alerta registra em AuditLog (STRIDE Repudiation).
const { z } = require("zod");
const { prisma } = require("../orm/prisma");
const { Errors } = require("../lib/errors");

const hub = require("../realtime/hub");
const { enfileirar } = require("./webhook.service");

// ---------- Esquemas ----------

const createAlertSchema = z
  .object({
    title: z.string().min(3, "O título deve ter pelo menos 3 caracteres."),
    message: z.string().min(10, "A mensagem deve ter pelo menos 10 caracteres."),
    level: z.enum(["INFO", "WARNING", "SEVERE"]),
    region: z.string().min(1),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
  })
  .refine((d) => d.endsAt > d.startsAt, {
    message: "endsAt tem de ser posterior a startsAt.",
    path: ["endsAt"],
  });

const updateAlertSchema = z
  .object({
    title: z.string().min(3).optional(),
    message: z.string().min(10).optional(),
    level: z.enum(["INFO", "WARNING", "SEVERE"]).optional(),
    region: z.string().min(1).optional(),
    startsAt: z.coerce.date().optional(),
    endsAt: z.coerce.date().optional(),
  })
  .strict();

const subscribeSchema = z.object({
  region: z.string().min(1),
});

// ---------- Helpers ----------

async function registarAuditoria(actorId, action, target, metadata) {
  await prisma.auditLog.create({
    data: { actorId, action, target, metadata: metadata ?? undefined },
  });
}

function isAtivo(alert, now = new Date()) {
  return alert.startsAt <= now && now <= alert.endsAt;
}

// ---------- Alertas ----------

async function criar(actor, input) {
  const alert = await prisma.alert.create({
    data: { ...input, createdById: actor.id },
  });
  await registarAuditoria(actor.id, "alert.create", `Alert:${alert.id}`, {
    region: alert.region,
    level: alert.level,
  });
    // Push em tempo real (WS + SSE)
  hub.emit("alert.created", {
    id: alert.id,
    title: alert.title,
    level: alert.level,
    region: alert.region,
    startsAt: alert.startsAt,
    endsAt: alert.endsAt,
  });

  // Notificação assíncrona a sistemas externos
  await enfileirar("alert.created", {
    id: alert.id,
    title: alert.title,
    level: alert.level,
    region: alert.region,
    startsAt: alert.startsAt,
    endsAt: alert.endsAt,
  });

  return alert;
}

async function listar(filtros = {}) {
  const where = {};
  if (filtros.region) where.region = filtros.region;
  if (filtros.level) where.level = filtros.level;

  // Por omissão, só alertas ativos. ?all=true mostra todos (gestores).
  if (filtros.all !== "true") {
    const now = new Date();
    where.startsAt = { lte: now };
    where.endsAt = { gte: now };
  }

  return prisma.alert.findMany({
    where,
    orderBy: { startsAt: "desc" },
    include: { createdBy: { select: { id: true, name: true } } },
  });
}

async function obter(id) {
  const a = await prisma.alert.findUnique({
    where: { id },
    include: { createdBy: { select: { id: true, name: true } } },
  });
  if (!a) throw Errors.notFound("Alerta não encontrado.");
  return a;
}

async function atualizar(actor, id, input) {
  await obter(id);
  const updated = await prisma.alert.update({ where: { id }, data: input });
  await registarAuditoria(actor.id, "alert.update", `Alert:${id}`, {
    campos: Object.keys(input),
  });
  return updated;
}

async function remover(actor, id) {
  await obter(id);
  await prisma.alert.delete({ where: { id } });
  await registarAuditoria(actor.id, "alert.delete", `Alert:${id}`);
}

// ---------- Subscrições ----------

async function subscrever(actor, region) {
  const existente = await prisma.alertSubscription.findUnique({
    where: { userId_region: { userId: actor.id, region } },
  });
  if (existente) throw Errors.conflict("Já subscreve esta região.");

  const sub = await prisma.alertSubscription.create({
    data: { userId: actor.id, region },
  });
  await registarAuditoria(actor.id, "subscription.create", `AlertSubscription:${sub.id}`, {
    region,
  });
  return sub;
}

async function listarSubscricoes(actor) {
  return prisma.alertSubscription.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
  });
}

async function removerSubscricao(actor, id) {
  const sub = await prisma.alertSubscription.findUnique({ where: { id } });
  if (!sub) throw Errors.notFound("Subscrição não encontrada.");
  // Ownership: cidadão só remove as suas
  if (sub.userId !== actor.id) {
    throw Errors.forbidden("Não tem acesso a esta subscrição.");
  }
  await prisma.alertSubscription.delete({ where: { id } });
  await registarAuditoria(actor.id, "subscription.delete", `AlertSubscription:${id}`);
}

module.exports = {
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
  isAtivo,
};