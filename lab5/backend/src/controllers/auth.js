const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma');
const asyncHandler = require('../middleware/asyncHandler');

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const utilizador = await prisma.utilizador.findUnique({ where: { email } });

  // Mensagem genérica: não distingue entre email inexistente e password errada
  const credenciaisInvalidas = () => {
    const err = new Error('Credenciais inválidas');
    err.status = 401;
    err.code = 'CREDENCIAIS_INVALIDAS';
    return err;
  };

  if (!utilizador) throw credenciaisInvalidas();

  const passwordOk = await bcrypt.compare(password, utilizador.passwordHash);
  if (!passwordOk) throw credenciaisInvalidas();

  const token = jwt.sign(
    { sub: utilizador.id, email: utilizador.email, role: utilizador.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );

  return res.status(200).json({
    token,
    user: {
      id: utilizador.id,
      nome: utilizador.nome,
      email: utilizador.email,
      role: utilizador.role,
    },
  });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  const utilizador = await prisma.utilizador.findUnique({
    where: { id: req.user.id },
    select: { id: true, nome: true, email: true, role: true },
  });

  if (!utilizador) {
    const err = new Error('Utilizador não encontrado');
    err.status = 404;
    err.code = 'NAO_ENCONTRADO';
    throw err;
  }

  return res.status(200).json(utilizador);
});

module.exports = { login, me };