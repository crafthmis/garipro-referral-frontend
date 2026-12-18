'use client';

import React, { useMemo, useState } from 'react';
import { commissionErrorMessage } from '@/api/commissionErrors';
import { listPayoutDetails, verifyPayoutDetails } from '@/api/payoutService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Button from '@/components/common/Form/Button';
import StatusPill from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime, fullName } from '@/utils/format';
import type { PayoutDetailRow } from '@/types/payout';
import styles from './PayoutDetailsAdmin.module.css';

const PAGE_SIZE = 25;

/** Earners' payout details, with a Verify action for the ones not yet verified. */
const PayoutDetailsAdmin = () => {
  const [offset, setOffset] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [verifiedIds, setVerifiedIds] = useState<number[]>([]);
  const [verifyError, setVerifyError] = useState('');

  const { data, isLoading, error, reload } = useAsyncData(() => listPayoutDetails({ limit: PAGE_SIZE, offset }), [offset]);

  const handleVerify = async (row: PayoutDetailRow) => {
    if (busyId !== null) return;
    setBusyId(row.usr_id);
    setVerifyError('');
    try {
      await verifyPayoutDetails(row.usr_id);
      setVerifiedIds((prev) => [...prev, row.usr_id]);
      reload();
    } catch (err) {
      console.error('[PayoutDetailsAdmin] Verify failed:', err);
      setVerifyError(`${fullName(row) || `Earner #${row.usr_id}`}: ${commissionErrorMessage(err, 'The details could not be verified.')}`);
    } finally {
      setBusyId(null);
    }
  };

  const columns = useMemo<Array<DataTableColumn<PayoutDetailRow>>>(
    () => [
      { key: 'name', header: 'Name', rowHeader: true, render: (r) => fullName(r) || `#${r.usr_id}` },
      { key: 'phone', header: 'M-Pesa number', render: (r) => r.mpesa_phone },
      { key: 'pin', header: 'KRA PIN', render: (r) => r.kra_pin },
      { key: 'status', header: 'Status', render: (r) => <StatusPill text={r.verified ? 'Verified' : 'Waiting for verification'} variant={r.verified ? 'success' : 'warning'} /> },
      { key: 'hold', header: 'Hold until', lowPriority: true, render: (r) => formatDateTime(r.payout_hold_until) },
      {
        key: 'action',
        header: 'Action',
        stickyEnd: true,
        render: (r) => {
          if (r.verified) return verifiedIds.includes(r.usr_id) ? <span className={styles.rowResult}>Verified just now</span> : '';
          return (
            <Button
              variant="secondary"
              size="xsText"
              fullWidth={false}
              isLoading={busyId === r.usr_id}
              disabled={busyId !== null}
              aria-label={`Verify payout details of ${fullName(r) || `earner ${r.usr_id}`}`}
              onClick={() => handleVerify(r)}
            >
              Verify
            </Button>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busyId, verifiedIds],
  );

  const hasNext = data !== null && data.count === PAGE_SIZE;

  return (
    <PageShell title="Payout details" subtitle="Check an earner's M-Pesa number and KRA PIN, then verify it so payouts can be sent.">
      <Panel>
        {error && <Notice tone="error">Payout details could not be loaded. Try again in a moment.</Notice>}
        {verifyError && <Notice tone="error">{verifyError}</Notice>}
        <DataTable
          columns={columns}
          data={data?.payout_details ?? []}
          rowKey={(r) => r.usr_id}
          isLoading={isLoading}
          emptyMessage="No payout details saved yet."
          caption="Payout details"
        />
        <div className={styles.paging}>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={offset === 0 || isLoading} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
            Previous
          </Button>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={!hasNext || isLoading} onClick={() => setOffset(offset + PAGE_SIZE)}>
            Next
          </Button>
        </div>
      </Panel>
    </PageShell>
  );
};

export default PayoutDetailsAdmin;
