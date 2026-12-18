// Shapes of the invite endpoints in docs/invite_api.md (snake_case, as the backend sends them).

export type InviteStatus = 'active' | 'used' | 'expired' | 'cancelled';

/** The phone is masked and the code never returned; instructor fields come on the admin list only. */
export interface Invite {
  invite_id: number;
  student_name: string;
  student_phone_masked: string;
  category_code: string;
  category_label: string;
  status: InviteStatus;
  expires_at: string;
  used_at: string | null;
  purchase_id: number | null;
  date_created: string;
  instructor_id?: number;
  instructor_name?: string;
}

/** `count` is the rows returned, not a total. */
export interface InviteList {
  invites: Invite[];
  count: number;
}

export interface InviteListQuery {
  status?: InviteStatus;
  /** Admin list only. */
  instructor_id?: number;
  limit?: number;
  offset?: number;
}

export interface CreateInviteInput {
  student_name: string;
  phone: string;
  category_code: string;
}

/** The link is returned only here, once. */
export interface CreateInviteResult {
  invite_id: number;
  link: string;
  expires_at: string;
}

export interface VerifyInviteInput {
  code: string;
}

export interface VerifyInviteResult {
  student_first_name: string;
  category_code: string;
  category_label: string;
}
