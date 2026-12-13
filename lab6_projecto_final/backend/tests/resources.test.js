// backend/tests/resources.test.js
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

let tokenAdmin, tokenOper, tokenCoord, tokenCid;

async function criarComPapel(email, role) {
  const passwordHash = await bcrypt.hash("PasswordForte!123", 10);
  const user = await prisma.user.create({
    data: { email, name: email, role, passwordHash },
  });
  const login = await request(app)
    .post("/auth/login")
    .send({ email, password: "PasswordForte!123" });
  return { id: user.id, token: login.body.token };
}

beforeAll(async () => {
  await limparBaseDeDados();
  ({ token: tokenAdmin } = await criarComPapel("admin@teste.pt", "ADMIN"));
  ({ token: tokenOper } = await criarComPapel("oper@teste.pt", "OPERATOR"));
  ({ token: tokenCoord } = await criarComPapel("coord@teste.pt", "COORDINATOR"));
  ({ token: tokenCid } = await criarComPapel("cid@teste.pt", "CITIZEN"));
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function criarRecurso(nome, kind, capacity) {
  return request(app)
    .post("/resources")
    .set("Authorization", `Bearer ${tokenAdmin}`)
    .send({ name: nome, kind, capacity, region: "Santarém" });
}

async function criarOcorrenciaTriada() {
  const r = await request(app)
    .post("/incidents")
    .set("Authorization", `Bearer ${tokenCid}`)
    .send({
      title: "Ocorrência teste",
      description: "Descrição suficientemente longa.",
      type: "FLOOD",
      latitude: 39.23,
      longitude: -8.68,
      region: "Santarém",
    });
  const id = r.body.incident.id;
  await prisma.incident.update({ where: { id }, data: { status: "TRIAGED" } });
  return id;
}

describe("Recursos — catálogo (admin)", () => {
  it("admin cria recurso", async () => {
    const res = await criarRecurso("Equipa A", "TEAM");
    expect(res.status).toBe(201);
    expect(res.body.resource.status).toBe("AVAILABLE");
  });

  it("abrigo exige capacidade", async () => {
    const res = await request(app)
      .post("/resources")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ name: "Abrigo X", kind: "SHELTER", region: "Santarém" });
    expect(res.status).toBe(400);
  });

  it("cidadão não pode criar recurso", async () => {
    const res = await request(app)
      .post("/resources")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({ name: "X", kind: "TEAM", region: "Santarém" });
    expect(res.status).toBe(403);
  });

  it("operador não pode criar recurso", async () => {
    const res = await request(app)
      .post("/resources")
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ name: "X", kind: "TEAM", region: "Santarém" });
    expect(res.status).toBe(403);
  });
});

describe("Recursos — alocação", () => {
  it("operador aloca recurso disponível a ocorrência TRIAGED", async () => {
    const rec = await criarRecurso("Equipa B", "TEAM");
    const inc = await criarOcorrenciaTriada();
    const res = await request(app)
      .post(`/incidents/${inc}/resources`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ resourceId: rec.body.resource.id });
    expect(res.status).toBe(201);
    const r = await prisma.resource.findUnique({ where: { id: rec.body.resource.id } });
    expect(r.status).toBe("DEPLOYED");
    expect(r.currentIncidentId).toBe(inc);
  });

  it("não aloca recurso já alocado", async () => {
    const rec = await criarRecurso("Equipa C", "TEAM");
    const inc1 = await criarOcorrenciaTriada();
    const inc2 = await criarOcorrenciaTriada();
    await request(app)
      .post(`/incidents/${inc1}/resources`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ resourceId: rec.body.resource.id });
    const res = await request(app)
      .post(`/incidents/${inc2}/resources`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ resourceId: rec.body.resource.id });
    expect(res.status).toBe(409);
  });

  it("não aloca a ocorrência REPORTED", async () => {
    const rec = await criarRecurso("Equipa D", "TEAM");
    const criar = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({
        title: "REPORTED",
        description: "Descrição suficientemente longa.",
        type: "FLOOD",
        latitude: 39.23,
        longitude: -8.68,
        region: "Santarém",
      });
    const res = await request(app)
      .post(`/incidents/${criar.body.incident.id}/resources`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ resourceId: rec.body.resource.id });
    expect(res.status).toBe(409);
  });

  it("libertar recurso devolve a AVAILABLE e regista histórico", async () => {
    const rec = await criarRecurso("Equipa E", "TEAM");
    const inc = await criarOcorrenciaTriada();
    await request(app)
      .post(`/incidents/${inc}/resources`)
      .set("Authorization", `Bearer ${tokenOper}`)
      .send({ resourceId: rec.body.resource.id });
    const res = await request(app)
      .delete(`/incidents/${inc}/resources/${rec.body.resource.id}`)
      .set("Authorization", `Bearer ${tokenOper}`);
    expect(res.status).toBe(200);
    const r = await prisma.resource.findUnique({ where: { id: rec.body.resource.id } });
    expect(r.status).toBe("AVAILABLE");
    expect(r.currentIncidentId).toBe(null);
    const logs = await prisma.allocationLog.findMany({
      where: { resourceId: rec.body.resource.id },
    });
    expect(logs.length).toBe(2);
  });

  it("cidadão não pode alocar", async () => {
    const rec = await criarRecurso("Equipa F", "TEAM");
    const inc = await criarOcorrenciaTriada();
    const res = await request(app)
      .post(`/incidents/${inc}/resources`)
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({ resourceId: rec.body.resource.id });
    expect(res.status).toBe(403);
  });
});