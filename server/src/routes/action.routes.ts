import { Router, Request, Response } from "express";
import fs from "fs";
import { prisma } from "../config/prisma";
import { ACTION_REGISTRY } from "../config/actionRegistry";
import { logActionSchema } from "../schemas/action.schema";
import { authenticateUser } from "../middleware/auth";
import { actionRateLimiter } from "../middleware/rateLimiter";
import { uploadProof, uploadVideoProof } from "../middleware/upload";

const router = Router();

// Helper to delete an uploaded file if validation/business rules fail (prevents disk-fill abuse)
const cleanupUploadedFile = (file?: Express.Multer.File): void => {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, (err) => {
      if (err) console.error("Failed to clean up rejected upload:", err);
    });
  }
};

// GET /api/actions/catalog — Public catalog of all eco-actions (Single source of truth)
router.get("/catalog", (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    actions: Object.values(ACTION_REGISTRY),
  });
});

// GET /api/actions/mine — Authenticated user's action history & earned rewards
router.get(
  "/mine",
  authenticateUser,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;

      const [actions, rewards] = await Promise.all([
        prisma.ecoAction.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        prisma.reward.findMany({
          where: { userId },
          orderBy: { issuedAt: "desc" },
        }),
      ]);

      res.status(200).json({
        success: true,
        actions,
        rewards,
      });
    } catch (error) {
      console.error("Fetch user actions error:", error);
      res.status(500).json({
        success: false,
        message: "Eylem geçmişi yüklenirken bir hata oluştu.",
      });
    }
  },
);

// POST /api/actions/log — Submit an eco-action with MANDATORY photo proof
router.post(
  "/log",
  authenticateUser,
  actionRateLimiter,
  uploadProof.single("proofPhoto"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      // 1. Validate request body with Zod (never accepts `points` from client)
      const parsed = logActionSchema.safeParse(req.body);
      if (!parsed.success) {
        cleanupUploadedFile(req.file);
        res.status(400).json({
          success: false,
          message: "Geçersiz eylem verisi.",
          errors: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      // 2. Enforce non-negotiable photo proof
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: "Bu eylem için fotoğraf kanıtı yüklemek zorunludur.",
        });
        return;
      }

      const { actionType } = parsed.data;
      const actionDef = ACTION_REGISTRY[actionType];

      // 3. Verify action exists in server registry and is not voucher-only
      if (!actionDef) {
        cleanupUploadedFile(req.file);
        res.status(400).json({
          success: false,
          message: "Tanımsız çevre eylemi.",
        });
        return;
      }

      if (actionDef.requiresVoucher) {
        cleanupUploadedFile(req.file);
        res.status(400).json({
          success: false,
          message:
            "Bu eylem yalnızca tek kullanımlık doğrulama kodu (kupon) ile kaydedilebilir.",
        });
        return;
      }

      // 4. Enforce server-side daily limit per actionType
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const todayCount = await prisma.ecoAction.count({
        where: {
          userId: req.user!.userId,
          actionType,
          createdAt: { gte: startOfToday },
          status: { not: "REJECTED" }, // Rejected attempts don't lock out genuine retries
        },
      });

      if (todayCount >= actionDef.dailyLimit) {
        cleanupUploadedFile(req.file);
        res.status(429).json({
          success: false,
          message: `Bu eylem için günlük limite (${actionDef.dailyLimit}) ulaştınız. Yarın tekrar deneyebilirsiniz.`,
        });
        return;
      }

      // 5. Create EcoAction in PENDING_REVIEW state (points are credited ONLY after Admin approval)
      const createdAction = await prisma.ecoAction.create({
        data: {
          userId: req.user!.userId,
          actionType: actionDef.type,
          pointsAwarded: actionDef.points, // Strictly from server registry
          status: "PENDING_REVIEW",
          proofPhotoUrl: `/uploads/${req.file.filename}`,
        },
      });

      res.status(201).json({
        success: true,
        message:
          "Eyleminiz ve fotoğraf kanıtınız alındı! Yönetici onayından sonra puanınız eklenecektir.",
        action: createdAction,
      });
    } catch (error) {
      cleanupUploadedFile(req.file);
      console.error("Log action error:", error);
      res.status(500).json({
        success: false,
        message: "Eylem kaydedilirken bir hata oluştu.",
      });
    }
  },
);

// POST /api/actions/:id/video — Upload requested follow-up video proof
router.post(
  "/:id/video",
  authenticateUser,
  actionRateLimiter,
  uploadVideoProof.single("proofVideo"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: "Lütfen bir video dosyası yükleyin.",
        });
        return;
      }

      const actionId =
        typeof req.params.id === "string" ? req.params.id.trim() : "";
      if (!actionId) {
        cleanupUploadedFile(req.file);
        res.status(400).json({
          success: false,
          message: "Geçersiz eylem kimliği.",
        });
        return;
      }
      const existingAction = await prisma.ecoAction.findUnique({
        where: { id: actionId },
      });

      // IDOR Prevention: Ensure the action exists AND belongs to the logged-in user
      if (!existingAction || existingAction.userId !== req.user!.userId) {
        cleanupUploadedFile(req.file);
        res.status(404).json({
          success: false,
          message: "Eylem kaydı bulunamadı.",
        });
        return;
      }

      if (existingAction.status !== "AWAITING_VIDEO") {
        cleanupUploadedFile(req.file);
        res.status(400).json({
          success: false,
          message: "Bu eylem için video kanıtı talep edilmemiştir.",
        });
        return;
      }

      const updatedAction = await prisma.ecoAction.update({
        where: { id: actionId },
        data: {
          proofVideoUrl: `/uploads/${req.file.filename}`,
          status: "PENDING_REVIEW", // Send back to admin review queue
        },
      });

      res.status(200).json({
        success: true,
        message:
          "Video kanıtınız yüklendi ve tekrar yönetici onayına gönderildi.",
        action: updatedAction,
      });
    } catch (error) {
      cleanupUploadedFile(req.file);
      console.error("Video proof upload error:", error);
      res.status(500).json({
        success: false,
        message: "Video yüklenirken bir hata oluştu.",
      });
    }
  },
);

export default router;
