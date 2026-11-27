import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { registerSchema, loginSchema } from '../schemas/auth.schema';
import { authRateLimiter } from '../middleware/rateLimiter';
import { authenticateUser, AuthUserPayload } from '../middleware/auth';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_dev_only';
const SALT_ROUNDS = 12; // Mandatory: >= 10 rounds

// Helper to issue JWT in an HttpOnly, SameSite=Strict cookie (XSS & CSRF mitigation)
const setAuthCookie = (res: Response, payload: AuthUserPayload): void => {
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

  res.cookie('token', token, {
    httpOnly: true, // Prevents client-side JS (XSS) from reading the token
    sameSite: 'strict', // Mitigates Cross-Site Request Forgery (CSRF)
    secure: process.env.NODE_ENV === 'production', // HTTPS-only in production
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// POST /api/auth/register
router.post('/register', authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate & sanitize payload with Zod
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz kayıt bilgileri.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { username, email, password } = parsed.data;

    // 2. Check if username or email is already taken
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
      select: { email: true, username: true },
    });

    if (existingUser) {
      const conflictMsg =
        existingUser.email === email
          ? 'Bu e-posta adresi zaten kullanılıyor.'
          : 'Bu kullanıcı adı zaten alınmış.';
      res.status(409).json({ success: false, message: conflictMsg });
      return;
    }

    // 3. Hash password using bcrypt (never store plaintext)
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // 4. Create user (Role is strictly forced to 'USER' server-side)
    const newUser = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        role: 'USER',
      },
      // Explicitly omit passwordHash from returned object
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        points: true,
        createdAt: true,
      },
    });

    // 5. Issue HttpOnly JWT cookie
    setAuthCookie(res, {
      userId: newUser.id,
      role: newUser.role as 'USER' | 'ADMIN',
      username: newUser.username,
    });

    res.status(201).json({
      success: true,
      message: 'Kayıt başarılı! YeşilAdım platformuna hoş geldiniz.',
      user: newUser,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Kayıt sırasında bir sunucu hatası oluştu.',
    });
  }
});

// POST /api/auth/login
router.post('/login', authRateLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Lütfen tüm alanları doldurun.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { identifier, password } = parsed.data;
    const normalizedIdentifier = identifier.toLowerCase();

    // Find user by either email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedIdentifier }, { username: identifier }],
      },
    });

    // Generic error message prevents attackers from enumerating valid usernames/emails
    const invalidMsg = 'Kullanıcı adı/e-posta veya şifre hatalı.';

    if (!user) {
      res.status(401).json({ success: false, message: invalidMsg });
      return;
    }

    // Constant-time password comparison via bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({ success: false, message: invalidMsg });
      return;
    }

    setAuthCookie(res, {
      userId: user.id,
      role: user.role as 'USER' | 'ADMIN',
      username: user.username,
    });

    // Never return passwordHash
    res.status(200).json({
      success: true,
      message: 'Giriş başarılı.',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        points: user.points,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Giriş sırasında bir sunucu hatası oluştu.',
    });
  }
});

// GET /api/auth/me — Verify active session and fetch fresh user data
router.get('/me', authenticateUser, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        points: true,
        createdAt: true,
      },
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
      return;
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('Auth me error:', error);
    res.status(500).json({ success: false, message: 'Kullanıcı bilgisi alınamadı.' });
  }
});

// POST /api/auth/logout — Clear HttpOnly cookie
router.post('/logout', (_req: Request, res: Response): void => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });

  res.status(200).json({
    success: true,
    message: 'Başarıyla çıkış yapıldı.',
  });
});

export default router;