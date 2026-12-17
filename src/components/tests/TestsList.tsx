'use client';

import React from 'react';
import { getTests } from '@/api/testService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import { ActionButton } from '@/components/common/Form/ActionButton';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { PublicationStatus } from '@/types/question';
import type { Test } from '@/types/test';

interface TestsListProps {
  /** student: published tests with a Start button; staff: every status, no button. */
  mode: 'student' | 'staff';
}

const STATUS_VARIANT: Record<PublicationStatus, PillVariant> = {
  draft: 'neutral',
  published: 'success',
  unpublished: 'warning',
};

const TEST_TYPE_LABEL: Record<Test['test_type'], string> = {
  lesson_quiz: 'Lesson quiz',
  practice: 'Practice test',
};

const TestsList = ({ mode }: TestsListProps) => {
  const { data, isLoading, error } = useAsyncData(() => getTests({ page_size: 50 }), []);

  const columns: Array<DataTableColumn<Test>> = [
    { key: 'title', header: 'Test', rowHeader: true, render: (t) => t.title },
    { key: 'type', header: 'Type', lowPriority: true, render: (t) => TEST_TYPE_LABEL[t.test_type] },
    { key: 'category', header: 'Category', render: (t) => t.licence_category },
    { key: 'questions', header: 'Questions', align: 'right', render: (t) => t.question_count },
    { key: 'limit', header: 'Time', align: 'right', lowPriority: true, render: (t) => (t.time_limit_minutes ? `${t.time_limit_minutes} min` : 'No limit') },
    { key: 'pass', header: 'Pass mark', align: 'right', lowPriority: true, render: (t) => `${t.pass_mark}%` },
  ];
  if (mode === 'staff') {
    columns.push({ key: 'status', header: 'Status', render: (t) => <StatusPill text={t.status} variant={STATUS_VARIANT[t.status]} /> });
  } else {
    columns.push({
      key: 'actions',
      header: '',
      stickyEnd: true,
      render: (t) => <ActionButton action="start" href={`/student/tests/${t.tst_id}`} />,
    });
  }

  return (
    <PageShell
      title={mode === 'student' ? 'Practice tests' : 'Tests'}
      subtitle={mode === 'student' ? 'Pick a test and answer its questions.' : 'The tests in the referral system.'}
    >
      <Panel>
        {error && <Notice tone="error">Tests could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          rowKey={(t) => t.tst_id}
          isLoading={isLoading}
          emptyMessage="No tests yet."
          caption="Tests"
        />
      </Panel>
    </PageShell>
  );
};

export default TestsList;
