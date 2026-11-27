import { z } from 'zod';

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır.')
    .max(20, 'Kullanıcı adı en fazla 20 karakter olmalıdır.')
    // Strict alphanumeric + underscore only -> prevents Stored XSS on the public leaderboard
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Kullanıcı adı yalnızca harf, rakam ve alt çizgi (_) içerebilir.'
    ),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Geçerli bir e-posta adresi giriniz.'),

  password: z
    .string()
    .min(8, 'Şifre en az 8 karakter olmalıdır.')
    .max(72, 'Şifre en fazla 72 karakter olmalıdır.') // bcrypt truncates passwords beyond 72 bytes
    .regex(/[A-Z]/, 'Şifre en az bir büyük harf içermelidir.')
    .regex(/[a-z]/, 'Şifre en az bir küçük harf içermelidir.')
    .regex(/[0-9]/, 'Şifre en az bir rakam içermelidir.'),
});

export const loginSchema = z.object({
  // Allow login with either email or username
  identifier: z
    .string()
    .trim()
    .min(1, 'Kullanıcı adı veya e-posta gereklidir.'),

  password: z
    .string()
    .min(1, 'Şifre gereklidir.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;