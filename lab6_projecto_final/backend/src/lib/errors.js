// backend/src/lib/errors.js
// Erros aplicacionais com código HTTP associado.
// O handler central traduz estes erros em respostas JSON consistentes.

class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const Errors = {
  unauthorized: (msg = "Autenticação necessária.") =>
    new AppError(401, "UNAUTHORIZED", msg),
  forbidden: (msg = "Não tem autorização para esta operação.") =>
    new AppError(403, "FORBIDDEN", msg),
  notFound: (msg = "Recurso não encontrado.") =>
    new AppError(404, "NOT_FOUND", msg),
  conflict: (msg = "Conflito com o estado atual do recurso.") =>
    new AppError(409, "CONFLICT", msg),
  validation: (details, msg = "Dados inválidos.") =>
    new AppError(400, "VALIDATION_ERROR", msg, details),
  tooManyRequests: (msg = "Demasiados pedidos. Tente mais tarde.") =>
    new AppError(429, "TOO_MANY_REQUESTS", msg),
  internal: (msg = "Erro interno do servidor.") =>
    new AppError(500, "INTERNAL_ERROR", msg),
};

module.exports = { AppError, Errors };