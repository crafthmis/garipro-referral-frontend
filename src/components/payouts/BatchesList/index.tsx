'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { commissionErrorMessage } from '@/api/commissionErrors';
import { getPayoutsPaused, listPayoutBatches, setPayoutsPaused } from '@/api/payoutService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import Switch from '@/components/common/Form/Switch';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import SchedulePanel from '@/components/payouts/SchedulePanel';
import PageShell from '@/components/PageShell';
import { kes } from '@/components/payouts/money';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { PayoutBatch, PayoutBatchStatus } from '@/types/payout';
import styles from './BatchesList.module.css';

const PAGE_SIZE = 25;

const STATUS_VARIANT: Record<PayoutBatchStatus, PillVariant> = {
  open: 'primary',
  paused: 'warning',
  closed: 'neutral',
};

const day = (value: string | null): string => (value ? value.slice(0, 10) : '-');

const COLUMNS: Array<DataTableColumn<PayoutBatch>> = [
  {
    key: 'payoutDay',
    header: 'Payout day',
    rowHeader: true,
    render: (b) => <Link href={`/admin/payouts/${b.batch_id}`}>{day(b.friday_date)}</Link>,
  },
  { key: 'status', header: 'Status', render: (b) => <StatusPill text={b.status} variant={STATUS_VARIANT[b.status]} /> },
  { key: 'payouts', header: 'Payouts', align: 'right', render: (b) => b.payout_count },
  { key: 'held', header: 'Held back', align: 'right', render: (b) => b.held_back_count },
  { key: 'net', header: 'Total net', align: 'right', render: (b) => kes(b.total_net) },
  { key: 'gross', header: 'Gross', align: 'right', lowPriority: true, render: (b) => kes(b.total_gross) },
  { key: 'wht', header: 'WHT', align: 'right', lowPriority: true, render: (b) => kes(b.total_wht) },
  { key: 'due', header: 'WHT due', lowPriority: true, render: (b) => day(b.wht_due_date) },
  { key: 'note', header: 'Note', lowPriority: true, render: (b) => b.note ?? '' },
];

const BatchesList = () => {
  const [offset, setOffset] = useState(0);
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const batches = useAsyncData(() => listPayoutBatches({ limit: PAGE_SIZE, offset }), [offset]);
  const pause = useAsyncData(() => getPayoutsPaused(), []);

  const paused = pause.data?.paused ?? false;
  const hasNext = batches.data !== null && batches.data.count === PAGE_SIZE;

  const closeDialog = () => {
    if (isSaving) return;
    setWanted(null);
    setSaveError('');
  };

  const confirm = async () => {
    if (wanted === null || isSaving) return;
    setIsSaving(true);
    setSaveError('');
    try {
      await setPayoutsPaused(wanted);
      setWanted(null);
      pause.reload();
      batches.reload();
    } catch (error) {
      console.error('[BatchesList] Pause change failed:', error);
      setSaveError(commissionErrorMessage(error, 'The change could not be saved.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageShell title="Payouts" subtitle="The payout batches.">
      <div className={styles.top}>
        <Panel title="Pause">
          {pause.error && <Notice tone="error">The pause state could not be loaded.</Notice>}
          <div className={styles.pause}>
            <Switch
              label="Pause the payout batch"
              checked={paused}
              disabled={pause.isLoading || pause.data === null || isSaving}
              onChange={(next) => setWanted(next)}
            />
            <p className={styles.pauseText}>{paused ? 'Payouts are paused. No payout batch will be built.' : 'Payouts are running. A batch is built on each payout day.'}</p>
          </div>
        </Panel>
        <SchedulePanel onSaved={batches.reload} />
      </div>
      <Panel>
        {batches.error && <Notice tone="error">Batches could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={COLUMNS}
          data={batches.data?.batches ?? []}
          rowKey={(b) => b.batch_id}
          isLoading={batches.isLoading}
          emptyMessage="No payout batches yet."
          caption="Payout batches"
        />
        <div className={styles.paging}>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={offset === 0 || batches.isLoading} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
            Previous
          </Button>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={!hasNext || batches.isLoading} onClick={() => setOffset(offset + PAGE_SIZE)}>
            Next
          </Button>
        </div>
      </Panel>
      <Dialog isOpen={wanted !== null} onClose={closeDialog} title={wanted ? 'Pause payouts' : 'Resume payouts'} dismissible={!isSaving}>
        {saveError && <Notice tone="error">{saveError}</Notice>}
        <p className={styles.help}>
          {wanted
            ? 'Pausing stops the next payout batch from being built. Nobody is paid until you resume.'
            : 'Resuming lets the next payout batch run and pay what is due.'}
        </p>
        <div className={styles.footer}>
          <Button type="button" variant="secondary" fullWidth={false} onClick={closeDialog} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" fullWidth={false} isLoading={isSaving} onClick={confirm}>
            {wanted ? 'Pause payouts' : 'Resume payouts'}
          </Button>
        </div>
      </Dialog>
    </PageShell>
  );
};

export default BatchesList;
