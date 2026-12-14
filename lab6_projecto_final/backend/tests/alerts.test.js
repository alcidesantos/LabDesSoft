// backend/tests/alerts.test.js
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

let tokenCoord, tokenCid, tokenOper;

async function criarComPapel(email, role) {
  const passwordHash = await bcrypt.hash("PasswordForte!123", 10);
  await prisma.user.create({
    data: { email, name: email, role, passwordHash },
  });
  const login = await request(app)
    .post("/auth/login")
    .send({ email, password: "PasswordForte!123" });
  return login.body.token;
}

beforeAll(async () => {
  await limparBaseDeDados();
  tokenCoord = await criarComPapel("coord@a.pt", "COORDINATOR");
  tokenCid = await criarComPapel("cid@a.pt", "CITIZEN");
  tokenOper = await criarComPapel("oper@a.pt", "OPERATOR");
});

afterAll(async () => {
  await prisma.$disconnect();
});

function alertaBase(overrides = {}) {
  const now = new Date();
  const in1h = new Date(now.getTime() + 60 * 60 * 1000);
  return {
    title: "Alerta de teste",
    message: "Mensagem suficientemente longa.",
    level: "WARNING",
    region: "Santarém",
    startsAt: now.toISOString(),
    endsAt: in1h.toISOString(),
    ...overrides,
  };
}

describe("Alertas — CRUD (coordenador)", () => {
  it("coordenador cria alerta", async () => {
    const res = await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send(alertaBase());
    expect(res.status).toBe(201);
    expect(res.body.alert.id).toBeDefined();
  });

  it("endsAt <= startsAt é rejeitado", async () => {
    const now = new Date();
    const res = await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send(
        alertaBase({
          startsAt: now.toISOString(),
          endsAt: new Date(now.getTime() - 1000).toISOString(),
        }),
      );
    expect(res.status).toBe(400);
  });

  it("operador não cria alerta", async () => {
    const res = await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenOper}`)
      .send(alertaBase());
    expect(res.status).toBe(403);
  });

  it("cidadão não cria alerta", async () => {
    const res = await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send(alertaBase());
    expect(res.status).toBe(403);
  });

  it("cidadão vê alertas ativos", async () => {
    const res = await request(app)
      .get("/alerts")
      .set("Authorization", `Bearer ${tokenCid}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.alerts)).toBe(true);
    expect(res.body.alerts.length).toBeGreaterThan(0);
  });

  it("alerta expirado não aparece na listagem por omissão", async () => {
    const agora = new Date();
    await prisma.alert.create({
      data: {
        title: "Expirado",
        message: "Mensagem longa o suficiente.",
        level: "INFO",
        region: "Santarém",
        startsAt: new Date(agora.getTime() - 2 * 60 * 60 * 1000),
        endsAt: new Date(agora.getTime() - 60 * 60 * 1000),
        createdById: (await prisma.user.findFirst({ where: { role: "COORDINATOR" } })).id,
      },
    });
    const res = await request(app)
      .get("/alerts")
      .set("Authorization", `Bearer ${tokenCid}`);
    const titulos = res.body.alerts.map((a) => a.title);
    expect(titulos).not.toContain("Expirado");
  });
});

describe("Subscrições", () => {
  it("cidadão subscreve uma região", async () => {
    const res = await request(app)
      .post("/subscriptions")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({ region: "Santarém" });
    expect(res.status).toBe(201);
  });

  it("subscrever a mesma região duas vezes dá 409", async () => {
    const res = await request(app)
      .post("/subscriptions")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({ region: "Santarém" });
    expect(res.status).toBe(409);
  });

  it("cidadão lista as suas subscrições", async () => {
    const res = await request(app)
      .get("/subscriptions")
      .set("Authorization", `Bearer ${tokenCid}`);
    expect(res.status).toBe(200);
    expect(res.body.subscriptions.length).toBeGreaterThan(0);
  });

  it("cidadão remove a sua subscrição", async () => {
    const listar = await request(app)
      .get("/subscriptions")
      .set("Authorization", `Bearer ${tokenCid}`);
    const id = listar.body.subscriptions[0].id;
    const res = await request(app)
      .delete(`/subscriptions/${id}`)
      .set("Authorization", `Bearer ${tokenCid}`);
    expect(res.status).toBe(204);
  });
});