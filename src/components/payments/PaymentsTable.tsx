'use client';

import React from 'react';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import type { MpesaPayment, MpesaStatus } from '@/types/payment';

const STATUS_VARIANT: Record<MpesaStatus, PillVariant> = {
  pending: 'warning',
  completed: 'success',
  failed: 'danger',
  cancelled: 'neutral',
};

const COLUMNS: Array<DataTableColumn<MpesaPayment>> = [
  { key: 'date', header: 'Date', rowHeader: true, render: (p) => new Date(p.initiated_at).toLocaleString() },
  { key: 'amount', header: 'Amount', align: 'right', render: (p) => `KES ${p.amount_kes.toLocaleString()}` },
  { key: 'phone', header: 'Phone', lowPriority: true, render: (p) => p.phone_number },
  { key: 'receipt', header: 'Receipt', lowPriority: true, render: (p) => p.mpesa_receipt_number ?? '-' },
  { key: 'status', header: 'Status', render: (p) => <StatusPill text={p.status} variant={STATUS_VARIANT[p.status]} /> },
];

interface PaymentsTableProps {
  payments: MpesaPayment[];
  isLoading: boolean;
}

const PaymentsTable = ({ payments, isLoading }: PaymentsTableProps) => (
  <DataTable
    columns={COLUMNS}
    data={payments}
    rowKey={(p) => p.payment_id}
    isLoading={isLoading}
    emptyMessage="No payments yet."
    caption="Payments"
  />
);

export default PaymentsTable;
