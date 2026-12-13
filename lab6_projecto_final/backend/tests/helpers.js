// backend/tests/helpers.js
const { prisma } = require("../src/orm/prisma");

async function limparBaseDeDados() {
  await prisma.allocationLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.webhookDelivery.deleteMany();
  await prisma.webhookEndpoint.deleteMany();
  await prisma.job.deleteMany();
  await prisma.alertSubscription.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.user.deleteMany();
}

const utilizadorTeste = {
  email: "teste.auth@exemplo.pt",
  password: "PasswordForte!123",
  name: "Utilizador de Teste",
};

module.exports = { limparBaseDeDados, utilizadorTeste };