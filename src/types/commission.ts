// Shapes of the commission and refund endpoints in docs/commission_api.md of the backend (snake_case, as the backend sends them).

export type CommissionKind = 'referral' | 'revenue_share' | 'clawback';
export type CommissionStatus = 'held' | 'payable' | 'batched' | 'paid' | 'reversed';

/** One commission row. Amounts are KES with two decimals; a clawback holds negative amounts. */
export interface Commission {
  commission_id: number;
  purchase_id: number;
  /** Only present in the staff list. */
  usr_id?: number;
  kind: CommissionKind;
  earner_role: string;
  gross_amount: number;
  wht_amount: number;
  net_amount: number;
  wht_rate: number;
  status: CommissionStatus;
  hold_until: string | null;
  payout_id: number | null;
  paid_at: string | null;
  date_created: string;
}

/** Sums of net_amount per status; balance = held + payable + batched. */
export interface CommissionTotals {
  held: number;
  payable: number;
  batched: number;
  paid: number;
  balance: number;
}

/** GET /api/commissions/mine. */
export interface MyCommissions {
  totals: CommissionTotals;
  commissions: Commission[];
}

/** GET /api/commissions; count is the total before paging. */
export interface CommissionList {
  commissions: Commission[];
  count: number;
}

export interface CommissionListQuery {
  status?: CommissionStatus;
  user_id?: number;
  limit?: number;
  offset?: number;
}

/** POST /api/purchases/:id/refund. */
export interface RefundResult {
  reversed: number;
  clawbacks: number;
}
