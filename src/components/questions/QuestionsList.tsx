'use client';

import React from 'react';
import { getQuestions } from '@/api/questionService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import { ActionButton } from '@/components/common/Form/ActionButton';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { PublicationStatus, QuestionListItem } from '@/types/question';

const STATUS_VARIANT: Record<PublicationStatus, PillVariant> = {
  draft: 'neutral',
  published: 'success',
  unpublished: 'warning',
};

const COLUMNS: Array<DataTableColumn<QuestionListItem>> = [
  { key: 'name', header: 'Question', rowHeader: true, render: (q) => q.name },
  { key: 'category', header: 'Category', render: (q) => q.licence_category },
  { key: 'type', header: 'Type', lowPriority: true, render: (q) => (q.question_type === 'sign' ? 'Road sign' : 'General') },
  { key: 'tests', header: 'In tests', align: 'right', lowPriority: true, render: (q) => q.tests_count },
  { key: 'status', header: 'Status', render: (q) => <StatusPill text={q.is_archived ? 'archived' : q.status} variant={q.is_archived ? 'neutral' : STATUS_VARIANT[q.status]} /> },
];

const QuestionsList = () => {
  const { data, isLoading, error } = useAsyncData(() => getQuestions({ owner: 'me', page_size: 50 }), []);

  return (
    <PageShell
      title="Questions"
      subtitle="The questions you have written."
      actions={<ActionButton action="add" href="/content-creator/questions/new">New question</ActionButton>}
    >
      <Panel>
        {error && <Notice tone="error">Questions could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={COLUMNS}
          data={data?.items ?? []}
          rowKey={(q) => q.qst_id}
          isLoading={isLoading}
          emptyMessage="You have not written a question yet."
          caption="Questions"
        />
      </Panel>
    </PageShell>
  );
};

export default QuestionsList;
