import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'O email é obrigatório' })
    .trim()
    .min(1, 'O email é obrigatório')
    .email('Email inválido'),
  password: z
    .string({ required_error: 'A password é obrigatória' })
    .min(1, 'A password é obrigatória'),
});