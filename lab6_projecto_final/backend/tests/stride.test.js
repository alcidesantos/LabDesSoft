// backend/tests/stride.test.js
// Testes alinhados com o modelo STRIDE.

const request = require("supertest");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados, utilizadorTeste } = require("./helpers");

const app = createApp();

beforeAll(async () => {
  await limparBaseDeDados();
  await request(app).post("/auth/register").send(utilizadorTeste);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("STRIDE — Spoofing", () => {
  it("token adulterado é rejeitado", async () => {
    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", "Bearer token.adulterado.aqui");
    expect(res.status).toBe(401);
  });

  it("cabeçalho Authorization mal formado é rejeitado", async () => {
    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", "Token abc");
    expect(res.status).toBe(401);
  });
});

describe("STRIDE — Information Disclosure", () => {
  it("resposta de login não inclui passwordHash", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: utilizadorTeste.email, password: utilizadorTeste.password });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body.user)).not.toContain("passwordHash");
  });

  it("registo não permite escolher papel (role)", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({
        email: "tentativa.admin@exemplo.pt",
        password: "PasswordForte!123",
        name: "Tentativa",
        role: "ADMIN",
      });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("CITIZEN");
  });
});