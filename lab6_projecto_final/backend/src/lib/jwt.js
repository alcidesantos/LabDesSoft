// backend/src/lib/jwt.js
// Assinatura e verificação de JWT. O payload só transporta o necessário:
// id do utilizador e papel. Nada de dados sensíveis.
const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

function signToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function verifyToken(token) {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub || !decoded.role) {
    throw new Error("Token inválido.");
  }
  return { sub: String(decoded.sub), role: decoded.role };
}

module.exports = { signToken, verifyToken };