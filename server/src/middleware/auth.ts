import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthUserPayload {
  userId: string;
  role: 'USER' | 'ADMIN';
  username: string;
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_dev_only';

// Authenticate via HttpOnly Cookie
export const authenticateUser = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.cookies?.token;

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Oturum bulunamadı. Lütfen giriş yapın.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Geçersiz veya süresi dolmuş oturum. Tekrar giriş yapın.',
    });
  }
};

// Role-Based Access Control (RBAC) Guard
export const requireRole = (role: 'ADMIN' | 'USER') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Kimlik doğrulanmadı.' });
      return;
    }

    if (req.user.role !== role) {
      res.status(403).json({
        success: false,
        message: 'Bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır (Yalnızca Yönetici).',
      });
      return;
    }

    next();
  };
};