// backend/src/server.js
const { createApp } = require("./app");
const { env } = require("./config/env");
const { prisma } = require("./orm/prisma");

async function main() {
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`API a correr em http://localhost:${env.PORT}`);
    console.log(`Health: http://localhost:${env.PORT}/health`);
  });

  const shutdown = async () => {
    console.log("A encerrar...");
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