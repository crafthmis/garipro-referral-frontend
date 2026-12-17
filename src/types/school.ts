export type SchoolStatus = 'unverified' | 'verified' | 'merged';

export interface School {
  school_id: number;
  name: string;
  town: string;
  /** The county code ("001".."047"). */
  county: string;
  /** The name of that county. */
  county_name: string;
  licence_number?: string | null;
  status: SchoolStatus;
  /** The school this one was merged into (status merged), else null. */
  merged_into?: number | null;
  /** Set by the search and list reads only. */
  branch_count?: number;
  created_by: number;
  date_created: string;
  last_updated: string;
}

/** A branch row of GET /api/schools/:id (read only: the branch registry is gone, a branch is free text on an instructor). */
export interface SchoolBranch {
  branch_id: number;
  school_id: number;
  name: string;
  town: string;
  county: string;
  county_name?: string;
  status: string;
}

export interface SchoolSearchQuery {
  q?: string;
  /** A county code. */
  county?: string;
  limit?: number;
}

/** GET /api/schools/:id: the school fields flat plus its branches. */
export type SchoolDetail = School & { branches: SchoolBranch[] };

export interface CreateSchoolInput {
  name: string;
  town: string;
  county: string;
  licence_number?: string;
}

/** `existing` is true when a school with the same normalised name in the county was returned instead of a new one. */
export interface CreateSchoolResult {
  school: School;
  existing: boolean;
}

export interface AdminSchoolListQuery {
  status?: SchoolStatus;
  limit?: number;
  offset?: number;
}

export interface AdminSchoolList {
  items: School[];
  total: number;
  limit: number;
  offset: number;
}

export interface MergeSchoolInput {
  into_school_id: number;
}

/** PUT /api/admin/schools/:id: a reason is required, every other key is optional. */
export interface EditSchoolInput {
  reason: string;
  name?: string;
  town?: string;
  county?: string;
  licence_number?: string;
}

/** A school that is not in the registry yet, entered by an applicant or an instructor. */
export interface NewSchoolInput {
  name: string;
  /** The county code. */
  county: string;
  town?: string;
  licence_number?: string;
}

/** What a SchoolPicker holds: an existing school, or a new one to propose (never both). */
export interface SchoolSelection {
  schoolId: number | null;
  newSchool: NewSchoolInput | null;
}
