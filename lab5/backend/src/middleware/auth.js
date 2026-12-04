const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'Não autenticado',
      code: 'NAO_AUTENTICADO',
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // payload: { sub: id, email, role, iat, exp }
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Token inválido ou expirado',
      code: 'TOKEN_INVALIDO',
    });
  }
}

module.exports = authMiddleware;