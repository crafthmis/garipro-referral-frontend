import { apiRequest } from './http';
import type { CreateTestInput, Test, TestListQuery, TestListResult, UpdateTestInput } from '@/types/test';

// Reading is for any signed-in user (staff see every status, others only published tests, without correct
// answers); writing is for content_creator and admin. Failures throw ApiError; map them with questionErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const getTests = (query: TestListQuery = {}): Promise<TestListResult> =>
  apiRequest<TestListResult>(`/api/tests${_query({ ...query })}`);

/** A test with its questions. */
export const getTest = (id: number): Promise<Test> => apiRequest<Test>(`/api/tests/${id}`);

/** Creates the test as a draft. */
export const createTest = (input: CreateTestInput): Promise<Test> =>
  apiRequest<Test>('/api/tests', { method: 'POST', body: JSON.stringify(input) });

export const updateTest = (id: number, input: UpdateTestInput): Promise<Test> =>
  apiRequest<Test>(`/api/tests/${id}`, { method: 'PUT', body: JSON.stringify(input) });

export const publishTest = (id: number): Promise<Test> =>
  apiRequest<Test>(`/api/tests/${id}/publish`, { method: 'POST' });

export const unpublishTest = (id: number): Promise<Test> =>
  apiRequest<Test>(`/api/tests/${id}/unpublish`, { method: 'POST' });

/** Adds a published question of the same licence category; returns the test with its questions. */
export const addQuestionToTest = (id: number, questionId: number, sortOrder?: number): Promise<Test> =>
  apiRequest<Test>(`/api/tests/${id}/questions`, {
    method: 'POST',
    body: JSON.stringify({ qst_id: questionId, ...(sortOrder !== undefined ? { sort_order: sortOrder } : {}) }),
  });

export const removeQuestionFromTest = (id: number, questionId: number): Promise<Test> =>
  apiRequest<Test>(`/api/tests/${id}/questions/${questionId}`, { method: 'DELETE' });
