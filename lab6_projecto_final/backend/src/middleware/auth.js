// backend/src/middleware/auth.js
// Extrai e valida o JWT do cabeçalho Authorization.
// Injeta req.user = { id, role }. Nunca confia em role/id vindos do corpo.
const { verifyToken } = require("../lib/jwt");
const { Errors } = require("../lib/errors");

function authenticate(req, _res, next) {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    return next(Errors.unauthorized("Cabeçalho Authorization ausente ou mal formado."));
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(Errors.unauthorized("Token inválido ou expirado."));
  }
}

module.exports = { authenticate };