'use client';

import React, { useState } from 'react';
import { commissionErrorMessage } from '@/api/commissionErrors';
import { getPayoutBatch, getPayoutWhtSchedule, markPayoutFailed, markPayoutPaid } from '@/api/payoutService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import Textarea from '@/components/common/Form/Textarea';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { kes } from '@/components/payouts/money';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { Payout, PayoutStatus, WhtScheduleLine } from '@/types/payout';
import { formatDateTime, fullName } from '@/utils/format';
import { whtCsvFileName, whtScheduleCsv } from '@/utils/whtCsv';
import styles from './BatchDetail.module.css';

const STATUS_VARIANT: Record<PayoutStatus, PillVariant> = {
  pending: 'warning',
  sending: 'primary',
  paid: 'success',
  failed: 'danger',
};

const day = (value: string | null): string => (value ? value.slice(0, 10) : '-');

const WHT_COLUMNS: Array<DataTableColumn<WhtScheduleLine>> = [
  { key: 'pin', header: 'KRA PIN', rowHeader: true, render: (l) => l.kra_pin },
  { key: 'gross', header: 'Gross', align: 'right', render: (l) => kes(l.gross_amount) },
  { key: 'wht', header: 'WHT', align: 'right', render: (l) => kes(l.wht_amount) },
  { key: 'net', header: 'Net', align: 'right', render: (l) => kes(l.net_amount) },
];

type Action = { kind: 'paid' | 'failed'; payout: Payout };

interface BatchDetailProps {
  batchId: number;
}

const BatchDetail = ({ batchId }: BatchDetailProps) => {
  const batch = useAsyncData(() => getPayoutBatch(batchId), [batchId]);
  const schedule = useAsyncData(() => getPayoutWhtSchedule(batchId), [batchId]);
  const [action, setAction] = useState<Action | null>(null);
  const [value, setValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const open = (kind: Action['kind'], payout: Payout) => {
    setAction({ kind, payout });
    setValue('');
    setError('');
  };

  const close = () => {
    if (isSaving) return;
    setAction(null);
    setError('');
  };

  const isPaid = action?.kind === 'paid';
  const trimmed = value.trim();
  const limits = isPaid ? { min: 3, max: 50 } : { min: 1, max: 200 };
  const valid = trimmed.length >= limits.min && trimmed.length <= limits.max;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!action || isSaving) return;
    if (!valid) {
      setError(isPaid ? 'The M-Pesa reference must be 3 to 50 characters.' : 'The reason must be 1 to 200 characters.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      if (isPaid) await markPayoutPaid(action.payout.payout_id, trimmed);
      else await markPayoutFailed(action.payout.payout_id, trimmed);
      setAction(null);
      batch.reload();
      schedule.reload();
    } catch (err) {
      console.error('[BatchDetail] Payout update failed:', err);
      setError(commissionErrorMessage(err, 'The payout could not be updated.'));
    } finally {
      setIsSaving(false);
    }
  };

  const downloadCsv = () => {
    if (!schedule.data) return;
    const blob = new Blob([whtScheduleCsv(schedule.data.schedule)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = whtCsvFileName(schedule.data.wht_due_date ?? '');
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const columns: Array<DataTableColumn<Payout>> = [
    { key: 'name', header: 'Earner', rowHeader: true, render: (p) => fullName(p) },
    { key: 'phone', header: 'Number', render: (p) => p.mpesa_phone },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => kes(p.amount) },
    { key: 'wht', header: 'WHT', align: 'right', lowPriority: true, render: (p) => kes(p.wht_amount) },
    { key: 'status', header: 'Status', render: (p) => <StatusPill text={p.status} variant={STATUS_VARIANT[p.status]} /> },
    { key: 'ref', header: 'M-Pesa reference', lowPriority: true, render: (p) => p.mpesa_reference ?? '' },
    { key: 'reason', header: 'Failure reason', lowPriority: true, render: (p) => p.failure_reason ?? '' },
    { key: 'paidAt', header: 'Paid at', lowPriority: true, render: (p) => (p.paid_at ? formatDateTime(p.paid_at) : '') },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (p) =>
        p.status === 'pending' ? (
          <div className={styles.rowActions}>
            <Button variant="secondary" size="xsText" fullWidth={false} aria-label={`Mark payout to ${fullName(p)} paid`} onClick={() => open('paid', p)}>
              Mark paid
            </Button>
            <Button variant="danger" size="xsText" fullWidth={false} aria-label={`Mark payout to ${fullName(p)} failed`} onClick={() => open('failed', p)}>
              Mark failed
            </Button>
          </div>
        ) : null,
    },
  ];

  const info = batch.data?.batch;

  return (
    <PageShell title={info ? `Batch ${day(info.friday_date)}` : 'Payout batch'} subtitle="Payouts of one Friday batch." trail={[{ label: 'Payouts', href: '/admin/payouts' }]}>
      <Panel title="Summary">
        {batch.error && <Notice tone="error">The batch could not be loaded. Try again in a moment.</Notice>}
        {info && (
          <dl className={styles.summary}>
            <div><dt>Status</dt><dd><StatusPill text={info.status} variant={info.status === 'open' ? 'primary' : info.status === 'paused' ? 'warning' : 'neutral'} /></dd></div>
            <div><dt>Payouts</dt><dd>{info.payout_count}</dd></div>
            <div><dt>Held back</dt><dd>{info.held_back_count}</dd></div>
            <div><dt>Total net</dt><dd>{kes(info.total_net)}</dd></div>
            <div><dt>Gross</dt><dd>{kes(info.total_gross)}</dd></div>
            <div><dt>WHT</dt><dd>{kes(info.total_wht)}</dd></div>
            <div><dt>WHT due</dt><dd>{day(info.wht_due_date)}</dd></div>
            {info.note && <div><dt>Note</dt><dd>{info.note}</dd></div>}
          </dl>
        )}
        <DataTable
          columns={columns}
          data={batch.data?.payouts ?? []}
          rowKey={(p) => p.payout_id}
          isLoading={batch.isLoading}
          emptyMessage="This batch has no payouts."
          caption="Payouts in this batch"
        />
      </Panel>
      <Panel title="Withholding tax schedule" className={styles.section}>
        {schedule.error && <Notice tone="error">The schedule could not be loaded. Try again in a moment.</Notice>}
        <div className={styles.toolbar}>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={!schedule.data || schedule.data.schedule.length === 0} onClick={downloadCsv}>
            Download CSV
          </Button>
        </div>
        <DataTable
          columns={WHT_COLUMNS}
          data={schedule.data?.schedule ?? []}
          rowKey={(l) => l.usr_id}
          isLoading={schedule.isLoading}
          emptyMessage="No withholding in this batch."
          caption="Withholding tax schedule"
        />
      </Panel>
      <Dialog isOpen={action !== null} onClose={close} title={isPaid ? 'Mark payout paid' : 'Mark payout failed'} dismissible={!isSaving}>
        {action && (
          <form onSubmit={submit} noValidate>
            <p className={styles.help}>
              {isPaid
                ? `Payout of ${kes(action.payout.amount)} to ${fullName(action.payout)}. Enter the M-Pesa reference you paid it with.`
                : `Payout of ${kes(action.payout.amount)} to ${fullName(action.payout)}. Its commissions go back to payable.`}
            </p>
            {error && <Notice tone="error">{error}</Notice>}
            {isPaid ? (
              <Input label="M-Pesa reference" name="reference" value={value} maxLength={50} onChange={(e) => setValue(e.target.value)} disabled={isSaving} />
            ) : (
              <Textarea label="Reason" name="reason" value={value} maxLength={200} rows={3} onChange={(e) => setValue(e.target.value)} disabled={isSaving} />
            )}
            <div className={styles.footer}>
              <Button type="button" variant="secondary" fullWidth={false} onClick={close} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" variant={isPaid ? 'primary' : 'danger'} fullWidth={false} isLoading={isSaving} disabled={!valid}>
                {isPaid ? 'Mark paid' : 'Mark failed'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </PageShell>
  );
};

export default BatchDetail;
