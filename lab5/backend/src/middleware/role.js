function roleMiddleware(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Não autenticado', code: 'NAO_AUTENTICADO' });
    }
    if (!rolesPermitidos.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Sem autorização para esta operação',
        code: 'SEM_AUTORIZACAO',
      });
    }
    next();
  };
}

module.exports = roleMiddleware;