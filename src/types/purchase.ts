// Shapes of the purchase endpoints in docs/purchases_api.md of the backend (snake_case, as the backend sends them).

/** The licence categories (the enabled values of the licence_categories list); the code is always lower case. */
export type CategoryCode = 'a' | 'a_taxi' | 'b1' | 'b2' | 'c';

export type PurchaseStatus = 'pending' | 'paid' | 'failed' | 'refunded';

/** One purchase of one licence category. Net and VAT are null until the payment is confirmed. */
export interface Purchase {
  purchase_id: number;
  user_id: number;
  student_name: string;
  category_code: string;
  category_label: string;
  amount: number;
  net_amount: number | null;
  vat_amount: number | null;
  status: PurchaseStatus;
  mpesa_payment_id: number | null;
  mpesa_receipt_number: string | null;
  paid_at: string | null;
  date_created: string;
}

/** The reply of GET /api/purchases/mine and GET /api/purchases; count is the rows returned, not a total. */
export interface PurchaseList {
  purchases: Purchase[];
  count: number;
}

export interface PurchaseListQuery {
  status?: PurchaseStatus;
  category_code?: string;
  limit?: number;
  offset?: number;
}

/** POST /api/purchases: the price is the server's, never sent. */
export interface StartPurchaseInput {
  category_code: string;
  /** The M-Pesa number that receives the prompt. */
  phone: string;
}

export interface StartPurchasePayment {
  status: 'completed' | 'processing';
  message: string;
  checkout_request_id: string;
  payment_id: number;
  amount_kes: number;
  purchase_id: number;
  purpose: string;
}

export interface StartPurchaseResult {
  purchase_id: number;
  amount: number;
  payment: StartPurchasePayment;
}

/** POST /api/students/register (public). */
export interface RegisterStudentInput {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}
