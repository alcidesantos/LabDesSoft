// Middleware que aplica um schema zod ao req.body.
// Se válido, substitui req.body pelos dados normalizados (coerção de tipos do zod).
// Se inválido, devolve 400 com os erros por campo em `details`.
function validate(schema) {
  return (req, res, next) => {
    const resultado = schema.safeParse(req.body);
    if (!resultado.success) {
      return res.status(400).json({
        error: 'Dados inválidos',
        code: 'VALIDACAO',
        details: resultado.error.flatten().fieldErrors,
      });
    }
    req.body = resultado.data;
    next();
  };
}

module.exports = validate;