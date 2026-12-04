const { z } = require('zod');

const loginSchema = z.object({
  email: z
    .string({ required_error: 'O email é obrigatório' })
    .trim()
    .toLowerCase()
    .email('Email inválido')
    .max(200, 'O email não pode exceder 200 caracteres'),
  password: z
    .string({ required_error: 'A password é obrigatória' })
    .min(1, 'A password é obrigatória'),
});

module.exports = { loginSchema };