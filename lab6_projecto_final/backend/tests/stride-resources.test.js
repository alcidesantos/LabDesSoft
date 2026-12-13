// backend/tests/stride-resources.test.js
// STRIDE aplicado a recursos: Elevation of Privilege.
// (O teste de DoS foi removido: o limiter está pass-through em NODE_ENV=test
//  para não interferir entre execuções. O 429 é validado manualmente.)
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");

const app = createApp();

let tokenCid, tokenOper;

beforeAll(async () => {
  await limparBaseDeDados();
  const hash = await bcrypt.hash("PasswordForte!123", 10);
  await prisma.user.create({
    data: { email: "c@t.pt", name: "C", role: "CITIZEN", passwordHash: hash },
  });
  await prisma.user.create({
    data: { email: "o@t.pt", name: "O", role: "OPERATOR", passwordHash: hash },
  });
  tokenCid = (
    await request(app).post("/auth/login").send({ email: "c@t.pt", password: "PasswordForte!123" })
  ).body.token;
  tokenOper = (
    await request(app).post("/auth/login").send({ email: "o@t.pt", password: "PasswordForte!123" })
  ).body.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("STRIDE — Elevation of Privilege (recursos)", () => {
  it("cidadão não cria recurso", async () => {
    const res = await request(app)
      .post("/resources")
      .set("Authorization", `Bearer ${tokenCid}`)
      .send({ name: "X", kind: "TEAM", region: "Santarém" });
    expect(res.status).toBe(403);
  });

  it("operador não remove recurso", async () => {
    const res = await request(app)
      .delete("/resources/qualquer-id")
      .set("Authorization", `Bearer ${tokenOper}`);
    expect(res.status).toBe(403);
  });
});