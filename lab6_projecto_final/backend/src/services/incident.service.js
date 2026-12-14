// backend/src/services/incident.service.js
const { z } = require("zod");
const { prisma } = require("../orm/prisma");
const { Errors } = require("../lib/errors");

const hub = require("../realtime/hub");
const { enfileirar } = require("./webhook.service");

// ---------- Esquemas de validação ----------

const createIncidentSchema = z.object({
  title: z.string().min(3, "O título deve ter pelo menos 3 caracteres."),
  description: z.string().min(10, "A descrição deve ter pelo menos 10 caracteres."),
  type: z.enum(["FLOOD", "FIRE", "EARTHQUAKE", "STORM", "OTHER"]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  region: z.string().min(1, "A região é obrigatória."),
});

const updateIncidentSchema = z
  .object({
    title: z.string().min(3).optional(),
    description: z.string().min(10).optional(),
    type: z.enum(["FLOOD", "FIRE", "EARTHQUAKE", "STORM", "OTHER"]).optional(),
    severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
    status: z
      .enum(["REPORTED", "TRIAGED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"])
      .optional(),
    region: z.string().min(1).optional(),
  })
  .strict(); // rejeita campos desconhecidos (ex.: reportedById forjado)

const closeIncidentSchema = z.object({
  resolutionNotes: z.string().min(5, "As notas de resolução são obrigatórias."),
});

const assignIncidentSchema = z.object({
  assignedToId: z.string().min(1),
});

// ---------- Helpers ----------

const ESTADOS_TERMINAIS = ["CLOSED", "REJECTED"];

function isGestor(role) {
  return role === "OPERATOR" || role === "COORDINATOR";
}

function isCoordenador(role) {
  return role === "COORDINATOR";
}

async function registarAuditoria(actorId, action, target, metadata) {
  await prisma.auditLog.create({
    data: { actorId, action, target, metadata: metadata ?? undefined },
  });
}

// ---------- Operações ----------

async function criar(actor, input) {
  const incident = await prisma.incident.create({
    data: {
      ...input,
      severity: input.severity ?? "MEDIUM",
      status: "REPORTED",
      reportedById: actor.id, // vem do token, nunca do corpo
    },
  });
  await registarAuditoria(actor.id, "incident.create", `Incident:${incident.id}`);
  return incident;
}

async function listar(actor, filtros = {}) {
  const where = {};

  // Cidadão só vê as suas ocorrências
  if (actor.role === "CITIZEN") {
    where.reportedById = actor.id;
  }

  if (filtros.status) where.status = filtros.status;
  if (filtros.region) where.region = filtros.region;
  if (filtros.type) where.type = filtros.type;

  return prisma.incident.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { assignedTo: { select: { id: true, name: true } } },
  });
}

async function obter(actor, id) {
  const incident = await prisma.incident.findUnique({
    where: { id },
    include: {
      reportedBy: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });

  if (!incident) throw Errors.notFound("Ocorrência não encontrada.");

  // Cidadão só vê a sua
  if (actor.role === "CITIZEN" && incident.reportedById !== actor.id) {
    throw Errors.forbidden("Não tem acesso a esta ocorrência.");
  }

  return incident;
}

async function atualizar(actor, id, input) {
  const incident = await obter(actor, id);

  if (ESTADOS_TERMINAIS.includes(incident.status)) {
    throw Errors.conflict("Ocorrência em estado terminal não pode ser alterada.");
  }

  // Cidadão só pode editar enquanto REPORTED
  if (actor.role === "CITIZEN" && incident.status !== "REPORTED") {
    throw Errors.forbidden(
      "Só pode editar a ocorrência enquanto estiver no estado REPORTED.",
    );
  }

  // Cidadão não pode alterar status/severity (só gestores)
  if (actor.role === "CITIZEN") {
    if (input.status || input.severity) {
      throw Errors.forbidden("Não tem permissão para alterar estado ou severidade.");
    }
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: input,
  });
  await registarAuditoria(actor.id, "incident.update", `Incident:${id}`, {
    campos: Object.keys(input),
  });
  return updated;
}

async function atribuir(actor, id, assignedToId) {
  if (!isCoordenador(actor.role)) {
    throw Errors.forbidden("Apenas coordenadores podem atribuir ocorrências.");
  }

  const incident = await obter(actor, id);

  if (ESTADOS_TERMINAIS.includes(incident.status)) {
    throw Errors.conflict("Ocorrência em estado terminal não pode ser atribuída.");
  }

  const operador = await prisma.user.findUnique({ where: { id: assignedToId } });
  if (!operador || operador.role !== "OPERATOR") {
    throw Errors.validation(null, "O utilizador indicado não é um operador válido.");
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: { assignedToId },
  });
  await registarAuditoria(actor.id, "incident.assign", `Incident:${id}`, {
    assignedToId,
  });
  return updated;
}

async function fechar(actor, id, resolutionNotes) {
  if (!isCoordenador(actor.role)) {
    throw Errors.forbidden("Apenas coordenadores podem fechar ocorrências.");
  }

  const incident = await obter(actor, id);

  if (ESTADOS_TERMINAIS.includes(incident.status)) {
    throw Errors.conflict("Ocorrência já está num estado terminal.");
  }

  const updated = await prisma.incident.update({
    where: { id },
    data: {
      status: "CLOSED",
      closedAt: new Date(),
      resolutionNotes,
    },
  });
  await registarAuditoria(actor.id, "incident.close", `Incident:${id}`);

  hub.emit("incident.status_changed", {
    id: updated.id,
    status: updated.status,
    title: updated.title,
    region: updated.region,
  });

  await enfileirar("incident.closed", {
    id: updated.id,
    title: updated.title,
    region: updated.region,
    closedAt: updated.closedAt,
  });

  return updated;
}

module.exports = {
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
  isGestor,
  isCoordenador,
};