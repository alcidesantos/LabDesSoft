// Wrapper para funções async: apanha rejeições e passa ao errorHandler.
// Evita try/catch repetido em cada controller.
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;