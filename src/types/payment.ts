export type MpesaStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

export interface InitiatePaymentInput {
  /** Kenyan mobile number; the server normalises it. */
  phone_number: string;
  /** Whole Kenya Shillings, at least 1. */
  amount_kes: number;
  purchase_id?: number | null;
  /** For example "course_category"; blank = generic. */
  purpose?: string;
}

/** Reply of POST /payments/mpesa/initiate. `status` is "completed" (200) or "processing" (202). */
export interface InitiatePaymentResult {
  payment_id: number;
  checkout_request_id: string;
  amount_kes: number;
  purchase_id?: number;
  purpose?: string;
  message: string;
  status?: 'completed' | 'processing';
}

export interface MpesaPayment {
  payment_id: number;
  checkout_request_id: string;
  merchant_request_id?: string;
  user_id: number;
  /** Masked by the server. */
  phone_number: string;
  purchase_id: number | null;
  purpose: string;
  amount_kes: number;
  status: MpesaStatus;
  mpesa_receipt_number?: string;
  gateway_message?: string;
  fulfilled: boolean;
  initiated_at: string;
  completed_at?: string;
  date_created: string;
  last_updated: string;
}

export interface PaymentListQuery {
  status?: MpesaStatus;
  purpose?: string;
  /** YYYY-MM-DD */
  date_from?: string;
  /** YYYY-MM-DD, the whole day is included. */
  date_to?: string;
  limit?: number;
  offset?: number;
  /** Admin list only. */
  user_id?: number;
}

export interface PaymentListResult {
  payments: MpesaPayment[];
  total_count: number;
  limit: number;
  offset: number;
}

export interface StuckPayment {
  payment_id: number;
  kind: 'payment_pending' | 'payment_unfulfilled';
  user_id: number;
  phone_number: string;
  purchase_id: number | null;
  purpose: string;
  amount_kes: number;
  status: MpesaStatus;
  mpesa_receipt_number?: string;
  minutes_stuck: number;
  initiated_at: string;
  completed_at?: string;
}

export interface StuckPaymentList {
  items: StuckPayment[];
  after_seconds: number;
}

export type ResolveAction = 'resolve' | 'dismiss';

export interface ResolvePaymentInput {
  action: ResolveAction;
  /** Required for "resolve". */
  receipt?: string;
}

export interface ResolvePaymentResult {
  payment_id: number;
  status: MpesaStatus;
}
