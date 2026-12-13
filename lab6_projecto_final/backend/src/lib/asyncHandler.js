// backend/src/lib/asyncHandler.js
// Envolve handlers assíncronos para que rejeições cheguem ao errorHandler.
// Evita repetir try/catch em todas as rotas.
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler };