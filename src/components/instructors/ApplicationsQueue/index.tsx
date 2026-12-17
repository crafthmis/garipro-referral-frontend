'use client';

import React, { useState } from 'react';
import { listApplications } from '@/api/instructorService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import TabBar from '@/components/common/TabBar/TabBar';
import ApplicationDetail from '@/components/instructors/ApplicationDetail';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';
import { applicationSchoolLabel, formatDateTime, fullName } from '@/utils/format';
import type { Application, ApplicationStatus } from '@/types/instructor';
import styles from './ApplicationsQueue.module.css';

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

const TABS: Array<{ value: ApplicationStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

/** The review queue: applications by status with search, opening one shows its detail and the actions the user may take. */
const ApplicationsQueue = () => {
  const [status, setStatus] = useState<ApplicationStatus>('pending');
  const [text, setText] = useState('');
  const query = useDebounce(text.trim(), SEARCH_DELAY_MS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const list = useAsyncData(
    () => listApplications({ status, q: query || undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    [status, query, page],
  );

  if (selectedId !== null) {
    return (
      <ApplicationDetail
        applicationId={selectedId}
        onBack={() => {
          setSelectedId(null);
          list.reload();
        }}
      />
    );
  }

  const columns: Array<DataTableColumn<Application>> = [
    { key: 'name', header: 'Applicant', rowHeader: true, render: (a) => fullName(a) },
    { key: 'email', header: 'Email', lowPriority: true, render: (a) => a.email },
    { key: 'licence', header: 'Licence', lowPriority: true, render: (a) => a.licence_number },
    { key: 'school', header: 'School', render: (a) => applicationSchoolLabel(a) },
    { key: 'date', header: 'Sent', lowPriority: true, render: (a) => formatDateTime(a.date_created) },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (a) => (
        <Button size="xsText" variant="secondary" fullWidth={false} onClick={() => setSelectedId(a.application_id)}>
          Open
        </Button>
      ),
    },
  ];

  return (
    <PageShell title="Applications" subtitle="Review instructor applications, check their documents and decide.">
      <Panel>
        <div className={styles.tools}>
          <TabBar
            ariaLabel="Application status"
            value={status}
            options={TABS}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <Input
            label="Search"
            name="application_search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
            }}
            placeholder="Name, email, phone, ID or licence number"
            autoComplete="off"
          />
        </div>
        {list.error && <Notice tone="error">Applications could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={list.data?.items ?? []}
          rowKey={(a) => a.application_id}
          isLoading={list.isLoading}
          emptyMessage="No applications in this list."
          caption="Instructor applications"
          pagination={{ currentPage: page, totalItems: list.data?.total ?? 0, itemsPerPage: PAGE_SIZE, onPageChange: setPage }}
        />
      </Panel>
    </PageShell>
  );
};

export default ApplicationsQueue;
