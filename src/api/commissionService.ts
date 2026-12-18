import { apiRequest } from './http';
import type { CommissionList, CommissionListQuery, MyCommissions, RefundResult } from '@/types/commission';

// Failures throw ApiError (or an Http*Error); classify them with commissionErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

/** commissions.read_own: the signed-in earner's totals and commission rows, newest first. */
export const getMyCommissions = (): Promise<MyCommissions> => apiRequest<MyCommissions>('/api/commissions/mine');

/** commissions.read_all: every commission row, newest first. */
export const getCommissions = (query: CommissionListQuery = {}): Promise<CommissionList> =>
  apiRequest<CommissionList>(
    `/api/commissions${_query({ status: query.status, user_id: query.user_id, limit: query.limit, offset: query.offset })}`,
  );

/** purchases.refund: refunds a paid purchase and reverses its commissions. Never retried automatically. */
export const refundPurchase = (purchaseId: number, reason: string): Promise<RefundResult> =>
  apiRequest<RefundResult>(
    `/api/purchases/${encodeURIComponent(String(purchaseId))}/refund`,
    { method: 'POST', body: JSON.stringify({ reason }) },
    true,
    { allowFallback: false },
  );
