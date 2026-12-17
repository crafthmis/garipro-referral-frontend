'use client';

import React, { useState } from 'react';
import { referralErrorMessage } from '@/api/referralErrors';
import { listMyReferrals, listStaffReferrals, revokeReferral } from '@/api/referralService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon, { type RibbonTone } from '@/components/common/Ribbon';
import TabBar from '@/components/common/TabBar/TabBar';
import PageShell from '@/components/PageShell';
import CreateReferralDialog from '@/components/referrals/CreateReferralDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDateTime } from '@/utils/format';
import type { Referral, ReferralList, ReferralStatus } from '@/types/referral';
import styles from './ReferralsList.module.css';

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

type StatusTab = ReferralStatus | 'all';

const TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'used', label: 'Used' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'locked', label: 'Locked' },
];

const STATUS_TONE: Record<ReferralStatus, RibbonTone> = {
  open: 'info',
  used: 'success',
  expired: 'neutral',
  revoked: 'neutral',
  locked: 'danger',
};

/**
 * Referrals: staff (referrals.read_all) see every referral with status filter and search and can revoke an open one;
 * an instructor sees their own. Anyone with referrals.create can invite a person.
 */
const ReferralsList = () => {
  const toast = useToast();
  const { hasPermission, permissionsReady } = useAuth();
  const isStaffView = hasPermission('referrals.read_all');
  const canCreate = hasPermission('referrals.create');
  const canRevoke = hasPermission('referrals.revoke');
  const [status, setStatus] = useState<StatusTab>('all');
  const [text, setText] = useState('');
  const query = useDebounce(text.trim(), SEARCH_DELAY_MS);
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [revoking, setRevoking] = useState<Referral | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const list = useAsyncData(() => {
    if (!permissionsReady) return Promise.resolve<ReferralList>({ items: [], total: 0, limit: PAGE_SIZE, offset: 0 });
    const params = { status: status === 'all' ? undefined : status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
    return isStaffView ? listStaffReferrals({ ...params, q: query || undefined }) : listMyReferrals(params);
  }, [permissionsReady, isStaffView, status, query, page]);

  const handleRevoke = async () => {
    if (!revoking) return;
    setIsRevoking(true);
    try {
      await revokeReferral(revoking.referral_id);
      toast.success('Referral revoked. Its link no longer works.');
      setRevoking(null);
      list.reload();
    } catch (err) {
      console.error('[ReferralsList] Revoke failed:', err);
      toast.error(referralErrorMessage(err, 'The referral could not be revoked.'));
      setRevoking(null);
      list.reload();
    } finally {
      setIsRevoking(false);
    }
  };

  const columns: Array<DataTableColumn<Referral>> = [
    { key: 'person', header: 'Person', rowHeader: true, render: (r) => r.first_name ?? '-' },
    { key: 'contact', header: 'Sent to', render: (r) => [r.email_masked, r.phone_masked].filter(Boolean).join(', ') || '-' },
    { key: 'id_type', header: 'ID type', lowPriority: true, render: (r) => r.id_type_name },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Ribbon tone={STATUS_TONE[r.status]} size="md">
          {r.status}
        </Ribbon>
      ),
    },
    ...(isStaffView ? [{ key: 'referrer', header: 'Referred by', lowPriority: true, render: (r: Referral) => r.referrer_name }] : []),
    { key: 'expires', header: 'Expires', lowPriority: true, render: (r) => formatDateTime(r.expires_at) },
    { key: 'sent', header: 'Created', lowPriority: true, render: (r) => formatDateTime(r.date_created) },
    ...(canRevoke
      ? [
          {
            key: 'actions',
            header: 'Actions',
            stickyEnd: true,
            render: (r: Referral) =>
              r.status === 'open' ? (
                <Button size="xsText" variant="danger" fullWidth={false} onClick={() => setRevoking(r)}>
                  Revoke
                </Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <PageShell
      title="Referrals"
      subtitle={
        isStaffView
          ? 'Everyone invited to sign up as an instructor, and what became of each invitation.'
          : 'The people you invited to sign up as instructors, and what became of each invitation.'
      }
      actions={
        canCreate ? (
          <Button fullWidth={false} onClick={() => setIsAdding(true)}>
            Invite an instructor
          </Button>
        ) : undefined
      }
    >
      <Panel>
        <div className={styles.tools}>
          <TabBar
            ariaLabel="Referral status"
            value={status}
            options={TABS}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          {isStaffView && (
            <Input
              label="Search"
              name="referral_search"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setPage(1);
              }}
              placeholder="Name, referrer or contact"
              autoComplete="off"
            />
          )}
        </div>
        {list.error && <Notice tone="error">Referrals could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={list.data?.items ?? []}
          rowKey={(r) => r.referral_id}
          isLoading={list.isLoading || !permissionsReady}
          emptyMessage="No referrals in this list."
          caption="Referrals"
          pagination={{ currentPage: page, totalItems: list.data?.total ?? 0, itemsPerPage: PAGE_SIZE, onPageChange: setPage }}
        />
      </Panel>

      <CreateReferralDialog isOpen={isAdding} onClose={() => setIsAdding(false)} onCreated={() => list.reload()} />

      <Dialog
        isOpen={revoking !== null}
        onClose={() => setRevoking(null)}
        dismissible={!isRevoking}
        title="Revoke this referral?"
        footer={
          <>
            <Button variant="ghost" fullWidth={false} onClick={() => setRevoking(null)} disabled={isRevoking}>
              Keep it
            </Button>
            <Button variant="danger" fullWidth={false} onClick={handleRevoke} isLoading={isRevoking}>
              Revoke
            </Button>
          </>
        }
      >
        <p className={styles.confirmText}>
          The link sent to {revoking?.first_name ?? 'this person'} stops working at once. You can invite them again later.
        </p>
      </Dialog>
    </PageShell>
  );
};

export default ReferralsList;
