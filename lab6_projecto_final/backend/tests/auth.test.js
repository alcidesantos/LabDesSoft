// backend/tests/auth.test.js
const request = require("supertest");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados, utilizadorTeste } = require("./helpers");

const app = createApp();

beforeAll(async () => {
  await limparBaseDeDados();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Autenticação — fluxos principais", () => {
  it("regista um novo cidadão e devolve token", async () => {
    const res = await request(app).post("/auth/register").send(utilizadorTeste);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(utilizadorTeste.email);
    expect(res.body.user.role).toBe("CITIZEN");
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("rejeita registo com email duplicado", async () => {
    const res = await request(app).post("/auth/register").send(utilizadorTeste);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("faz login com credenciais válidas", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: utilizadorTeste.email, password: utilizadorTeste.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it("rejeita login com password errada", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: utilizadorTeste.email, password: "errada" });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("GET /auth/me exige token", async () => {
    const res = await request(app).get("/auth/me");
    expect(res.status).toBe(401);
  });

  it("GET /auth/me devolve o utilizador autenticado", async () => {
    const login = await request(app)
      .post("/auth/login")
      .send({ email: utilizadorTeste.email, password: utilizadorTeste.password });
    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(utilizadorTeste.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });
});