import { z } from 'zod';

export const ESTADOS = ['aberta', 'em_progresso', 'concluida', 'cancelada'];
export const PRIORIDADES = ['baixa', 'media', 'alta', 'critica'];

export const tarefaSchema = z.object({
  titulo: z
    .string({ required_error: 'O título é obrigatório' })
    .trim()
    .min(1, 'O título não pode estar vazio')
    .max(200, 'O título não pode exceder 200 caracteres'),
  estado: z.enum(ESTADOS, {
    errorMap: () => ({ message: `Estado inválido. Valores: ${ESTADOS.join(', ')}` }),
  }),
  prioridade: z.enum(PRIORIDADES, {
    errorMap: () => ({ message: `Prioridade inválida. Valores: ${PRIORIDADES.join(', ')}` }),
  }),
  id_projecto: z.coerce
    .number({ invalid_type_error: 'O id do projeto deve ser um número' })
    .int('O id do projeto deve ser inteiro')
    .positive('O id do projeto deve ser positivo'),
  id_utilizador: z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? null : Number(val)),
    z.number().int().positive().nullable()
  ),
});

export const tarefaSchemaComDefaults = tarefaSchema.extend({
  estado: z.enum(ESTADOS).default('aberta'),
  prioridade: z.enum(PRIORIDADES).default('media'),
});