import crypto from 'crypto';
import { Prisma } from '@prisma/client';

interface RewardMilestone {
  threshold: number;
  type: 'DISCOUNT_CODE' | 'TREE_PLANTED' | 'CERTIFICATE';
  title: string;
  codePrefix: string;
}

const REWARD_MILESTONES: RewardMilestone[] = [
  {
    threshold: 1000,
    type: 'DISCOUNT_CODE',
    title: '%10 Sıfır Atık Mağaza İndirim Kodu',
    codePrefix: 'YESIL10',
  },
  {
    threshold: 2500,
    type: 'DISCOUNT_CODE',
    title: '%20 Organik Kafe / Bisiklet Bakım İndirimi',
    codePrefix: 'YESIL20',
  },
  {
    threshold: 5000,
    type: 'DISCOUNT_CODE',
    title: '%40 Eko-Marka Özel İndirim Kodu',
    codePrefix: 'YESIL40',
  },
  {
    threshold: 5000,
    type: 'TREE_PLANTED',
    title: 'Adınıza 1 Fidan Dikimi (TEMA Dijital Sertifika)',
    codePrefix: 'TEMA-FIDAN',
  },
];

// Runs inside a Prisma transaction whenever a user's points increase
export async function checkAndGrantMilestoneRewards(
  tx: Prisma.TransactionClient,
  userId: string,
  currentPoints: number
): Promise<void> {
  const existingRewards = await tx.reward.findMany({
    where: { userId },
    select: { threshold: true, type: true },
  });

  const existingKeys = new Set(existingRewards.map((r) => `${r.threshold}:${r.type}`));

  for (const milestone of REWARD_MILESTONES) {
    const key = `${milestone.threshold}:${milestone.type}`;
    if (currentPoints >= milestone.threshold && !existingKeys.has(key)) {
      const randomToken = crypto.randomBytes(4).toString('hex').toUpperCase();
      await tx.reward.create({
        data: {
          userId,
          type: milestone.type,
          title: milestone.title,
          value: `${milestone.codePrefix}-${randomToken}`,
          threshold: milestone.threshold,
        },
      });
    }
  }
}