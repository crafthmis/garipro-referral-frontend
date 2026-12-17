import type { LicenceCategory, PublicationStatus, QuestionData, QuestionMetadata, QuestionType } from './question';

export type TestType = 'lesson_quiz' | 'practice';

/** One question inside a test. For students `data` has no isCorrect and no explanation. */
export interface TestItem {
  qst_id: number;
  sort_order: number;
  question_type: QuestionType;
  name: string;
  description: string;
  status: PublicationStatus;
  metadata: QuestionMetadata;
  data: QuestionData;
}

export interface Test {
  tst_id: number;
  created_by?: number;
  licence_category: LicenceCategory;
  test_type: TestType;
  lesson_id: number | null;
  title: string;
  description: string;
  time_limit_minutes: number | null;
  pass_mark: number;
  status: PublicationStatus;
  question_count: number;
  date_created: string;
  last_updated: string;
  row_version: string;
  /** Present on a single test read, absent on list rows. */
  questions?: TestItem[];
}

export interface TestListResult {
  items: Test[];
  total: number;
  limit: number;
  offset: number;
}

export interface TestListQuery {
  licence_category?: LicenceCategory;
  test_type?: TestType;
  lesson_id?: number;
  status?: PublicationStatus;
  page?: number;
  page_size?: number;
}

export interface CreateTestInput {
  licence_category: LicenceCategory;
  test_type: TestType;
  lesson_id?: number | null;
  title: string;
  description?: string;
  time_limit_minutes?: number | null;
  pass_mark?: number;
}

export interface UpdateTestInput {
  title?: string;
  description?: string;
  time_limit_minutes?: number;
  /** Removes the time limit. */
  clear_time_limit?: boolean;
  pass_mark?: number;
  expected_row_version?: string;
}
