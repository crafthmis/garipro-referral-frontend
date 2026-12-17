import type { OffsetPage } from './common';

// Shapes of the referral endpoints in docs/instructor_api.md (snake_case, as the backend sends them).

export type ReferralStatus = 'open' | 'used' | 'expired' | 'revoked' | 'locked';

/** The ID number and the link are never returned; contacts are masked. */
export interface Referral {
  referral_id: number;
  status: ReferralStatus;
  id_type: string;
  id_type_name: string;
  email_masked: string | null;
  phone_masked: string | null;
  first_name: string | null;
  referrer_usr_id: number;
  referrer_name: string;
  expires_at: string;
  used_at: string | null;
  application_id: number | null;
  date_created: string;
}

export type ReferralList = OffsetPage<Referral>;

export interface ReferralListQuery {
  status?: ReferralStatus;
  /** Staff list only. */
  q?: string;
  limit?: number;
  offset?: number;
}

/** POST /api/referrals: at least one of email or phone. */
export interface CreateReferralInput {
  id_type: string;
  id_number: string;
  email?: string;
  phone?: string;
  first_name?: string;
}

export interface CreateReferralResult {
  referral_id: number;
  status: 'open';
  expires_at: string;
  /** True when an earlier open referral for the same ID was revoked and this one took its place. */
  replaced: boolean;
  notified: { email: boolean; sms: boolean };
}

/** POST /api/referrals/verify. */
export interface VerifyReferralInput {
  /** The `ref` value of the link. */
  token: string;
  /** The email or phone the referral was sent to. */
  contact: string;
  id_type: string;
  id_number: string;
}

export interface VerifyReferralResult {
  apply_token: string;
  expires_in_seconds: number;
  prefill: {
    first_name: string | null;
    email: string | null;
    phone: string | null;
    id_type: string;
    id_number: string;
  };
}
