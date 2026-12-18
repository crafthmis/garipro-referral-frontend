'use client';

import React, { useState } from 'react';
import { getCommissions } from '@/api/commissionService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Button from '@/components/common/Form/Button';
import Select from '@/components/common/Form/Select';
import StatusPill from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import { COMMISSION_STATUS_LABEL, COMMISSION_STATUS_VARIANT, KIND_LABEL } from '@/components/earnings/commissionLabels';
import { formatKes } from '@/components/earnings/money';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime } from '@/utils/format';
import type { Commission, CommissionStatus } from '@/types/commission';
import styles from './CommissionsAdmin.module.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'held', label: 'Held' },
  { value: 'payable', label: 'Payable' },
  { value: 'batched', label: 'Batched' },
  { value: 'paid', label: 'Paid' },
  { value: 'reversed', label: 'Reversed' },
];

const PAGE_SIZE = 25;

const COLUMNS: Array<DataTableColumn<Commission>> = [
  { key: 'id', header: 'Commission', rowHeader: true, render: (c) => `#${c.commission_id}` },
  { key: 'earner', header: 'Earner', render: (c) => (c.usr_id === undefined ? '-' : `#${c.usr_id}`) },
  { key: 'kind', header: 'Kind', render: (c) => KIND_LABEL[c.kind] ?? c.kind },
  { key: 'status', header: 'Status', render: (c) => <StatusPill text={COMMISSION_STATUS_LABEL[c.status] ?? c.status} variant={COMMISSION_STATUS_VARIANT[c.status]} /> },
  { key: 'gross', header: 'Gross', align: 'right', render: (c) => formatKes(c.gross_amount) },
  { key: 'wht', header: 'WHT', align: 'right', lowPriority: true, render: (c) => formatKes(c.wht_amount) },
  { key: 'net', header: 'Net', align: 'right', render: (c) => formatKes(c.net_amount) },
  { key: 'purchase', header: 'Purchase', lowPriority: true, render: (c) => `#${c.purchase_id}` },
  { key: 'date', header: 'Date', lowPriority: true, render: (c) => formatDateTime(c.date_created) },
];

/** Every commission row, for staff. */
const CommissionsAdmin = () => {
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);

  const { data, isLoading, error } = useAsyncData(
    () => getCommissions({ status: status === '' ? undefined : (status as CommissionStatus), limit: PAGE_SIZE, offset }),
    [status, offset],
  );

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatus(e.target.value);
    setOffset(0);
  };

  const hasNext = data !== null && data.count === PAGE_SIZE;

  return (
    <PageShell title="Commissions" subtitle="Every commission earned on a paid purchase.">
      <Panel>
        <div className={styles.filters}>
          <Select label="Status" name="status" value={status} options={STATUS_OPTIONS} onChange={handleStatusChange} />
        </div>
        {error && <Notice tone="error">Commissions could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={COLUMNS}
          data={data?.commissions ?? []}
          rowKey={(c) => c.commission_id}
          isLoading={isLoading}
          emptyMessage="No commissions found."
          caption="Commissions"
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

export default CommissionsAdmin;
