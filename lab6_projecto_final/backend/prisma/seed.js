// backend/prisma/seed.js
require("dotenv/config");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Variável de ambiente em falta: ${name}`);
  return v;
}

async function main() {
  console.log("A carregar dados de demonstração (Santarém)...");

  const passwords = {
    admin: required("SEED_ADMIN_PASSWORD"),
    coord: required("SEED_COORD_PASSWORD"),
    oper: required("SEED_OPER_PASSWORD"),
    citizen: required("SEED_CITIZEN_PASSWORD"),
  };

  const hash = (p) => bcrypt.hash(p, 10);

  // ---------- Utilizadores ----------
  const admin = await prisma.user.upsert({
    where: { email: "admin@catastrofes.pt" },
    update: {},
    create: {
      email: "admin@catastrofes.pt",
      name: "Administrador do Sistema",
      role: "ADMIN",
      passwordHash: await hash(passwords.admin),
    },
  });

  const coord = await prisma.user.upsert({
    where: { email: "coordenador.santarem@catastrofes.pt" },
    update: {},
    create: {
      email: "coordenador.santarem@catastrofes.pt",
      name: "Coordenador de Turno — Santarém",
      role: "COORDINATOR",
      region: "Santarém",
      passwordHash: await hash(passwords.coord),
    },
  });

  const oper = await prisma.user.upsert({
    where: { email: "operador.santarem@catastrofes.pt" },
    update: {},
    create: {
      email: "operador.santarem@catastrofes.pt",
      name: "Operador de Proteção Civil — Santarém",
      role: "OPERATOR",
      region: "Santarém",
      passwordHash: await hash(passwords.oper),
    },
  });

  const citizenSantarem = await prisma.user.upsert({
    where: { email: "cidadao.santarem@exemplo.pt" },
    update: {},
    create: {
      email: "cidadao.santarem@exemplo.pt",
      name: "Cidadão de Santarém",
      role: "CITIZEN",
      region: "Santarém",
      passwordHash: await hash(passwords.citizen),
    },
  });

  const citizenLisboa = await prisma.user.upsert({
    where: { email: "cidadao.lisboa@exemplo.pt" },
    update: {},
    create: {
      email: "cidadao.lisboa@exemplo.pt",
      name: "Cidadão de Lisboa",
      role: "CITIZEN",
      region: "Lisboa",
      passwordHash: await hash(passwords.citizen),
    },
  });

  // ---------- Recursos (Santarém) ----------
  const team = await prisma.resource.upsert({
    where: { id: "seed-resource-team" },
    update: {},
    create: {
      id: "seed-resource-team",
      name: "Equipa de Intervenção Rápida — Santarém",
      kind: "TEAM",
      status: "AVAILABLE",
      region: "Santarém",
    },
  });

  const vehicle = await prisma.resource.upsert({
    where: { id: "seed-resource-vehicle" },
    update: {},
    create: {
      id: "seed-resource-vehicle",
      name: "Veículo de Apoio — Santarém",
      kind: "VEHICLE",
      status: "AVAILABLE",
      region: "Santarém",
    },
  });

  const shelter = await prisma.resource.upsert({
    where: { id: "seed-resource-shelter" },
    update: {},
    create: {
      id: "seed-resource-shelter",
      name: "Abrigo Municipal de Santarém",
      kind: "SHELTER",
      status: "AVAILABLE",
      capacity: 150,
      region: "Santarém",
    },
  });

  // ---------- Ocorrências ----------
  await prisma.incident.upsert({
    where: { id: "seed-incident-1" },
    update: {},
    create: {
      id: "seed-incident-1",
      title: "Inundação na Ribeira de Santarém",
      description:
        "Zona ribeirinha com água acumulada e trânsito condicionado na EN114.",
      type: "FLOOD",
      severity: "HIGH",
      status: "REPORTED",
      latitude: 39.2369,
      longitude: -8.6859,
      region: "Santarém",
      reportedById: citizenSantarem.id,
    },
  });

  await prisma.incident.upsert({
    where: { id: "seed-incident-2" },
    update: {},
    create: {
      id: "seed-incident-2",
      title: "Incêndio florestal na serra de Aire",
      description: "Foco ativo com propagação rápida; vento forte a oeste.",
      type: "FIRE",
      severity: "CRITICAL",
      status: "IN_PROGRESS",
      latitude: 39.5458,
      longitude: -8.8078,
      region: "Santarém",
      reportedById: citizenSantarem.id,
      assignedToId: oper.id,
    },
  });

  await prisma.incident.upsert({
    where: { id: "seed-incident-3" },
    update: {},
    create: {
      id: "seed-incident-3",
      title: "Queda de árvore na Avenida Sá da Bandeira",
      description:
        "Árvore caída em via pública; situação resolvida pela equipa municipal.",
      type: "STORM",
      severity: "LOW",
      status: "CLOSED",
      latitude: 39.2339,
      longitude: -8.686,
      region: "Santarém",
      reportedById: citizenSantarem.id,
      assignedToId: oper.id,
      resolutionNotes: "Árvore removida e via reaberta ao trânsito.",
      closedAt: new Date(),
    },
  });

  await prisma.incident.upsert({
    where: { id: "seed-incident-lisboa" },
    update: {},
    create: {
      id: "seed-incident-lisboa",
      title: "Queda de árvore em Lisboa (fora de região)",
      description: "Ocorrência de outra região, usada em testes de autorização.",
      type: "STORM",
      severity: "LOW",
      status: "REPORTED",
      latitude: 38.7223,
      longitude: -9.1393,
      region: "Lisboa",
      reportedById: citizenLisboa.id,
    },
  });

  // ---------- Alertas ----------
  const now = new Date();
  const in6h = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const past = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  await prisma.alert.upsert({
    where: { id: "seed-alert-active" },
    update: {},
    create: {
      id: "seed-alert-active",
      title: "Alerta de chuva forte — Santarém",
      message:
        "Evite deslocações na zona ribeirinha de Santarém até às 22h. Siga as indicações da Proteção Civil.",
      level: "WARNING",
      region: "Santarém",
      startsAt: now,
      endsAt: in6h,
      createdById: coord.id,
    },
  });

  await prisma.alert.upsert({
    where: { id: "seed-alert-expired" },
    update: {},
    create: {
      id: "seed-alert-expired",
      title: "Alerta de vento — Santarém (expirado)",
      message: "Alerta terminado.",
      level: "INFO",
      region: "Santarém",
      startsAt: past,
      endsAt: now,
      createdById: coord.id,
    },
  });

  // ---------- Subscrições ----------
  await prisma.alertSubscription.upsert({
    where: { userId_region: { userId: citizenSantarem.id, region: "Santarém" } },
    update: {},
    create: { userId: citizenSantarem.id, region: "Santarém" },
  });

  await prisma.alertSubscription.upsert({
    where: { userId_region: { userId: citizenLisboa.id, region: "Lisboa" } },
    update: {},
    create: { userId: citizenLisboa.id, region: "Lisboa" },
  });

  console.log("Dados de demonstração carregados:");
  console.log(`  Admin:              ${admin.email}`);
  console.log(`  Coordenador (ST):   ${coord.email}`);
  console.log(`  Operador (ST):      ${oper.email}`);
  console.log(`  Cidadão (ST):       ${citizenSantarem.email}`);
  console.log(`  Cidadão (LX):       ${citizenLisboa.email}`);
  console.log(`  Recursos:           ${team.name}; ${vehicle.name}; ${shelter.name}`);
  console.log(`  Ocorrências:        4 (3 em Santarém, 1 em Lisboa)`);
  console.log(`  Alertas:            2 (1 ativo, 1 expirado)`);
  console.log(`  Subscrições:        2 (Santarém, Lisboa)`);
}

main()
  .catch((e) => {
    console.error("Falha no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });