// backend/src/server.js
const http = require("http");
const { createApp } = require("./app");
const { env } = require("./config/env");
const { prisma } = require("./orm/prisma");
const { attachWebSocketServer } = require("./realtime/ws");
const { iniciarWorker, pararWorker } = require("./async/worker");

async function main() {
  const app = createApp();
  const server = http.createServer(app);

  // WebSockets no mesmo servidor HTTP
  attachWebSocketServer(server);

  // Worker de webhooks
  iniciarWorker();

  server.listen(env.PORT, () => {
    console.log(`\n==========================================================================`);
    console.log(`API de Gestão de Catástrofes a correr (Express + Prisma + Postgres)`);
    console.log(`---------------------------------------------------------------------------`);
    console.log(`API REST:                                  http://localhost:${env.PORT}`);
    console.log(`Health check:                              http://localhost:${env.PORT}/health`);
    console.log(`Swagger UI (OpenAPI):                      http://localhost:${env.PORT}/api-docs`);
    console.log(`OpenAPI JSON:                              http://localhost:${env.PORT}/api-docs.json`);
    console.log(`AsyncAPI JSON:                             http://localhost:${env.PORT}/asyncapi.json`);
    console.log(`AsyncAPI Studio:                           http://localhost:8004`);
    console.log(`Prisma Studio (Base de Dados):             http://localhost:5558`);
    console.log(`---------------------------------------------------------------------------`);
    console.log(`Comunicação em tempo real:`);
    console.log(`   WebSocket:                              ws://localhost:${env.PORT}/ws`);
    console.log(`   SSE (feed de alertas):                  http://localhost:${env.PORT}/events/alerts`);
    console.log(`   Webhooks (entrega assíncrona, HMAC):    POST /webhooks (registo por ADMIN)`);
    console.log(`---------------------------------------------------------------------------`);
    console.log(`Base de Dados (PostgreSQL):`);
    console.log(`   Host: localhost | Porta: 5436`);
    console.log(`   Base de Dados: catastrofes (dev) | catastrofes_test (testes)`);
    console.log(`   User/Pass: consultar backend/.env`);
    console.log(`---------------------------------------------------------------------------`);
    console.log(`Cliente CLI independente:`);
    console.log(`   cd client && node src/index.js help`);
    console.log(`===========================================================================\n`);
  });

  const shutdown = async () => {
    console.log("\nA encerrar...");
    pararWorker();
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((e) => {
  console.error("Falha ao arrancar:", e);
  process.exit(1);
});