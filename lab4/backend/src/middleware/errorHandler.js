// Middleware de erros central. Devolve sempre o mesmo shape:
// { error: "mensagem legível", code: "CODIGO", details: { campo: ["erro"] } }
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.statusCode || 500;
  const code = err.code || (status === 500 ? 'ERRO_INTERNO' : 'ERRO');
  const message = err.expose === false ? 'Erro interno do servidor' : (err.message || 'Erro interno do servidor');
  const details = err.details || undefined;

  // Log do erro real no servidor (não vai para o cliente)
  if (status >= 500) {
    console.error('[errorHandler]', err);
  }

  res.status(status).json({ error: message, code, ...(details && { details }) });
}

module.exports = errorHandler;