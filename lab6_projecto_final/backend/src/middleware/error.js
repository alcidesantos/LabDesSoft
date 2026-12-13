// backend/src/middleware/error.js
// Handler central de erros. Traduz AppError em JSON consistente.
// Em produção, não expõe stack nem detalhes internos.
const { ZodError } = require("zod");
const { AppError } = require("../lib/errors");
const { env } = require("../config/env");

function notFoundHandler(_req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Rota não encontrada." } });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados inválidos.",
        details: err.flatten(),
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (env.NODE_ENV !== "production") {
    console.error("Erro não tratado:", err);
  }
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Erro interno do servidor." },
  });
}

module.exports = { notFoundHandler, errorHandler };