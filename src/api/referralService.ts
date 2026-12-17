import { apiRequest } from './http';
import type {
  CreateReferralInput,
  CreateReferralResult,
  Referral,
  ReferralList,
  ReferralListQuery,
  VerifyReferralInput,
  VerifyReferralResult,
} from '@/types/referral';

// Failures throw ApiError (or an Http*Error); classify them with referralErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const _json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

/**
 * Public: checks that the person holds the link and gives the apply token for the sign-up form.
 * Never sent twice (every wrong try counts against the five the link allows).
 */
export const verifyReferral = (input: VerifyReferralInput): Promise<VerifyReferralResult> =>
  apiRequest<VerifyReferralResult>('/api/referrals/verify', _json(input), false, { allowFallback: false });

/** referrals.create: sends a one-time link to the referred person. Creating again for the same ID replaces the link. */
export const createReferral = (input: CreateReferralInput): Promise<CreateReferralResult> =>
  apiRequest<CreateReferralResult>('/api/referrals', _json(input), true, { allowFallback: false });

/** referrals.read_own: the signed-in instructor's own referrals. */
export const listMyReferrals = (query: ReferralListQuery = {}): Promise<ReferralList> =>
  apiRequest<ReferralList>(
    `/api/instructors/me/referrals${_query({ status: query.status, limit: query.limit, offset: query.offset })}`,
  );

/** referrals.read_all: every referral. */
export const listStaffReferrals = (query: ReferralListQuery = {}): Promise<ReferralList> =>
  apiRequest<ReferralList>(`/api/staff/referrals${_query({ ...query })}`);

/** referrals.revoke: closes an open referral. */
export const revokeReferral = (id: number): Promise<Referral> =>
  apiRequest<Referral>(`/api/staff/referrals/${id}/revoke`, { method: 'POST' }, true, { allowFallback: false });
