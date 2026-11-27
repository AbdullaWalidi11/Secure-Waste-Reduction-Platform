export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  points: number;
  createdAt: string;
}

export interface ActionDefinition {
  type: string;
  points: number;
  dailyLimit: number;
  tier: 1 | 2 | 3 | 4;
  turkishTitle: string;
  turkishDescription: string;
  requiresVoucher: boolean;
}

export type EcoActionStatus =
  | 'PENDING_REVIEW'
  | 'AWAITING_VIDEO'
  | 'APPROVED'
  | 'REJECTED';

export interface EcoAction {
  id: string;
  userId: string;
  actionType: string;
  pointsAwarded: number;
  status: EcoActionStatus;
  proofPhotoUrl: string;
  proofVideoUrl: string | null;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  user?: {
    id: string;
    username: string;
    email: string;
    points: number;
  };
}

export interface Reward {
  id: string;
  userId: string;
  type: 'DISCOUNT_CODE' | 'TREE_PLANTED' | 'CERTIFICATE';
  title: string;
  value: string;
  threshold: number;
  issuedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  points: number;
  createdAt: string;
}

export interface VoucherCode {
  id: string;
  code: string;
  actionType: string;
  pointsValue: number;
  isUsed: boolean;
  usedByUserId: string | null;
  usedByUser?: { username: string } | null;
  usedAt: string | null;
  createdAt: string;
}