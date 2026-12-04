function notFound(req, res) {
  res.status(404).json({
    error: `Rota não encontrada: ${req.method} ${req.originalUrl}`,
    code: 'ROTA_NAO_ENCONTRADA',
  });
}

module.exports = notFound;