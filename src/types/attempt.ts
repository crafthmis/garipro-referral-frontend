import type { LicenceCategory, QuestionData, QuestionType } from './question';
import type { TestType } from './test';

export type AttemptStatus = 'in_progress' | 'completed';

export interface StartAttemptResult {
  tta_id: number;
  status: AttemptStatus;
  attempt_no: number;
}

export interface SubmitAnswerInput {
  qst_id: number;
  /** 0-based positions of the chosen options. */
  selected_option_indices: number[];
  time_spent_seconds?: number;
}

export interface SubmitAnswerResult {
  sta_id: number;
  is_correct: boolean;
  raw_score: number;
}

/** Clock and progress of an attempt, in whole seconds computed by the database. */
export interface AttemptClock {
  tta_id: number;
  tst_id: number;
  attempt_no: number;
  status: AttemptStatus;
  finished: boolean;
  time_limit_seconds: number | null;
  elapsed_seconds: number;
  remaining_seconds: number | null;
  expired: boolean;
  hard_expired: boolean;
  answered_qst_ids: number[];
  total_questions: number;
  total_score: number | null;
  passed: boolean | null;
  timed_out: boolean;
}

export interface FinishAttemptResult {
  tta_id: number;
  total_score: number;
  total_questions: number;
  questions_answered: number;
  passed: boolean;
  timed_out: boolean;
}

export interface AttemptReviewItem {
  qst_id: number;
  name: string;
  question_type: QuestionType;
  data: QuestionData;
  answered: boolean;
  selected_option_indices: number[];
  is_correct: boolean;
  raw_score: number;
}

export interface AttemptResult {
  tta_id: number;
  tst_id: number;
  test_title: string;
  test_type: TestType;
  licence_category: LicenceCategory;
  attempt_no: number;
  status: AttemptStatus;
  pass_mark: number;
  total_score: number | null;
  total_questions: number | null;
  questions_answered: number | null;
  passed: boolean | null;
  timed_out: boolean;
  started_at: string;
  completed_at: string | null;
  /** Filled once the attempt is finished. */
  review: AttemptReviewItem[];
}

export interface AttemptSummary {
  tta_id: number;
  tst_id: number;
  test_title: string;
  test_type: TestType;
  licence_category: LicenceCategory;
  attempt_no: number;
  status: AttemptStatus;
  total_score: number | null;
  total_questions: number | null;
  questions_answered: number | null;
  passed: boolean | null;
  timed_out: boolean;
  started_at: string;
  completed_at: string | null;
}

export interface AttemptListResult {
  items: AttemptSummary[];
  total: number;
  limit: number;
  offset: number;
}
