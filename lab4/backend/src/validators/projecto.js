const { z } = require('zod');

const projectoSchema = z.object({
  nome: z
    .string({ required_error: 'O nome é obrigatório' })
    .trim()
    .min(1, 'O nome não pode estar vazio')
    .max(200, 'O nome não pode exceder 200 caracteres'),
  descricao: z
    .string()
    .trim()
    .max(2000, 'A descrição não pode exceder 2000 caracteres')
    .optional()
    .default(''),
  estado: z
    .string({ required_error: 'O estado é obrigatório' })
    .trim()
    .min(1, 'O estado não pode estar vazio')
    .max(50, 'O estado não pode exceder 50 caracteres'),
});

module.exports = { projectoSchema };