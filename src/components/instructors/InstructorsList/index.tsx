'use client';

import React, { useState } from 'react';
import { listInstructors } from '@/api/instructorService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon from '@/components/common/Ribbon';
import TabBar from '@/components/common/TabBar/TabBar';
import CreateInstructorDialog from '@/components/instructors/CreateInstructorDialog';
import InstructorDetail from '@/components/instructors/InstructorDetail';
import PageShell from '@/components/PageShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';
import { fullName } from '@/utils/format';
import type { Instructor, InstructorStatus } from '@/types/instructor';
import styles from './InstructorsList.module.css';

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

type StatusTab = InstructorStatus | 'all';

const TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
];

/** Instructors by status with search; opening one shows its history and the actions the user may take. */
const InstructorsList = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('instructors.create');
  const [status, setStatus] = useState<StatusTab>('all');
  const [text, setText] = useState('');
  const query = useDebounce(text.trim(), SEARCH_DELAY_MS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const list = useAsyncData(
    () =>
      listInstructors({
        status: status === 'all' ? undefined : status,
        q: query || undefined,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      }),
    [status, query, page],
  );

  if (selectedId !== null) {
    return (
      <InstructorDetail
        instructorId={selectedId}
        onBack={() => {
          setSelectedId(null);
          list.reload();
        }}
      />
    );
  }

  const columns: Array<DataTableColumn<Instructor>> = [
    { key: 'name', header: 'Instructor', rowHeader: true, render: (i) => fullName(i) },
    { key: 'email', header: 'Email', lowPriority: true, render: (i) => i.email },
    { key: 'licence', header: 'Licence', lowPriority: true, render: (i) => i.licence_number },
    { key: 'school', header: 'School', render: (i) => (i.branch_text ? `${i.school_name}, ${i.branch_text}` : i.school_name) },
    {
      key: 'status',
      header: 'Status',
      render: (i) => <Ribbon tone={i.status === 'active' ? 'success' : 'danger'}>{i.status}</Ribbon>,
    },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (i) => (
        <Button size="xsText" variant="secondary" fullWidth={false} onClick={() => setSelectedId(i.usr_id)}>
          Open
        </Button>
      ),
    },
  ];

  return (
    <PageShell
      title="Instructors"
      subtitle="Approved instructors, their school and branch."
      actions={
        canCreate ? (
          <Button fullWidth={false} onClick={() => setIsAdding(true)}>
            Add instructor
          </Button>
        ) : undefined
      }
    >
      <Panel>
        <div className={styles.tools}>
          <TabBar
            ariaLabel="Instructor status"
            value={status}
            options={TABS}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <Input
            label="Search"
            name="instructor_search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
            }}
            placeholder="Name, email, phone, ID or licence number"
            autoComplete="off"
          />
        </div>
        {list.error && <Notice tone="error">Instructors could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={list.data?.items ?? []}
          rowKey={(i) => i.usr_id}
          isLoading={list.isLoading}
          emptyMessage="No instructors in this list."
          caption="Instructors"
          pagination={{ currentPage: page, totalItems: list.data?.total ?? 0, itemsPerPage: PAGE_SIZE, onPageChange: setPage }}
        />
      </Panel>

      <CreateInstructorDialog
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
        onCreated={() => {
          toast.success('Instructor added.');
          list.reload();
        }}
      />
    </PageShell>
  );
};

export default InstructorsList;
