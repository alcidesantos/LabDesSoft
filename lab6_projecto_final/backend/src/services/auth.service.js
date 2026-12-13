// backend/src/services/auth.service.js
// Regras de negócio de autenticação.
// Registo público cria sempre CITIZEN — nunca aceita role do cliente.
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { prisma } = require("../orm/prisma");
const { Errors } = require("../lib/errors");
const { signToken } = require("../lib/jwt");

const registerSchema = z.object({
  email: z.string().email("Email inválido."),
  password: z.string().min(8, "A password deve ter pelo menos 8 caracteres."),
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres."),
  region: z.string().min(1).optional(),
});

const loginSchema = z.object({
  email: z.string().email("Email inválido."),
  password: z.string().min(1, "Password obrigatória."),
});

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, region: u.region };
}

async function register(input) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw Errors.conflict("Já existe uma conta com este email.");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      role: "CITIZEN", // fixo: o cliente não escolhe papel
      region: input.region ?? null,
    },
  });

  const token = signToken({ sub: user.id, role: user.role });
  return { user: publicUser(user), token };
}

async function login(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw Errors.unauthorized("Credenciais inválidas.");

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw Errors.unauthorized("Credenciais inválidas.");

  const token = signToken({ sub: user.id, role: user.role });
  return { user: publicUser(user), token };
}

async function me(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw Errors.unauthorized("Utilizador não encontrado.");
  return publicUser(user);
}

module.exports = {
  registerSchema,
  loginSchema,
  register,
  login,
  me,
  publicUser,
};