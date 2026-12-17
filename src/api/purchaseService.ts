import { apiRequest } from './http';
import type {
  Purchase,
  PurchaseList,
  PurchaseListQuery,
  RegisterStudentInput,
  StartPurchaseInput,
  StartPurchaseResult,
} from '@/types/purchase';

export type { Purchase };

// Failures throw ApiError (or an Http*Error); classify them with purchaseErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const _json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

/** Public: creates a student account. Nobody is signed in; the student signs in with the one-time code afterwards. */
export const registerStudent = (input: RegisterStudentInput): Promise<void> =>
  apiRequest<void>('/api/students/register', _json(input), false, { allowFallback: false });

/**
 * purchases.create: starts a purchase of one licence category, sends the M-Pesa prompt and WAITS until the student
 * pays or answers (about 90 seconds). Never retried automatically: the first attempt may have reached the server.
 */
export const startPurchase = (input: StartPurchaseInput): Promise<StartPurchaseResult> =>
  apiRequest<StartPurchaseResult>('/api/purchases', _json(input), true, { allowFallback: false });

/** purchases.read_own: the signed-in student's purchases, newest first. */
export const getMyPurchases = (): Promise<PurchaseList> => apiRequest<PurchaseList>('/api/purchases/mine');

/** purchases.read_all: every purchase, newest first. */
export const getPurchases = (query: PurchaseListQuery = {}): Promise<PurchaseList> =>
  apiRequest<PurchaseList>(
    `/api/purchases${_query({ status: query.status, category_code: query.category_code, limit: query.limit, offset: query.offset })}`,
  );
