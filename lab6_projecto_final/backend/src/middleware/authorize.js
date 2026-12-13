// backend/src/middleware/authorize.js
// Verifica o papel do utilizador autenticado.
// A verificação de ownership é feita nos serviços (precisa de ir à BD).
const { Errors } = require("../lib/errors");

function authorize(...allowed) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (!allowed.includes(req.user.role)) {
      return next(Errors.forbidden());
    }
    next();
  };
}

module.exports = { authorize };