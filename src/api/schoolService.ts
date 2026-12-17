import { apiRequest } from './http';
import type {
  AdminSchoolList,
  AdminSchoolListQuery,
  CreateSchoolInput,
  CreateSchoolResult,
  EditSchoolInput,
  MergeSchoolInput,
  School,
  SchoolBranch,
  SchoolDetail,
  SchoolSearchQuery,
} from '@/types/school';

// Failures throw ApiError (or an Http*Error); classify them with schoolErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

/** Public: finds schools by name or town (merged schools are included, see merged_into). */
export const searchSchools = (query: SchoolSearchQuery = {}): Promise<School[]> =>
  apiRequest<School[]>(`/api/schools/search${_query({ ...query })}`, {}, false);

/** Public: one school (fields flat) with its branches. */
export const getSchool = (id: number): Promise<SchoolDetail> =>
  apiRequest<SchoolDetail>(`/api/schools/${id}`, {}, false);

/** Public: the branches of one school. */
export const getSchoolBranches = (id: number): Promise<SchoolBranch[]> =>
  apiRequest<SchoolBranch[]>(`/api/schools/${id}/branches`, {}, false);

/** Content creator or admin (schools.create). An existing duplicate is returned with existing=true. */
export const createSchool = (input: CreateSchoolInput): Promise<CreateSchoolResult> =>
  apiRequest<CreateSchoolResult>('/api/schools', { method: 'POST', body: JSON.stringify(input) });

/** Schools by status (all when omitted) (schools.verify). */
export const getAdminSchools = (query: AdminSchoolListQuery = {}): Promise<AdminSchoolList> =>
  apiRequest<AdminSchoolList>(`/api/admin/schools${_query({ ...query })}`);

/** The backend sends no data on success. */
export const verifySchool = (id: number): Promise<null> =>
  apiRequest<null>(`/api/admin/schools/${id}/verify`, { method: 'POST' });

/** Folds the school into another one (final; schools.merge). The backend sends no data on success. */
export const mergeSchool = (id: number, input: MergeSchoolInput): Promise<null> =>
  apiRequest<null>(`/api/admin/schools/${id}/merge`, { method: 'POST', body: JSON.stringify(input) });

/** Edits a school with a reason (schools.edit); the instructor who entered it is told. */
export const editSchool = (id: number, input: EditSchoolInput): Promise<School> =>
  apiRequest<School>(`/api/admin/schools/${id}`, { method: 'PUT', body: JSON.stringify(input) });
