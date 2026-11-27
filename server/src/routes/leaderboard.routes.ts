import { Router, Request, Response } from 'express';
import { prisma } from '../config/prisma';

const router = Router();

// GET /api/leaderboard — Public top 50 users ranked by points
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const topUsers = await prisma.user.findMany({
      where: { role: 'USER' }, // Exclude admin accounts from public competition
      orderBy: [{ points: 'desc' }, { createdAt: 'asc' }],
      take: 50,
      // Data Minimization: Never expose email or passwordHash publicly
      select: {
        id: true,
        username: true,
        points: true,
        createdAt: true,
      },
    });

    res.status(200).json({
      success: true,
      leaderboard: topUsers.map((user, index) => ({
        rank: index + 1,
        ...user,
      })),
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Liderlik tablosu yüklenirken bir hata oluştu.',
    });
  }
});

export default router;