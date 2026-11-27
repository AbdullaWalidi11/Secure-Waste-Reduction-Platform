import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import multer from 'multer';

import authRoutes from './routes/auth.routes';
import actionRoutes from './routes/action.routes';
import voucherRoutes from './routes/voucher.routes';
import leaderboardRoutes from './routes/leaderboard.routes';
import adminRoutes from './routes/admin.routes';
import { authenticateUser } from './middleware/auth';

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// 1. Security HTTP Headers (Helmet)
// crossOriginResourcePolicy: 'cross-origin' allows our Vite frontend to display uploaded proof media
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. Strict CORS Policy — Allow ONLY our Vite frontend with credentials (HttpOnly cookies)
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// 3. Body & Cookie Parsers (with payload size limit to prevent DoS)
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// 4. Protected Static Serving for Proof Media (requires active login session)
app.use(
  '/uploads',
  authenticateUser,
  express.static(path.join(__dirname, '../uploads'))
);

// 5. Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, status: 'ok' });
});

// 6. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/vouchers', voucherRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);

// 7. Global Error Handler (handles Multer errors & prevents stack-trace leaks)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        message: 'Dosya boyutu izin verilen sınırı aşıyor.',
      });
      return;
    }
    res.status(400).json({ success: false, message: `Dosya yükleme hatası: ${err.message}` });
    return;
  }

  if (err.message.startsWith('Sadece ')) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: 'Beklenmeyen bir sunucu hatası oluştu.',
  });
});

app.listen(PORT, () => {
  console.log(`YeşilAdım API server running securely on http://localhost:${PORT}`);
  console.log(`CORS allowed origin: ${CLIENT_ORIGIN}`);
});