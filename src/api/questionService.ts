import { apiRequest } from './http';
import type {
  CreateQuestionInput,
  Question,
  QuestionListQuery,
  QuestionListResult,
  QuestionUsage,
  UpdateQuestionInput,
} from '@/types/question';

// Staff only (content_creator, admin). Failures throw ApiError; map them with questionErrors.ts.

const _query = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const getQuestions = (query: QuestionListQuery = {}): Promise<QuestionListResult> =>
  apiRequest<QuestionListResult>(`/api/questions${_query({ ...query })}`);

export const getQuestion = (id: number): Promise<Question> => apiRequest<Question>(`/api/questions/${id}`);

/** Creates the question as a draft. */
export const createQuestion = (input: CreateQuestionInput): Promise<Question> =>
  apiRequest<Question>('/api/questions', { method: 'POST', body: JSON.stringify(input) });

/** Pass expected_row_version to get 409 stale_write instead of overwriting someone else's save. */
export const updateQuestion = (id: number, input: UpdateQuestionInput): Promise<Question> =>
  apiRequest<Question>(`/api/questions/${id}`, { method: 'PUT', body: JSON.stringify(input) });

/** Deletes an unused question; a used one answers 409 question_in_use (archive it instead). */
export const deleteQuestion = (id: number): Promise<null> =>
  apiRequest<null>(`/api/questions/${id}`, { method: 'DELETE' });

export const getQuestionUsage = (id: number): Promise<QuestionUsage> =>
  apiRequest<QuestionUsage>(`/api/questions/${id}/usage`);

export const archiveQuestion = (id: number): Promise<Question> =>
  apiRequest<Question>(`/api/questions/${id}/archive`, { method: 'POST' });

export const restoreQuestion = (id: number): Promise<Question> =>
  apiRequest<Question>(`/api/questions/${id}/restore`, { method: 'POST' });

export const publishQuestion = (id: number): Promise<Question> =>
  apiRequest<Question>(`/api/questions/${id}/publish`, { method: 'POST' });

export const unpublishQuestion = (id: number): Promise<Question> =>
  apiRequest<Question>(`/api/questions/${id}/unpublish`, { method: 'POST' });
