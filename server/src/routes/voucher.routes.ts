import { Router, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { redeemVoucherSchema } from '../schemas/action.schema';
import { authenticateUser } from '../middleware/auth';
import { actionRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// POST /api/vouchers/redeem — Redeem a single-use cryptographic voucher code
router.post(
  '/redeem',
  authenticateUser,
  actionRateLimiter,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const parsed = redeemVoucherSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: 'Geçersiz kupon kodu formatı.',
          errors: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const { code } = parsed.data;
      const userId = req.user!.userId;

      // Atomic Transaction: Prevents Replay Attacks & Race Conditions (double-spending)
      const result = await prisma.$transaction(async (tx) => {
        // 1. Look up voucher first to distinguish "not found" vs "already used"
        const voucher = await tx.voucherCode.findUnique({
          where: { code },
        });

        if (!voucher) {
          throw new Error('VOUCHER_NOT_FOUND');
        }

        // 2. Atomic conditional update: succeeds ONLY if isUsed is still false
        const claim = await tx.voucherCode.updateMany({
          where: {
            id: voucher.id,
            isUsed: false,
          },
          data: {
            isUsed: true,
            usedByUserId: userId,
            usedAt: new Date(),
          },
        });

        if (claim.count === 0) {
          throw new Error('VOUCHER_ALREADY_USED');
        }

        // 3. Credit points to user atomically
        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            points: { increment: voucher.pointsValue },
          },
          select: {
            id: true,
            username: true,
            points: true,
          },
        });

        // 4. Record an auto-approved EcoAction for audit trail & activity history
        const ecoAction = await tx.ecoAction.create({
          data: {
            userId,
            actionType: voucher.actionType,
            pointsAwarded: voucher.pointsValue,
            status: 'APPROVED',
            proofPhotoUrl: 'VOUCHER_VERIFIED',
            adminNote: `Doğrulama kodu: ${voucher.code}`,
            reviewedAt: new Date(),
          },
        });

        return { voucher, updatedUser, ecoAction };
      });

      res.status(200).json({
        success: true,
        message: `Tebrikler! ${result.voucher.pointsValue} puan hesabınıza eklendi.`,
        pointsAwarded: result.voucher.pointsValue,
        totalPoints: result.updatedUser.points,
        action: result.ecoAction,
      });
    } catch (error: any) {
      if (error.message === 'VOUCHER_NOT_FOUND') {
        res.status(404).json({
          success: false,
          message: 'Böyle bir doğrulama kodu bulunamadı.',
        });
        return;
      }

      if (error.message === 'VOUCHER_ALREADY_USED') {
        res.status(409).json({
          success: false,
          message: 'Bu doğrulama kodu daha önce kullanılmış.',
        });
        return;
      }

      console.error('Voucher redeem error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod kullanılırken bir sunucu hatası oluştu.',
      });
    }
  }
);

export default router;