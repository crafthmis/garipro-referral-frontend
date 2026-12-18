import { apiRequest } from './http';
import type {
  PayoutBatchDetail,
  PayoutBatchList,
  PayoutDetail,
  PayoutDetailList,
  PayoutListQuery,
  PayoutSchedule,
  PayoutsPaused,
  SavePayoutDetailsInput,
  SavePayoutDetailsResult,
  SetPayoutScheduleInput,
  WhtSchedule,
} from '@/types/payout';

// Failures throw ApiError (or an Http*Error); classify them with commissionErrors.ts.
// Every write is sent once: allowFallback false, because the first attempt may have reached the server.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const _id = (value: number): string => encodeURIComponent(String(value));

const _write = <T>(path: string, method: 'POST' | 'PUT', body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }, true, {
    allowFallback: false,
  });

/** payout_details.manage_own: the earner's payout details, or null when none were saved yet. */
export const getMyPayoutDetails = (): Promise<PayoutDetail | null> =>
  apiRequest<PayoutDetail | null>('/api/payout-details/mine');

/** payout_details.manage_own: saves the number and the KRA PIN; a changed number clears verification and holds payouts. */
export const saveMyPayoutDetails = (input: SavePayoutDetailsInput): Promise<SavePayoutDetailsResult> =>
  _write<SavePayoutDetailsResult>('/api/payout-details/mine', 'PUT', input);

/** payouts.read_all: every earner's payout details. */
export const listPayoutDetails = (query: PayoutListQuery = {}): Promise<PayoutDetailList> =>
  apiRequest<PayoutDetailList>(`/api/payout-details${_query({ limit: query.limit, offset: query.offset })}`);

/** payouts.manage: marks one earner's details verified. */
export const verifyPayoutDetails = (userId: number): Promise<void> =>
  _write<void>(`/api/payout-details/${_id(userId)}/verify`, 'POST');

/** payouts.read_all: the payout batches, newest first. */
export const listPayoutBatches = (query: PayoutListQuery = {}): Promise<PayoutBatchList> =>
  apiRequest<PayoutBatchList>(`/api/payouts/batches${_query({ limit: query.limit, offset: query.offset })}`);

/** payouts.read_all: one batch with its payouts. */
export const getPayoutBatch = (batchId: number): Promise<PayoutBatchDetail> =>
  apiRequest<PayoutBatchDetail>(`/api/payouts/batches/${_id(batchId)}`);

/** payouts.read_all: the withholding schedule of a batch. */
export const getPayoutWhtSchedule = (batchId: number): Promise<WhtSchedule> =>
  apiRequest<WhtSchedule>(`/api/payouts/batches/${_id(batchId)}/wht-schedule`);

/** payouts.manage: marks a pending payout paid, with the M-Pesa reference (3 to 50 characters, unique). */
export const markPayoutPaid = (payoutId: number, reference: string): Promise<void> =>
  _write<void>(`/api/payouts/${_id(payoutId)}/mark-paid`, 'POST', { reference });

/** payouts.manage: marks a pending payout failed; its commissions return to payable. */
export const markPayoutFailed = (payoutId: number, reason: string): Promise<void> =>
  _write<void>(`/api/payouts/${_id(payoutId)}/mark-failed`, 'POST', { reason });

/** payouts.read_all: whether the payout batch is switched off. */
export const getPayoutsPaused = (): Promise<PayoutsPaused> => apiRequest<PayoutsPaused>('/api/payouts/pause');

/** payouts.manage: switches the payout batch off or on. */
export const setPayoutsPaused = (paused: boolean): Promise<PayoutsPaused> =>
  _write<PayoutsPaused>('/api/payouts/pause', 'PUT', { paused });

/** payouts.read_all: the payout period, the day it runs and the next run date. */
export const getPayoutSchedule = (): Promise<PayoutSchedule> => apiRequest<PayoutSchedule>('/api/payouts/schedule');

/** payouts.manage: sets the payout period and day; applies from the next run, past batches are not changed. */
export const setPayoutSchedule = (input: SetPayoutScheduleInput): Promise<PayoutSchedule> =>
  _write<PayoutSchedule>('/api/payouts/schedule', 'PUT', input);
