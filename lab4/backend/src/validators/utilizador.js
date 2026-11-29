const { z } = require('zod');

const utilizadorSchema = z.object({
  nome: z
    .string({ required_error: 'O nome é obrigatório' })
    .trim()
    .min(1, 'O nome não pode estar vazio')
    .max(200, 'O nome não pode exceder 200 caracteres'),
  email: z
    .string({ required_error: 'O email é obrigatório' })
    .trim()
    .toLowerCase()
    .email('Email inválido')
    .max(200, 'O email não pode exceder 200 caracteres'),
});

module.exports = { utilizadorSchema };