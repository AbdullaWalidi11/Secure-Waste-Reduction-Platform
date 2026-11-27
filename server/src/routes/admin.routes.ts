import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { prisma } from '../config/prisma';
import { ACTION_REGISTRY } from '../config/actionRegistry';
import { authenticateUser, requireRole } from '../middleware/auth';
import {
  generateVoucherSchema,
  reviewActionSchema,
  adjustPointsSchema,
} from '../schemas/admin.schema';
import { checkAndGrantMilestoneRewards } from '../services/reward.service';

const router = Router();

// RBAC Enforcement: Every endpoint below requires a valid ADMIN session
router.use(authenticateUser, requireRole('ADMIN'));

// GET /api/admin/actions — List actions for moderation (default: PENDING_REVIEW)
router.get('/actions', async (req: Request, res: Response): Promise<void> => {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status : 'PENDING_REVIEW';
    const validStatuses = ['PENDING_REVIEW', 'AWAITING_VIDEO', 'APPROVED', 'REJECTED', 'ALL'];
    const status = validStatuses.includes(statusParam) ? statusParam : 'PENDING_REVIEW';

    const actions = await prisma.ecoAction.findMany({
      where: status === 'ALL' ? {} : { status },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            points: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.status(200).json({ success: true, actions });
  } catch (error) {
    console.error('Admin fetch actions error:', error);
    res.status(500).json({ success: false, message: 'Eylemler yüklenemedi.' });
  }
});

// PATCH /api/admin/actions/:id/review — Approve, Reject, or Request Video Proof
router.patch('/actions/:id/review', async (req: Request, res: Response): Promise<void> => {
  try {
    const actionId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!actionId) {
      res.status(400).json({ success: false, message: 'Geçersiz eylem kimliği.' });
      return;
    }

    const parsed = reviewActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz inceleme kararı.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { decision, adminNote } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.ecoAction.findUnique({ where: { id: actionId } });
      if (!existing) {
        throw new Error('ACTION_NOT_FOUND');
      }

      const nextStatus =
        decision === 'APPROVE'
          ? 'APPROVED'
          : decision === 'REJECT'
            ? 'REJECTED'
            : 'AWAITING_VIDEO';

      // Atomic check: only review items currently in PENDING_REVIEW (prevents double-credit)
      const updated = await tx.ecoAction.updateMany({
        where: {
          id: actionId,
          status: 'PENDING_REVIEW',
        },
        data: {
          status: nextStatus,
          adminNote: adminNote || null,
          reviewedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        throw new Error('ACTION_ALREADY_REVIEWED');
      }

      // Credit points & check milestone rewards ONLY when approved
      if (decision === 'APPROVE') {
        const updatedUser = await tx.user.update({
          where: { id: existing.userId },
          data: { points: { increment: existing.pointsAwarded } },
          select: { id: true, points: true },
        });

        await checkAndGrantMilestoneRewards(tx, existing.userId, updatedUser.points);
      }

      return tx.ecoAction.findUnique({ where: { id: actionId } });
    });

    const msgMap = {
      APPROVE: 'Eylem onaylandı ve puan kullanıcıya aktarıldı.',
      REJECT: 'Eylem reddedildi.',
      REQUEST_VIDEO: 'Kullanıcıdan ek video kanıtı talep edildi.',
    };

    res.status(200).json({
      success: true,
      message: msgMap[decision],
      action: result,
    });
  } catch (error: any) {
    if (error.message === 'ACTION_NOT_FOUND') {
      res.status(404).json({ success: false, message: 'Eylem bulunamadı.' });
      return;
    }
    if (error.message === 'ACTION_ALREADY_REVIEWED') {
      res.status(409).json({
        success: false,
        message: 'Bu eylem zaten incelenmiş veya video bekleniyor.',
      });
      return;
    }
    console.error('Admin review error:', error);
    res.status(500).json({ success: false, message: 'İnceleme işlemi başarısız oldu.' });
  }
});

// GET /api/admin/vouchers — List all voucher codes
router.get('/vouchers', async (_req: Request, res: Response): Promise<void> => {
  try {
    const vouchers = await prisma.voucherCode.findMany({
      include: {
        usedByUser: {
          select: { username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.status(200).json({ success: true, vouchers });
  } catch (error) {
    console.error('Admin fetch vouchers error:', error);
    res.status(500).json({ success: false, message: 'Kuponlar yüklenemedi.' });
  }
});

// POST /api/admin/vouchers/generate — Generate single-use cryptographic voucher codes
router.post('/vouchers/generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = generateVoucherSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz kupon oluşturma parametreleri.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { actionType, count } = parsed.data;
    const actionDef = ACTION_REGISTRY[actionType];

    if (!actionDef || !actionDef.requiresVoucher) {
      res.status(400).json({
        success: false,
        message: 'Yalnızca kupon gerektiren (Seviye 4) eylemler için kod üretilebilir.',
      });
      return;
    }

    const createdVouchers = [];
    for (let i = 0; i < count; i++) {
      // Cryptographically secure random token (unpredictable, unlike Math.random)
      const randomHex = crypto.randomBytes(6).toString('hex').toUpperCase();
      const code = `ECO-${randomHex}`;

      const voucher = await prisma.voucherCode.create({
        data: {
          code,
          actionType: actionDef.type,
          pointsValue: actionDef.points,
        },
      });
      createdVouchers.push(voucher);
    }

    res.status(201).json({
      success: true,
      message: `${createdVouchers.length} adet tek kullanımlık doğrulama kodu üretildi.`,
      vouchers: createdVouchers,
    });
  } catch (error) {
    console.error('Generate vouchers error:', error);
    res.status(500).json({ success: false, message: 'Kupon kodları üretilemedi.' });
  }
});

// GET /api/admin/users — List users for moderation
router.get('/users', async (_req: Request, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { points: 'desc' },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        points: true,
        createdAt: true,
        _count: {
          select: { ecoActions: true, rewards: true },
        },
      },
    });

    res.status(200).json({ success: true, users });
  } catch (error) {
    console.error('Admin fetch users error:', error);
    res.status(500).json({ success: false, message: 'Kullanıcılar yüklenemedi.' });
  }
});

// PATCH /api/admin/users/:id/points — Reset or adjust suspicious user score
router.patch('/users/:id/points', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!userId) {
      res.status(400).json({ success: false, message: 'Geçersiz kullanıcı kimliği.' });
      return;
    }

    const parsed = adjustPointsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Geçersiz puan değeri.',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { points: parsed.data.points },
      select: {
        id: true,
        username: true,
        points: true,
      },
    });

    res.status(200).json({
      success: true,
      message: `${updatedUser.username} kullanıcısının puanı ${updatedUser.points} olarak güncellendi.`,
      user: updatedUser,
    });
  } catch (error) {
    console.error('Admin adjust points error:', error);
    res.status(500).json({ success: false, message: 'Kullanıcı puanı güncellenemedi.' });
  }
});

export default router;