import { apiRequest } from './http';
import type {
  Application,
  ApplicationDetail,
  ApplicationFormInput,
  ApplicationList,
  ApplicationListQuery,
  ApproveApplicationResult,
  ChangeMyBranchInput,
  ChangeMySchoolInput,
  ChangePlacementInput,
  CreateInstructorResult,
  CreateStaffUserInput,
  CreateStaffUserResult,
  EditApplicationInput,
  FileLink,
  Instructor,
  InstructorDetail,
  InstructorList,
  InstructorListQuery,
  InstructorStatusInput,
  MyInstructor,
  RejectApplicationInput,
  RejectApplicationResult,
  SubmitApplicationResult,
} from '@/types/instructor';

// Failures throw ApiError (or an Http*Error); classify them with instructorErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const _json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

/** The multipart body of the public sign-up and of a staff-created instructor. */
const _applicationForm = (input: ApplicationFormInput, applyToken?: string): FormData => {
  const form = new FormData();
  // The public sign-up proves the referral with the apply token; the ID and the verified contact then come from the referral.
  if (applyToken) form.append('apply_token', applyToken);
  form.append('first_name', input.first_name);
  form.append('last_name', input.last_name);
  form.append('email', input.email);
  form.append('phone', input.phone);
  form.append('id_type', input.id_type);
  form.append('national_id_number', input.national_id_number);
  form.append('licence_number', input.licence_number);
  if (input.branch_text) form.append('branch_text', input.branch_text);
  if (input.school_id !== undefined) {
    form.append('school_id', String(input.school_id));
  } else if (input.new_school) {
    form.append('new_school_name', input.new_school.name);
    form.append('new_school_county', input.new_school.county);
    if (input.new_school.town) form.append('new_school_town', input.new_school.town);
    if (input.new_school.licence_number) form.append('new_school_licence_number', input.new_school.licence_number);
  }
  // One file per document type, in the form field named by the type's code.
  for (const [kind, file] of Object.entries(input.files)) form.append(kind, file);
  return form;
};

// ── Public ────────────────────────────────────────────────────────────────────

/** Public sign-up (multipart, no sign-in); the apply token comes from verifyReferral (403 referral_required without it). */
export const submitApplication = (input: ApplicationFormInput, applyToken: string): Promise<SubmitApplicationResult> =>
  apiRequest<SubmitApplicationResult>('/api/instructor-applications', { method: 'POST', body: _applicationForm(input, applyToken) }, false, {
    allowFallback: false,
  });

// ── Staff: applications ───────────────────────────────────────────────────────

export const listApplications = (query: ApplicationListQuery = {}): Promise<ApplicationList> =>
  apiRequest<ApplicationList>(`/api/staff/applications${_query({ ...query })}`);

export const getApplication = (id: number): Promise<ApplicationDetail> =>
  apiRequest<ApplicationDetail>(`/api/staff/applications/${id}`);

/** Pending applications only (409 application_not_pending otherwise); the applicant is told. */
export const editApplication = (id: number, input: EditApplicationInput): Promise<Application> =>
  apiRequest<Application>(`/api/staff/applications/${id}`, _json('PUT', input));

export const approveApplication = (id: number): Promise<ApproveApplicationResult> =>
  apiRequest<ApproveApplicationResult>(`/api/staff/applications/${id}/approve`, { method: 'POST' });

export const rejectApplication = (id: number, input: RejectApplicationInput): Promise<RejectApplicationResult> =>
  apiRequest<RejectApplicationResult>(`/api/staff/applications/${id}/reject`, _json('POST', input));

/** A signed link that works for 5 minutes (never a storage key). */
export const getApplicationFileLink = (applicationId: number, fileId: number): Promise<FileLink> =>
  apiRequest<FileLink>(`/api/staff/applications/${applicationId}/files/${fileId}/link`);

// ── Staff: instructors ────────────────────────────────────────────────────────

/** Submits and approves at once (multipart). */
export const createInstructor = (input: ApplicationFormInput): Promise<CreateInstructorResult> =>
  apiRequest<CreateInstructorResult>('/api/staff/instructors', { method: 'POST', body: _applicationForm(input) }, true, {
    allowFallback: false,
  });

export const listInstructors = (query: InstructorListQuery = {}): Promise<InstructorList> =>
  apiRequest<InstructorList>(`/api/staff/instructors${_query({ ...query })}`);

export const getInstructor = (id: number): Promise<InstructorDetail> =>
  apiRequest<InstructorDetail>(`/api/staff/instructors/${id}`);

export const suspendInstructor = (id: number, input: InstructorStatusInput): Promise<Instructor> =>
  apiRequest<Instructor>(`/api/staff/instructors/${id}/suspend`, _json('POST', input));

export const reinstateInstructor = (id: number, input: InstructorStatusInput): Promise<Instructor> =>
  apiRequest<Instructor>(`/api/staff/instructors/${id}/reinstate`, _json('POST', input));

export const changeInstructorPlacement = (id: number, input: ChangePlacementInput): Promise<Instructor> =>
  apiRequest<Instructor>(`/api/staff/instructors/${id}/placement`, _json('PUT', input));

/** Admin: creates a content creator. */
export const createStaffUser = (input: CreateStaffUserInput): Promise<CreateStaffUserResult> =>
  apiRequest<CreateStaffUserResult>('/api/staff/users', _json('POST', input));

// ── Instructor self ───────────────────────────────────────────────────────────

export const getMyInstructor = (): Promise<MyInstructor> => apiRequest<MyInstructor>('/api/instructors/me');

/** 404 when the application is not the caller's. */
export const getMyApplicationFileLink = (applicationId: number, fileId: number): Promise<FileLink> =>
  apiRequest<FileLink>(`/api/instructors/me/applications/${applicationId}/files/${fileId}/link`);

/** The branch is cleared unless branch_text is given. */
export const changeMySchool = (input: ChangeMySchoolInput): Promise<Instructor> =>
  apiRequest<Instructor>('/api/instructors/me/school', _json('PUT', input));

export const changeMyBranch = (input: ChangeMyBranchInput): Promise<Instructor> =>
  apiRequest<Instructor>('/api/instructors/me/branch', _json('PUT', input));
