// backend/src/middleware/rateLimit.js
// Limitação de taxa para mitigar STRIDE DoS em rotas públicas.
// Em NODE_ENV=test o limiter é pass-through (evita interferência entre execuções).
const { rateLimit } = require("express-rate-limit");
const { env } = require("../config/env");

function makeLimiter(opts) {
  if (env.NODE_ENV === "test") {
    return (_req, _res, next) => next();
  }
  return rateLimit(opts);
}

const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Demasiadas tentativas. Tente mais tarde.",
    },
  },
});

const publicLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Demasiados pedidos. Tente mais tarde.",
    },
  },
});

module.exports = { authLimiter, publicLimiter };