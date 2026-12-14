// backend/tests/realtime.test.js
// Testa SSE e Webhook (com servidor HTTP local que recebe o webhook).
const http = require("http");
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { createApp } = require("../src/app");
const { prisma } = require("../src/orm/prisma");
const { limparBaseDeDados } = require("./helpers");
const { assinar } = require("../src/lib/hmac");

const app = createApp();

let tokenCoord, tokenAdmin;
let servidorWebhook;
let urlWebhook;
let recebidos = [];

beforeAll(async () => {
  await limparBaseDeDados();
  const hash = await bcrypt.hash("PasswordForte!123", 10);
  await prisma.user.create({
    data: { email: "coord@r.pt", name: "Coord", role: "COORDINATOR", passwordHash: hash },
  });
  await prisma.user.create({
    data: { email: "admin@r.pt", name: "Admin", role: "ADMIN", passwordHash: hash },
  });
  tokenCoord = (
    await request(app).post("/auth/login").send({ email: "coord@r.pt", password: "PasswordForte!123" })
  ).body.token;
  tokenAdmin = (
    await request(app).post("/auth/login").send({ email: "admin@r.pt", password: "PasswordForte!123" })
  ).body.token;

  // Servidor local que recebe os webhooks
  servidorWebhook = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      recebidos.push({
        headers: req.headers,
        body: JSON.parse(body),
      });
      res.writeHead(200);
      res.end("ok");
    });
  });
  await new Promise((r) => servidorWebhook.listen(0, r));
  const porta = servidorWebhook.address().port;
  urlWebhook = `http://localhost:${porta}/hook`;
});

afterAll(async () => {
  await new Promise((r) => servidorWebhook.close(r));
  await prisma.$disconnect();
});

describe("Webhooks", () => {
  it("admin registra endpoint e recebe segredo HMAC", async () => {
    const res = await request(app)
      .post("/webhooks")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ name: "Bombeiros", url: urlWebhook, events: ["alert.created"] });
    expect(res.status).toBe(201);
    expect(res.body.endpoint.secret).toBeDefined();
    expect(res.body.endpoint.secret.length).toBe(64);
  });

  it("listagem não inclui o segredo", async () => {
    const res = await request(app)
      .get("/webhooks")
      .set("Authorization", `Bearer ${tokenAdmin}`);
    expect(res.status).toBe(200);
    expect(res.body.endpoints[0].secret).toBeUndefined();
  });

  it("criar alerta enfileira entrega e o worker entrega com assinatura válida", async () => {
    const now = new Date();
    const in1h = new Date(now.getTime() + 3600_000);
    await request(app)
      .post("/alerts")
      .set("Authorization", `Bearer ${tokenCoord}`)
      .send({
        title: "Alerta para webhook",
        message: "Mensagem suficientemente longa.",
        level: "SEVERE",
        region: "Santarém",
        startsAt: now.toISOString(),
        endsAt: in1h.toISOString(),
      });

    // Processa a fila manualmente (em testes, o worker periódico pode não correr a tempo)
    const { processarPendentes } = require("../src/async/worker");
    await processarPendentes();

    // Espera até 2s por a entrega chegar
    const inicio = Date.now();
    while (recebidos.length === 0 && Date.now() - inicio < 2000) {
      await new Promise((r) => setTimeout(r, 100));
    }

    expect(recebidos.length).toBeGreaterThan(0);
    const r = recebidos[0];
    expect(r.headers["x-event"]).toBe("alert.created");

    // Validar a assinatura HMAC
    const endpoints = await prisma.webhookEndpoint.findMany();
    const secret = endpoints[0].secret;
    expect(assinar(r.body, secret)).toBe(r.headers["x-signature"]);
  });
});

describe("SSE", () => {
  it("endpoint /events/alerts devolve text/event-stream", async () => {
    // supertest não suporta bem SSE; validamos só os headers.
    const res = await request(app)
      .get("/events/alerts")
      .buffer(false)
      .parse((res, cb) => {
        // abandona após a primeira mensagem
        res.once("data", () => {
          res.destroy();
          cb(null, { ok: true });
        });
      });
    expect(res.headers["content-type"]).toMatch(/text\/event-stream/);
  });
});