const { z } = require('zod');

const ESTADOS = ['aberta', 'em_progresso', 'concluida', 'cancelada'];
const PRIORIDADES = ['baixa', 'media', 'alta', 'critica'];

const tarefaSchema = z.object({
  titulo: z
    .string({ required_error: 'O título é obrigatório' })
    .trim()
    .min(1, 'O título não pode estar vazio')
    .max(200, 'O título não pode exceder 200 caracteres'),
  estado: z.enum(ESTADOS, {
    errorMap: () => ({ message: `Estado inválido. Valores: ${ESTADOS.join(', ')}` }),
  }).default('aberta'),
  prioridade: z.enum(PRIORIDADES, {
    errorMap: () => ({ message: `Prioridade inválida. Valores: ${PRIORIDADES.join(', ')}` }),
  }).default('media'),
  id_projecto: z.coerce
    .number({ invalid_type_error: 'O id do projeto deve ser um número' })
    .int('O id do projeto deve ser inteiro')
    .positive('O id do projeto deve ser positivo'),
  id_utilizador: z
    .union([z.coerce.number().int().positive(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v === undefined ? null : v)),
});

module.exports = { tarefaSchema, ESTADOS, PRIORIDADES };