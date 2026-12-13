// backend/tests/stride-incidents.test.js
// STRIDE aplicado às ocorrências: Tampering, Elevation of Privilege, Information Disclosure.
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

let tokenA, tokenB, tokenOper, tokenCoord, idOper, ocorrenciaDeA;

beforeAll(async () => {
  await limparBaseDeDados();

  // Cidadão A
  const regA = await request(app).post("/auth/register").send({
    email: "stride.a@exemplo.pt",
    password: "PasswordForte!123",
    name: "Cidadão A",
  });
  tokenA = regA.body.token;

  // Cidadão B
  const regB = await request(app).post("/auth/register").send({
    email: "stride.b@exemplo.pt",
    password: "PasswordForte!123",
    name: "Cidadão B",
  });
  tokenB = regB.body.token;

  // Operador
  const passwordHash = await bcrypt.hash("PasswordForte!123", 10);
  const oper = await prisma.user.create({
    data: { email: "stride.oper@exemplo.pt", name: "Operador", role: "OPERATOR", passwordHash },
  });
  idOper = oper.id;
  const loginOper = await request(app)
    .post("/auth/login")
    .send({ email: "stride.oper@exemplo.pt", password: "PasswordForte!123" });
  tokenOper = loginOper.body.token;

  // Coordenador
  const coord = await prisma.user.create({
    data: { email: "stride.coord@exemplo.pt", name: "Coordenador", role: "COORDINATOR", passwordHash },
  });
  const loginCoord = await request(app)
    .post("/auth/login")
    .send({ email: "stride.coord@exemplo.pt", password: "PasswordForte!123" });
  tokenCoord = loginCoord.body.token;

  // Ocorrência criada por A
  const criar = await request(app)
    .post("/incidents")
    .set("Authorization", `Bearer ${tokenA}`)
    .send({
      title: "Ocorrência de A",
      description: "Descrição suficientemente longa para passar.",
      type: "FLOOD",
      latitude: 39.2369,
      longitude: -8.6859,
      region: "Santarém",
    });
  ocorrenciaDeA = criar.body.incident.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("STRIDE — Tampering", () => {
  it("cidadão não consegue forjar reportedById no corpo", async () => {
    const res = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        title: "Tentativa de forja",
        description: "Descrição suficientemente longa para passar.",
        type: "FLOOD",
        latitude: 39.2369,
        longitude: -8.6859,
        region: "Santarém",
        reportedById: "id-forjado", // tentativa de Tampering
      });
    // O serviço ignora reportedById do corpo e usa o do token
    expect(res.status).toBe(201);
    expect(res.body.incident.reportedById).not.toBe("id-forjado");
  });

  it("PATCH com campo desconhecido é rejeitado (strict schema)", async () => {
    const res = await request(app)
      .patch(`/incidents/${ocorrenciaDeA}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ campoInexistente: "x" });
    expect(res.status).toBe(400);
  });
});

describe("STRIDE — Elevation of Privilege", () => {
  it("cidadão não consegue atribuir ocorrência", async () => {
    const res = await request(app)
      .post(`/incidents/${ocorrenciaDeA}/assign`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ assignedToId: idOper });
    expect(res.status).toBe(403);
  });

  it("operador não consegue atribuir (só coordenador)", async () => {
    const res = await request(app)
      .post(`/incidents/${ocorrenciaDeA}/assign`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ assignedToId: idOper });
    expect(res.status).toBe(403);
  });

  it("cidadão não consegue fechar ocorrência", async () => {
    const res = await request(app)
      .post(`/incidents/${ocorrenciaDeA}/close`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ resolutionNotes: "Tentativa." });
    expect(res.status).toBe(403);
  });

  it("cidadão não consegue alterar status diretamente", async () => {
    const res = await request(app)
      .patch(`/incidents/${ocorrenciaDeA}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ status: "CLOSED" });
    expect(res.status).toBe(403);
  });
});

describe("STRIDE — Information Disclosure", () => {
  it("cidadão B não vê ocorrência de A", async () => {
    const res = await request(app)
      .get(`/incidents/${ocorrenciaDeA}`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it("listagem de cidadão B não inclui ocorrência de A", async () => {
    const res = await request(app)
      .get("/incidents")
      .set("Authorization", `Bearer ${tokenB}`);
    const ids = res.body.incidents.map((i) => i.id);
    expect(ids).not.toContain(ocorrenciaDeA);
  });

  it("resposta de ocorrência não inclui passwordHash de utilizadores relacionados", async () => {
    const res = await request(app)
      .get(`/incidents/${ocorrenciaDeA}`)
      .set("Authorization", `Bearer ${tokenA}`);
    const corpo = JSON.stringify(res.body);
    expect(corpo).not.toContain("passwordHash");
  });
});