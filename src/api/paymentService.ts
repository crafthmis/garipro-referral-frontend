import { apiRequest } from './http';
import type {
  InitiatePaymentInput,
  InitiatePaymentResult,
  MpesaPayment,
  PaymentListQuery,
  PaymentListResult,
  ResolvePaymentInput,
  ResolvePaymentResult,
  StuckPaymentList,
} from '@/types/payment';

// Failures throw ApiError (or an Http*Error); classify them with paymentErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

/**
 * Sends the STK prompt and WAITS for the customer (up to the gateway timeout, about 90 seconds).
 * Resolves with status "completed" (200) or "processing" (202: paid, delivery pending). A failure is
 * payment_cancelled / payment_failed (402), payment_in_progress (409, data = the open payment) or
 * 502 gateway_* / payment_unconfirmed. Never retried automatically: the first attempt may have reached the server.
 */
export const initiateMpesaPayment = (input: InitiatePaymentInput): Promise<InitiatePaymentResult> =>
  apiRequest<InitiatePaymentResult>(
    '/api/payments/mpesa/initiate',
    { method: 'POST', body: JSON.stringify(input) },
    true,
    { allowFallback: false },
  );

/** One payment by checkout request id (or the temporary reference it was created with). A pure read. */
export const getMpesaPaymentStatus = (checkoutRequestId: string): Promise<MpesaPayment> =>
  apiRequest<MpesaPayment>(`/api/payments/mpesa/status/${encodeURIComponent(checkoutRequestId)}`);

/** The caller's own payments. */
export const getMyPayments = (query: PaymentListQuery = {}): Promise<PaymentListResult> =>
  apiRequest<PaymentListResult>(`/api/payments/mpesa/mine${_query({ ...query, user_id: undefined })}`);

/** Every payment (admin). */
export const getAllPayments = (query: PaymentListQuery = {}): Promise<PaymentListResult> =>
  apiRequest<PaymentListResult>(`/api/payments/mpesa/${_query({ ...query })}`);

/** Payments that need a person (admin). */
export const getStuckPayments = (): Promise<StuckPaymentList> =>
  apiRequest<StuckPaymentList>('/api/payments/mpesa/stuck');

/** Settles a payment stuck pending: "resolve" with the M-Pesa receipt, or "dismiss" (admin). */
export const resolveMpesaPayment = (paymentId: number, input: ResolvePaymentInput): Promise<ResolvePaymentResult> =>
  apiRequest<ResolvePaymentResult>(`/api/payments/mpesa/${paymentId}/resolve`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
