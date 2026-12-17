import type { TestType } from './test';

export type LicenceCategory = 'A' | 'A_TAXI' | 'B1' | 'B2' | 'C';
export const LICENCE_CATEGORIES: readonly LicenceCategory[] = ['A', 'A_TAXI', 'B1', 'B2', 'C'];

export type PublicationStatus = 'draft' | 'published' | 'unpublished';
export type QuestionType = 'general' | 'sign';
export type QuestionAuthorRole = 'content_creator' | 'instructor' | 'admin';

/** One answer option inside a question's `data`. */
export interface QuestionOption {
  text?: string;
  imagePath?: string;
  isCorrect?: boolean;
}

/** The choice content of a question. Students never receive `isCorrect` or `explanation`. */
export interface QuestionData {
  questionText: string;
  options: QuestionOption[];
  imagePath?: string;
  explanation?: string;
}

export interface QuestionMetadata {
  topics?: string[];
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard' | 'Easy' | 'Medium' | 'Hard';
}

export interface Question {
  qst_id: number;
  author_id: number;
  author_role: QuestionAuthorRole;
  licence_category: LicenceCategory;
  question_type: QuestionType;
  name: string;
  description: string;
  data: QuestionData;
  metadata: QuestionMetadata;
  status: PublicationStatus;
  published_at?: string;
  is_archived: boolean;
  archived_at?: string;
  updated_by?: number;
  date_created: string;
  last_updated: string;
  /** Send back as expected_row_version on a save; a stale one answers 409 stale_write. */
  row_version: string;
}

export interface QuestionListItem {
  qst_id: number;
  author_id: number;
  author_role: QuestionAuthorRole;
  licence_category: LicenceCategory;
  question_type: QuestionType;
  name: string;
  description: string;
  data: QuestionData;
  metadata: QuestionMetadata;
  status: PublicationStatus;
  is_archived: boolean;
  archived_at?: string;
  tests_count: number;
  answers_count: number;
  date_created: string;
  last_updated: string;
  row_version: string;
}

export interface QuestionListResult {
  items: QuestionListItem[];
  total: number;
  limit: number;
  offset: number;
  facets: { status: Record<string, number> };
}

export interface QuestionListQuery {
  owner?: 'me';
  licence_category?: LicenceCategory;
  question_type?: QuestionType;
  status?: PublicationStatus;
  archived?: 'active' | 'archived' | 'all';
  search?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CreateQuestionInput {
  licence_category: LicenceCategory;
  question_type?: QuestionType;
  name: string;
  description?: string;
  data: QuestionData;
  metadata?: QuestionMetadata;
}

/** Only the keys present are changed. */
export interface UpdateQuestionInput {
  licence_category?: LicenceCategory;
  question_type?: QuestionType;
  name?: string;
  description?: string;
  data?: QuestionData;
  metadata?: QuestionMetadata;
  expected_row_version?: string;
}

export interface QuestionUsageTest {
  tst_id: number;
  title: string;
  test_type: TestType;
  status: PublicationStatus;
  answers: number;
}

export interface QuestionUsage {
  qst_id: number;
  tests_count: number;
  answers_count: number;
  tests: QuestionUsageTest[];
}

