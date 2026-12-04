const { z } = require('zod');

const passwordSchema = z
  .string({ required_error: 'A password é obrigatória' })
  .min(8, 'A password deve ter pelo menos 8 caracteres')
  .regex(/[A-Za-z]/, 'A password deve conter pelo menos uma letra')
  .regex(/[0-9]/, 'A password deve conter pelo menos um número');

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
  password: passwordSchema,
  role: z.enum(['admin', 'user']).default('user'),
});

// Schema para atualização: password e role opcionais
const utilizadorUpdateSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'O nome não pode estar vazio')
    .max(200, 'O nome não pode exceder 200 caracteres')
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Email inválido')
    .max(200, 'O email não pode exceder 200 caracteres')
    .optional(),
  password: passwordSchema.optional(),
  role: z.enum(['admin', 'user']).optional(),
});

module.exports = { utilizadorSchema, utilizadorUpdateSchema, passwordSchema };