import { apiRequest } from './http';
import type {
  CreateInviteInput,
  CreateInviteResult,
  InviteList,
  InviteListQuery,
  VerifyInviteInput,
  VerifyInviteResult,
} from '@/types/invite';

// Failures throw ApiError (or an Http*Error); classify them with inviteErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const _json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

/** invites.create: invites one student by name and phone. Never retried (a repeat would be invite_exists). */
export const createInvite = (input: CreateInviteInput): Promise<CreateInviteResult> =>
  apiRequest<CreateInviteResult>('/api/invites', _json(input), true, { allowFallback: false });

/** invites.read_own: the signed-in instructor's own invites, newest first. */
export const listMyInvites = (query: InviteListQuery = {}): Promise<InviteList> =>
  apiRequest<InviteList>(`/api/invites/mine${_query({ status: query.status, limit: query.limit, offset: query.offset })}`);

/** invites.create: cancels the instructor's own active invite and frees the phone. Never retried. */
export const cancelInvite = (id: number): Promise<{ invite_id: number; status: 'cancelled' }> =>
  apiRequest<{ invite_id: number; status: 'cancelled' }>(
    `/api/invites/${encodeURIComponent(String(id))}/cancel`,
    { method: 'POST' },
    true,
    { allowFallback: false },
  );

/** invites.read_all: every invite with its instructor. */
export const listInvites = (query: InviteListQuery = {}): Promise<InviteList> =>
  apiRequest<InviteList>(
    `/api/invites${_query({ status: query.status, instructor_id: query.instructor_id, limit: query.limit, offset: query.offset })}`,
  );

/** Public: checks an invitation code from a sign-up link. Sent once. */
export const verifyInvite = (input: VerifyInviteInput): Promise<VerifyInviteResult> =>
  apiRequest<VerifyInviteResult>('/api/invites/verify', _json(input), false, { allowFallback: false });
