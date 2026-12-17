import { apiRequest } from './http';
import type {
  AttemptClock,
  AttemptListResult,
  AttemptResult,
  FinishAttemptResult,
  StartAttemptResult,
  SubmitAnswerInput,
  SubmitAnswerResult,
} from '@/types/attempt';

// Any signed-in user, on their own attempts. Failures throw ApiError; map them with questionErrors.ts
// (attempt_finished and time_expired are 409).

/** Starts, or resumes, the caller's attempt at a published test. retake starts a new run after a finished one. */
export const startAttempt = (testId: number, retake = false): Promise<StartAttemptResult> =>
  apiRequest<StartAttemptResult>(`/api/tests/${testId}/attempts`, {
    method: 'POST',
    body: JSON.stringify({ retake }),
  });

/** Clock and progress: remaining seconds, answered question ids. */
export const getAttempt = (attemptId: number): Promise<AttemptClock> =>
  apiRequest<AttemptClock>(`/api/attempts/${attemptId}`);

/** Grades and stores one answer; answers 409 duplicate_answer when the question is already answered. */
export const submitAnswer = (attemptId: number, input: SubmitAnswerInput): Promise<SubmitAnswerResult> =>
  apiRequest<SubmitAnswerResult>(`/api/attempts/${attemptId}/answers`, {
    method: 'POST',
    body: JSON.stringify(input),
  });

/** Closes and grades the attempt. */
export const finishAttempt = (attemptId: number): Promise<FinishAttemptResult> =>
  apiRequest<FinishAttemptResult>(`/api/attempts/${attemptId}/submit`, { method: 'POST' });

/** Summary and, once finished, the review with the right answers. */
export const getAttemptResult = (attemptId: number): Promise<AttemptResult> =>
  apiRequest<AttemptResult>(`/api/attempts/${attemptId}/result`);

export const getMyAttempts = (testId?: number, page?: number, pageSize?: number): Promise<AttemptListResult> => {
  const search = new URLSearchParams();
  if (testId !== undefined) search.set('tst_id', String(testId));
  if (page !== undefined) search.set('page', String(page));
  if (pageSize !== undefined) search.set('page_size', String(pageSize));
  const text = search.toString();
  return apiRequest<AttemptListResult>(`/api/attempts/my${text ? `?${text}` : ''}`);
};
