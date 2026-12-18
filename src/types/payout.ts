// Shapes of the payout endpoints in docs/commission_api.md of the backend (snake_case, as the backend sends them).

/** GET /api/payout-details/mine; the reply is null when nothing was saved yet. */
export interface PayoutDetail {
  mpesa_phone: string;
  kra_pin: string;
  verified: boolean;
  payout_hold_until: string | null;
}

export interface SavePayoutDetailsInput {
  mpesa_phone: string;
  kra_pin: string;
}

export interface SavePayoutDetailsResult {
  number_changed: boolean;
}

/** One earner's payout details in the staff list. */
export interface PayoutDetailRow {
  usr_id: number;
  first_name: string;
  last_name: string;
  mpesa_phone: string;
  kra_pin: string;
  verified: boolean;
  payout_hold_until: string | null;
}

export interface PayoutDetailList {
  payout_details: PayoutDetailRow[];
  count: number;
}

export interface PayoutListQuery {
  limit?: number;
  offset?: number;
}

export type PayoutBatchStatus = 'open' | 'paused' | 'closed';

export interface PayoutBatch {
  batch_id: number;
  friday_date: string;
  status: PayoutBatchStatus;
  payout_count: number;
  held_back_count: number;
  total_net: number;
  total_gross: number;
  total_wht: number;
  wht_due_date: string | null;
  note: string | null;
}

export interface PayoutBatchList {
  batches: PayoutBatch[];
  count: number;
}

export type PayoutStatus = 'pending' | 'sending' | 'paid' | 'failed';

export interface Payout {
  payout_id: number;
  usr_id: number;
  first_name: string;
  last_name: string;
  mpesa_phone: string;
  amount: number;
  gross_amount: number;
  wht_amount: number;
  status: PayoutStatus;
  mpesa_reference: string | null;
  failure_reason: string | null;
  paid_at: string | null;
}

export interface PayoutBatchDetail {
  batch: PayoutBatch;
  payouts: Payout[];
}

/** One line of the iTax withholding return. */
export interface WhtScheduleLine {
  usr_id: number;
  kra_pin: string;
  gross_amount: number;
  wht_amount: number;
  net_amount: number;
}

export interface WhtSchedule {
  schedule: WhtScheduleLine[];
  wht_due_date: string | null;
}

export interface PayoutsPaused {
  paused: boolean;
}
