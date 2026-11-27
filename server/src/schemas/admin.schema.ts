import { z } from 'zod';

export const generateVoucherSchema = z.object({
  actionType: z
    .string()
    .trim()
    .regex(/^[A-Z0-9_]+$/, 'Geçersiz eylem türü.'),
  count: z.coerce
    .number()
    .int()
    .min(1, 'En az 1 kod üretilmelidir.')
    .max(20, 'Tek seferde en fazla 20 kod üretilebilir.')
    .default(1),
});

export const reviewActionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT', 'REQUEST_VIDEO']),
  adminNote: z.string().trim().max(300, 'Not en fazla 300 karakter olabilir.').optional(),
});

export const adjustPointsSchema = z.object({
  points: z
    .number()
    .int('Puan tam sayı olmalıdır.')
    .min(0, 'Puan 0’dan küçük olamaz.')
    .max(1000000, 'Puan üst sınırı aşıldı.'),
});