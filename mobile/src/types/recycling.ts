export interface RecyclingCard {
  code: string; // the text inside the QR code, e.g. "ECO-7KQ2M9XA"
  fullName: string;
  createdAt: string;
}

export interface PointsSummary {
  balance: number;
  pendingPoints: number; // waiting for a review
  totalEarned: number;
}

export type TransactionType = 'EARNED' | 'REDEEMED';

export interface PointTransaction {
  id: number;
  type: TransactionType;
  points: number; // + earned, - spent
  description: string;
  dropOffId: number | null;
  voucherCode: string | null;
  createdAt: string;
}

export type DropOffStatus = 'CREDITED' | 'PENDING_REVIEW' | 'REJECTED';

export interface DropOffItem {
  wasteTypeId: number;
  wasteTypeName: string;
  color: string;
  weightKg: number;
  pointsPerKg: number;
  multiplier: number;
  campaignName: string | null;
  points: number;
}

// A receipt from a collection centre
export interface DropOff {
  id: number;
  receiptNumber: string;
  centreName: string;
  items: DropOffItem[];
  totalWeightKg: number;
  totalPoints: number;
  status: DropOffStatus;
  reviewNote: string | null;
  createdAt: string;
}

export interface Reward {
  id: number;
  name: string;
  description: string | null;
  pointsCost: number;
  stock: number | null; // null = no limit
  active: boolean;
}

export type RedemptionStatus = 'ISSUED' | 'COLLECTED';

export interface Redemption {
  id: number;
  rewardName: string;
  points: number;
  voucherCode: string;
  status: RedemptionStatus;
  createdAt: string;
  collectedAt: string | null;
}