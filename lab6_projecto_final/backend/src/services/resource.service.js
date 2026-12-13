// backend/src/services/resource.service.js
// Catálogo de recursos (admin), alocação/libertação (operador/coordenador).
// Regras de negócio:
//  - Só recursos AVAILABLE podem ser alocados.
//  - Um recurso está alocado a no máximo uma ocorrência ativa.
//  - Libertar devolve a AVAILABLE e regista no histórico.
const { z } = require("zod");
const { prisma } = require("../orm/prisma");
const { Errors } = require("../lib/errors");

const createResourceSchema = z.object({
  name: z.string().min(2),
  kind: z.enum(["TEAM", "VEHICLE", "SHELTER"]),
  capacity: z.number().int().positive().optional(),
  region: z.string().min(1),
});

const updateResourceSchema = z
  .object({
    name: z.string().min(2).optional(),
    kind: z.enum(["TEAM", "VEHICLE", "SHELTER"]).optional(),
    capacity: z.number().int().positive().optional(),
    status: z.enum(["AVAILABLE", "DEPLOYED", "MAINTENANCE", "FULL"]).optional(),
    region: z.string().min(1).optional(),
  })
  .strict();

const allocateSchema = z.object({
  resourceId: z.string().min(1),
});

const ESTADOS_TERMINAIS = ["CLOSED", "REJECTED"];

async function registarAuditoria(actorId, action, target, metadata) {
  await prisma.auditLog.create({
    data: { actorId, action, target, metadata: metadata ?? undefined },
  });
}

async function criar(input) {
  if (input.kind === "SHELTER" && !input.capacity) {
    throw Errors.validation(null, "Abrigos exigem capacidade.");
  }
  if (input.kind !== "SHELTER" && input.capacity) {
    throw Errors.validation(null, "Apenas abrigos têm capacidade.");
  }
  return prisma.resource.create({ data: input });
}

async function listar(filtros = {}) {
  const where = {};
  if (filtros.status) where.status = filtros.status;
  if (filtros.region) where.region = filtros.region;
  if (filtros.kind) where.kind = filtros.kind;
  return prisma.resource.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { currentIncident: { select: { id: true, title: true } } },
  });
}

async function obter(id) {
  const r = await prisma.resource.findUnique({
    where: { id },
    include: { currentIncident: { select: { id: true, title: true } } },
  });
  if (!r) throw Errors.notFound("Recurso não encontrado.");
  return r;
}

async function atualizar(id, input) {
  await obter(id);
  return prisma.resource.update({ where: { id }, data: input });
}

async function remover(id) {
  const r = await obter(id);
  if (r.currentIncidentId) {
    throw Errors.conflict("Não é possível remover um recurso alocado.");
  }
  await prisma.resource.delete({ where: { id } });
}

async function alocar(actor, incidentId, resourceId) {
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw Errors.notFound("Ocorrência não encontrada.");
  if (ESTADOS_TERMINAIS.includes(incident.status)) {
    throw Errors.conflict("Ocorrência em estado terminal não aceita recursos.");
  }
  if (!["TRIAGED", "IN_PROGRESS"].includes(incident.status)) {
    throw Errors.conflict("Só ocorrências TRIAGED ou IN_PROGRESS aceitam recursos.");
  }

  const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
  if (!resource) throw Errors.notFound("Recurso não encontrado.");
  if (resource.status !== "AVAILABLE") {
    throw Errors.conflict("O recurso não está disponível.");
  }
  if (resource.currentIncidentId) {
    throw Errors.conflict("O recurso já está alocado a outra ocorrência.");
  }

  const [, log] = await prisma.$transaction([
    prisma.resource.update({
      where: { id: resourceId },
      data: { status: "DEPLOYED", currentIncidentId: incidentId },
    }),
    prisma.allocationLog.create({
      data: {
        incidentId,
        resourceId,
        action: "ASSIGNED",
        performedById: actor.id,
      },
    }),
  ]);

  await registarAuditoria(actor.id, "resource.assign", `Resource:${resourceId}`, {
    incidentId,
  });
  return log;
}

async function libertar(actor, incidentId, resourceId) {
  const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
  if (!resource) throw Errors.notFound("Recurso não encontrado.");
  if (resource.currentIncidentId !== incidentId) {
    throw Errors.conflict("O recurso não está alocado a esta ocorrência.");
  }

  const [, log] = await prisma.$transaction([
    prisma.resource.update({
      where: { id: resourceId },
      data: { status: "AVAILABLE", currentIncidentId: null },
    }),
    prisma.allocationLog.create({
      data: {
        incidentId,
        resourceId,
        action: "RELEASED",
        performedById: actor.id,
      },
    }),
  ]);

  await registarAuditoria(actor.id, "resource.release", `Resource:${resourceId}`, {
    incidentId,
  });
  return log;
}

module.exports = {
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
};