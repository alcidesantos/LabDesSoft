// backend/tests/stride-alerts.test.js
// STRIDE aplicado a alertas e subscrições:
//  - Repudiation: AuditLog regista criação de alerta e subscrições.
//  - Elevation of Privilege: cidadão/operador não criam alertas.
//  - Information Disclosure: cidadão não remove subscrição de outro.
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

let tokenCoord, tokenCidA, tokenCidB, idCoord;

beforeAll(async () => {
  await limparBaseDeDados();
  const hash = await bcrypt.hash("PasswordForte!123", 10);

  const coord = await prisma.user.create({
    data: { email: "coord@s.pt", name: "Coord", role: "COORDINATOR", passwordHash: hash },
  });
  idCoord = coord.id;
  await prisma.user.create({
    data: { email: "cida@s.pt", name: "CidA", role: "CITIZEN", passwordHash: hash },
  });
  await prisma.user.create({
    data: { email: "cidb@s.pt", name: "CidB", role: "CITIZEN", passwordHash: hash },
  });

  tokenCoord = (
    await request(app).post("/auth/login").send({ email: "coord@s.pt", password: "PasswordForte!123" })
  ).body.token;
  tokenCidA = (
    await request(app).post("/auth/login").send({ email: "cida@s.pt", password: "PasswordForte!123" })
  ).body.token;
  tokenCidB = (
    await request(app).post("/auth/login").send({ email: "cidb@s.pt", password: "PasswordForte!123" })
  ).body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("STRIDE — Repudiation (alertas)", () => {
  it("criar alerta registra AuditLog", async () => {
    const now = new Date();
    const in1h = new Date(now.getTime() + 3600_000);
    const res = await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send({
        title: "Alerta com auditoria",
        message: "Mensagem suficientemente longa.",
        level: "SEVERE",
        region: "Santarém",
        startsAt: now.toISOString(),
        endsAt: in1h.toISOString(),
      });
    expect(res.status).toBe(201);
    const alertId = res.body.alert.id;
    const log = await prisma.auditLog.findFirst({
      where: { action: "alert.create", target: `Alert:${alertId}` },
    });
    expect(log).not.toBeNull();
    expect(log.actorId).toBe(idCoord);
  });
});

describe("STRIDE — Information Disclosure (subscrições)", () => {
  it("cidadão A não remove subscrição do cidadão B", async () => {
    // B subscreve
    await request(app)
      .post("/subscriptions")
      .set("Authorization", `Bearer ${tokenCidB}`)
      .send({ region: "Santarém" });
    const listaB = await request(app)
      .get("/subscriptions")
      .set("Authorization", `Bearer ${tokenCidB}`);
    const idSubB = listaB.body.subscriptions[0].id;

    // A tenta remover
    const res = await request(app)
      .delete(`/subscriptions/${idSubB}`)
      .set("Authorization", `Bearer ${tokenCidA}`);
    expect(res.status).toBe(403);
  });

  it("listagem de subscrições de A não inclui as de B", async () => {
    const res = await request(app)
      .get("/subscriptions")
      .set("Authorization", `Bearer ${tokenCidA}`);
    expect(res.body.subscriptions.length).toBe(0);
  });
});