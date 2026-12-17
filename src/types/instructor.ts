import type { OffsetPage } from './common';
import type { NewSchoolInput } from './school';

// Shapes of docs/instructor_api.md in garipro-referral-backend (snake_case, as the backend sends them).

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type InstructorStatus = 'active' | 'suspended';
/** A document type code of the application_documents list (id_front, id_back, licence, photo ...). */
export type ApplicationFileKind = string;
export type StatusAction = 'suspend' | 'reinstate';

export interface ApplicationFile {
  file_id: number;
  kind: ApplicationFileKind;
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

/** The school an applicant proposed when theirs was not in the registry. */
export interface ProposedSchool {
  name: string;
  town: string | null;
  /** The county code and its name. */
  county: string;
  county_name?: string | null;
  licence_number: string | null;
}

export interface Application {
  application_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  /** The code of the ID type and its name. */
  id_type: string;
  id_type_name: string;
  /** The number of that ID type. */
  national_id_number: string;
  licence_number: string;
  school_id: number | null;
  school_name: string | null;
  new_school: ProposedSchool | null;
  branch_text: string | null;
  status: ApplicationStatus;
  decision_reason: string | null;
  decided_by: number | null;
  decided_by_name: string | null;
  decided_at: string | null;
  linked_usr_id: number | null;
  files: ApplicationFile[];
  date_created: string;
  last_updated: string;
}

export interface ApplicationEdit {
  edited_by: number;
  edited_by_name: string;
  reason: string;
  /** The names of the fields that changed. */
  fields: string[];
  date_created: string;
}

/** Another application with the same national ID. */
export interface RelatedApplication {
  application_id: number;
  status: ApplicationStatus;
  date_created: string;
}

export interface ApplicationDetail extends Application {
  edits: ApplicationEdit[];
  related: RelatedApplication[];
}

export interface Instructor {
  usr_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  id_type: string;
  national_id_number: string;
  licence_number: string;
  school_id: number;
  school_name: string;
  /** The county name of the school, when the backend sends it. */
  county_name?: string | null;
  branch_text: string | null;
  status: InstructorStatus;
  date_created: string;
  last_updated: string;
}

export interface StatusEvent {
  action: StatusAction;
  reason: string;
  source: string;
  acted_by: number;
  acted_by_name: string;
  date_created: string;
}

export interface PlacementChange {
  old_school_id: number | null;
  old_school_name: string | null;
  new_school_id: number;
  new_school_name: string;
  old_branch_text: string | null;
  new_branch_text: string | null;
  changed_by: number;
  changed_by_name: string;
  /** Null when the instructor changed it themselves. */
  reason: string | null;
  date_created: string;
}

export interface InstructorDetail extends Instructor {
  applications: Application[];
  status_events: StatusEvent[];
  placement_changes: PlacementChange[];
}

/** GET /api/instructors/me. */
export interface MyInstructor extends Instructor {
  applications: Application[];
  placement_changes: PlacementChange[];
}

export type ApplicationList = OffsetPage<Application>;
export type InstructorList = OffsetPage<Instructor>;

// ── Request inputs ────────────────────────────────────────────────────────────

/** The chosen files by document type code. */
export type ApplicationFiles = Record<ApplicationFileKind, File>;

/** The text fields and files of the public sign-up and of a staff-created instructor. */
export interface ApplicationFormInput {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  /** The ID type code and number (staff create; the public sign-up takes both from the referral). */
  id_type: string;
  national_id_number: string;
  licence_number: string;
  branch_text?: string;
  /** Either school_id or new_school, never both. */
  school_id?: number;
  new_school?: NewSchoolInput;
  files: ApplicationFiles;
}

/** POST /api/instructor-applications. */
export interface SubmitApplicationResult {
  application_id: number;
  status: 'pending';
  linked: boolean;
}

export interface ApplicationListQuery {
  status?: ApplicationStatus;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface EditApplicationInput {
  reason: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  national_id_number?: string;
  licence_number?: string;
  school_id?: number;
  new_school?: NewSchoolInput;
  branch_text?: string;
}

export interface ApproveApplicationResult {
  application_id: number;
  status: 'approved';
  usr_id: number;
  linked: boolean;
}

export interface RejectApplicationInput {
  reason: string;
}

export interface RejectApplicationResult {
  application_id: number;
  status: 'rejected';
}

export interface FileLink {
  url: string;
  expires_in_seconds: number;
}

export interface CreateInstructorResult {
  application_id: number;
  usr_id: number;
  status: 'approved';
}

export interface InstructorListQuery {
  status?: InstructorStatus;
  q?: string;
  limit?: number;
  offset?: number;
}

/** Suspend and reinstate share one body. */
export interface InstructorStatusInput {
  reason: string;
  source: string;
}

export interface ChangePlacementInput {
  reason: string;
  school_id?: number;
  new_school?: NewSchoolInput;
  branch_text?: string;
}

export interface CreateStaffUserInput {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

export interface CreateStaffUserResult {
  usr_id: number;
  role: 'content_creator';
}

/** PUT /api/instructors/me/school. */
export interface ChangeMySchoolInput {
  school_id?: number;
  new_school?: NewSchoolInput;
  branch_text?: string;
}

/** PUT /api/instructors/me/branch: null clears the branch. */
export interface ChangeMyBranchInput {
  branch_text: string | null;
}
