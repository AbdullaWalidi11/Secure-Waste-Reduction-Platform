import { z } from 'zod';

export const logActionSchema = z.object({
  actionType: z
    .string()
    .trim()
    .min(1, 'Eylem türü seçilmelidir.')
    .regex(/^[A-Z0-9_]+$/, 'Geçersiz eylem türü formatı.'),
});

export const redeemVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, 'Kupon kodu geçersiz.')
    .max(64, 'Kupon kodu çok uzun.')
    .regex(/^[A-Z0-9-]+$/, 'Kupon kodu yalnızca harf, rakam ve tire (-) içerebilir.'),
});