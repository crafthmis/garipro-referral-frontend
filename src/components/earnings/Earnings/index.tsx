'use client';

import React from 'react';
import { getMyCommissions } from '@/api/commissionService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import StatusPill from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import { StatCardGrid } from '@/components/common/StatCard';
import PayoutDetailsPanel from '@/components/earnings/PayoutDetailsPanel';
import { COMMISSION_STATUS_LABEL, COMMISSION_STATUS_VARIANT, KIND_LABEL } from '@/components/earnings/commissionLabels';
import { formatKes } from '@/components/earnings/money';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime } from '@/utils/format';
import type { Commission } from '@/types/commission';
import styles from './Earnings.module.css';

const COLUMNS: Array<DataTableColumn<Commission>> = [
  { key: 'kind', header: 'Kind', rowHeader: true, render: (c) => KIND_LABEL[c.kind] ?? c.kind },
  { key: 'status', header: 'Status', render: (c) => <StatusPill text={COMMISSION_STATUS_LABEL[c.status] ?? c.status} variant={COMMISSION_STATUS_VARIANT[c.status]} /> },
  { key: 'gross', header: 'Gross', align: 'right', render: (c) => formatKes(c.gross_amount) },
  { key: 'wht', header: 'WHT', align: 'right', lowPriority: true, render: (c) => formatKes(c.wht_amount) },
  { key: 'net', header: 'Net', align: 'right', render: (c) => formatKes(c.net_amount) },
  { key: 'hold', header: 'Hold until', lowPriority: true, render: (c) => formatDateTime(c.hold_until) },
  { key: 'paid', header: 'Paid at', lowPriority: true, render: (c) => formatDateTime(c.paid_at) },
];

/** An earner's payout details, totals and commission rows. */
const Earnings = () => {
  const { data, isLoading, error } = useAsyncData(() => getMyCommissions(), []);
  const totals = data?.totals;
  const value = (n: number | undefined) => (totals && n !== undefined ? formatKes(n) : '-');

  return (
    <PageShell title="Earnings" subtitle="Your commissions and where your payouts are sent.">
      <div className={styles.stack}>
        <PayoutDetailsPanel />
        {error && <Notice tone="error">Your earnings could not be loaded. Try again in a moment.</Notice>}
        <StatCardGrid
          items={[
            { key: 'held', label: 'Held', value: value(totals?.held), variant: 'orange' },
            { key: 'payable', label: 'Payable', value: value(totals?.payable), variant: 'gold' },
            { key: 'batched', label: 'Batched', value: value(totals?.batched), variant: 'neutral' },
            { key: 'paid', label: 'Paid', value: value(totals?.paid), variant: 'green' },
            { key: 'balance', label: 'Balance', value: value(totals?.balance), variant: 'neutral' },
          ]}
        />
        <Panel title="Commissions">
          <DataTable
            columns={COLUMNS}
            data={data?.commissions ?? []}
            rowKey={(c) => c.commission_id}
            isLoading={isLoading}
            emptyMessage="No commissions yet."
            caption="Your commissions"
          />
        </Panel>
      </div>
    </PageShell>
  );
};

export default Earnings;
