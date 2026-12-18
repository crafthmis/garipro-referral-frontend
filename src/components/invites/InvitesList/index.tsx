'use client';

import React, { useState } from 'react';
import { inviteErrorMessage } from '@/api/inviteErrors';
import { cancelInvite, listInvites, listMyInvites } from '@/api/inviteService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon, { type RibbonTone } from '@/components/common/Ribbon';
import TabBar from '@/components/common/TabBar/TabBar';
import CreateInviteDialog from '@/components/invites/CreateInviteDialog';
import PageShell from '@/components/PageShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime } from '@/utils/format';
import type { Invite, InviteList, InviteStatus } from '@/types/invite';
import styles from './InvitesList.module.css';

const PAGE_SIZE = 25;

type StatusTab = InviteStatus | 'all';

const TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'used', label: 'Used' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_TONE: Record<InviteStatus, RibbonTone> = {
  active: 'info',
  used: 'success',
  expired: 'neutral',
  cancelled: 'neutral',
};

/**
 * Invites: an admin (invites.read_all) sees every instructor's invites; an instructor sees their own, can invite a student
 * (invites.create) and cancel an active invite. The list `count` is the rows returned, so Next is offered only after a full page.
 */
const InvitesList = () => {
  const toast = useToast();
  const { hasPermission, permissionsReady } = useAuth();
  const isAdminView = hasPermission('invites.read_all');
  const canCreate = !isAdminView && hasPermission('invites.create');
  const [status, setStatus] = useState<StatusTab>('all');
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [cancelling, setCancelling] = useState<Invite | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const list = useAsyncData(() => {
    if (!permissionsReady) return Promise.resolve<InviteList>({ invites: [], count: 0 });
    const params = { status: status === 'all' ? undefined : status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
    return isAdminView ? listInvites(params) : listMyInvites(params);
  }, [permissionsReady, isAdminView, status, page]);

  const rows = list.data?.invites ?? [];
  // No total comes back: a full page means there may be a next one.
  const totalItems = rows.length >= PAGE_SIZE ? page * PAGE_SIZE + 1 : (page - 1) * PAGE_SIZE + rows.length;

  const handleCancel = async () => {
    if (!cancelling) return;
    setIsCancelling(true);
    try {
      await cancelInvite(cancelling.invite_id);
      toast.success('Invite cancelled. The phone number is free to be invited again.');
    } catch (err) {
      console.error('[InvitesList] Cancel failed:', err);
      toast.error(inviteErrorMessage(err, 'The invite could not be cancelled.'));
    } finally {
      setCancelling(null);
      setIsCancelling(false);
      list.reload();
    }
  };

  const columns: Array<DataTableColumn<Invite>> = [
    { key: 'student', header: 'Student', rowHeader: true, render: (r) => r.student_name },
    { key: 'phone', header: 'Phone', render: (r) => r.student_phone_masked },
    { key: 'category', header: 'Category', render: (r) => r.category_label },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Ribbon tone={STATUS_TONE[r.status]} size="md">
          {r.status}
        </Ribbon>
      ),
    },
    ...(isAdminView ? [{ key: 'instructor', header: 'Instructor', lowPriority: true, render: (r: Invite) => r.instructor_name ?? '-' }] : []),
    { key: 'expires', header: 'Expires', lowPriority: true, render: (r) => formatDateTime(r.expires_at) },
    { key: 'created', header: 'Created', lowPriority: true, render: (r) => formatDateTime(r.date_created) },
    ...(!isAdminView && hasPermission('invites.create')
      ? [
          {
            key: 'actions',
            header: 'Actions',
            stickyEnd: true,
            render: (r: Invite) =>
              r.status === 'active' ? (
                <Button size="xsText" variant="danger" fullWidth={false} onClick={() => setCancelling(r)}>
                  Cancel
                </Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <PageShell
      title="Invites"
      subtitle={
        isAdminView
          ? 'Every student invited by an instructor, and what became of each invitation.'
          : 'The students you invited to buy a category, and what became of each invitation.'
      }
      actions={
        canCreate ? (
          <Button fullWidth={false} onClick={() => setIsAdding(true)}>
            Invite a student
          </Button>
        ) : undefined
      }
    >
      <Panel>
        <div className={styles.tools}>
          <TabBar
            ariaLabel="Invite status"
            value={status}
            options={TABS}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
        </div>
        {list.error && <Notice tone="error">Invites could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={rows}
          rowKey={(r) => r.invite_id}
          isLoading={list.isLoading || !permissionsReady}
          emptyMessage="No invites in this list."
          caption="Invites"
          pagination={{ currentPage: page, totalItems, itemsPerPage: PAGE_SIZE, onPageChange: setPage }}
        />
      </Panel>

      {canCreate && <CreateInviteDialog isOpen={isAdding} onClose={() => setIsAdding(false)} onCreated={() => list.reload()} />}

      <Dialog
        isOpen={cancelling !== null}
        onClose={() => setCancelling(null)}
        dismissible={!isCancelling}
        title="Cancel this invite?"
        footer={
          <>
            <Button variant="ghost" fullWidth={false} onClick={() => setCancelling(null)} disabled={isCancelling}>
              Keep it
            </Button>
            <Button variant="danger" fullWidth={false} onClick={handleCancel} isLoading={isCancelling}>
              Cancel invite
            </Button>
          </>
        }
      >
        <p className={styles.confirmText}>
          The link sent to {cancelling?.student_name ?? 'this student'} stops working and the phone number is freed, so you can invite them again.
        </p>
      </Dialog>
    </PageShell>
  );
};

export default InvitesList;
