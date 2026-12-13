// backend/tests/incidents.test.js
const request = require("supertest");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

// Utilizadores de teste (criados via API para garantir hashing correto)
const cidadaoA = { email: "cidadao.a@exemplo.pt", password: "PasswordForte!123", name: "Cidadão A" };
const cidadaoB = { email: "cidadao.b@exemplo.pt", password: "PasswordForte!123", name: "Cidadão B" };
const operador = { email: "operador.teste@exemplo.pt", password: "PasswordForte!123", name: "Operador Teste" };
const coordenador = { email: "coord.teste@exemplo.pt", password: "PasswordForte!123", name: "Coordenador Teste" };

let tokenA, tokenB, tokenOper, tokenCoord, idOper, idCoord;

async function criarUtilizadorComPapel(dados, role) {
  // Registo público cria CITIZEN; para OPERATOR/COORDINATOR, usamos o Prisma diretamente
  if (role === "CITIZEN") {
    const res = await request(app).post("/auth/register").send(dados);
    return { token: res.body.token, id: res.body.user.id };
  }
  const bcrypt = require("bcryptjs");
  const passwordHash = await bcrypt.hash(dados.password, 10);
  const user = await prisma.user.create({
    data: { email: dados.email, name: dados.name, role, passwordHash },
  });
  const login = await request(app)
    .post("/auth/login")
    .send({ email: dados.email, password: dados.password });
  return { token: login.body.token, id: user.id };
}

beforeAll(async () => {
  await limparBaseDeDados();

  const a = await criarUtilizadorComPapel(cidadaoA, "CITIZEN");
  tokenA = a.token;
  const b = await criarUtilizadorComPapel(cidadaoB, "CITIZEN");
  tokenB = b.token;
  const o = await criarUtilizadorComPapel(operador, "OPERATOR");
  tokenOper = o.token;
  idOper = o.id;
  const c = await criarUtilizadorComPapel(coordenador, "COORDINATOR");
  tokenCoord = c.token;
  idCoord = c.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

function ocorrenciaBase() {
  return {
    title: "Inundação de teste",
    description: "Descrição suficientemente longa para passar a validação.",
    type: "FLOOD",
    latitude: 39.2369,
    longitude: -8.6859,
    region: "Santarém",
  };
}

describe("Ocorrências — fluxos principais", () => {
  it("cidadão cria ocorrência e fica com status REPORTED", async () => {
    const res = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenA}`)
      .send(ocorrenciaBase());
    expect(res.status).toBe(201);
    expect(res.body.incident.status).toBe("REPORTED");
    expect(res.body.incident.reportedById).toBeDefined();
  });

  it("cidadão só vê as suas ocorrências na listagem", async () => {
    const resA = await request(app)
      .get("/incidents")
      .set("Authorization", `Bearer ${tokenA}`);
    const resB = await request(app)
      .get("/incidents")
      .set("Authorization", `Bearer ${tokenB}`);
    expect(resA.body.incidents.length).toBeGreaterThan(0);
    expect(resB.body.incidents.length).toBe(0);
  });

  it("operador vê todas as ocorrências", async () => {
    const res = await request(app)
      .get("/incidents")
      .set("Authorization", `Bearer ${tokenOper}`);
    expect(res.body.incidents.length).toBeGreaterThan(0);
  });

  it("coordenador atribui ocorrência a operador", async () => {
    const criar = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenA}`)
      .send(ocorrenciaBase());
    const id = criar.body.incident.id;

    const res = await request(app)
      .post(`/incidents/${id}/assign`)
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send({ assignedToId: idOper });
    expect(res.status).toBe(200);
    expect(res.body.incident.assignedToId).toBe(idOper);
  });

  it("coordenador fecha ocorrência com notas de resolução", async () => {
    const criar = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenA}`)
      .send(ocorrenciaBase());
    const id = criar.body.incident.id;

    const res = await request(app)
      .post(`/incidents/${id}/close`)
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send({ resolutionNotes: "Situação resolvida pela equipa municipal." });
    expect(res.status).toBe(200);
    expect(res.body.incident.status).toBe("CLOSED");
    expect(res.body.incident.closedAt).toBeDefined();
  });

  it("fechar sem notas de resolução é rejeitado", async () => {
    const criar = await request(app)
      .post("/incidents")
      .set("Authorization", `Bearer ${tokenA}`)
      .send(ocorrenciaBase());
    const id = criar.body.incident.id;

    const res = await request(app)
      .post(`/incidents/${id}/close`)
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send({ resolutionNotes: "" });
    expect(res.status).toBe(400);
  });
});