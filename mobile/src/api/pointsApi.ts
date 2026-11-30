import { api } from './client';
import type { ApiResponse } from '@/types/api';
import type { DropOff, PointTransaction, PointsSummary, RecyclingCard, Redemption, Reward } from '@/types/recycling';

async function get<T>(url: string): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url);
  return response.data.data;
}

// My QR card, points, receipts and rewards
export const pointsApi = {
  getSummary: () => get<PointsSummary>('/points/me'),
  getHistory: () => get<PointTransaction[]>('/points/me/history'),
  getCard: () => get<RecyclingCard>('/points/me/card'),
  getReceipts: () => get<DropOff[]>('/drop-offs/my'),
  getRewards: () => get<Reward[]>('/rewards'),
  getVouchers: () => get<Redemption[]>('/rewards/redemptions/my'),

  async redeem(rewardId: number): Promise<Redemption> {
    const response = await api.post<ApiResponse<Redemption>>(`/rewards/${rewardId}/redeem`);
    return response.data.data;
  },
};