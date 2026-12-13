// backend/tests/setup.js
// Corre antes de cada suite de testes. Redirecciona o Prisma para a BD de teste
// e garante que NUNCA se usa a BD de desenvolvimento nos testes.
require("dotenv/config");

if (!process.env.TEST_DATABASE_URL) {
  throw new Error(
    "TEST_DATABASE_URL não está definida. Acrescenta-a ao .env (ver .env.example).",
  );
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = "test";