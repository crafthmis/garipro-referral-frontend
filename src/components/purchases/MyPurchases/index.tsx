import React from 'react';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import type { Purchase, PurchaseStatus } from '@/types/purchase';
import { formatDateTime } from '@/utils/format';

const STATUS_VARIANT: Record<PurchaseStatus, PillVariant> = {
  pending: 'warning',
  paid: 'success',
  failed: 'danger',
  refunded: 'neutral',
};

const COLUMNS: Array<DataTableColumn<Purchase>> = [
  { key: 'category', header: 'Category', rowHeader: true, render: (p) => p.category_label },
  { key: 'amount', header: 'Amount', align: 'right', render: (p) => `KES ${p.amount.toLocaleString()}` },
  { key: 'status', header: 'Status', render: (p) => <StatusPill text={p.status} variant={STATUS_VARIANT[p.status]} /> },
  { key: 'receipt', header: 'Receipt', lowPriority: true, render: (p) => p.mpesa_receipt_number ?? '' },
  { key: 'date', header: 'Date', lowPriority: true, render: (p) => formatDateTime(p.paid_at ?? p.date_created) },
];

interface MyPurchasesProps {
  purchases: Purchase[];
  isLoading: boolean;
}

/** The student's purchases, newest as the backend sends them. */
const MyPurchases = ({ purchases, isLoading }: MyPurchasesProps) => (
  <DataTable
    columns={COLUMNS}
    data={purchases}
    rowKey={(p) => p.purchase_id}
    isLoading={isLoading}
    emptyMessage="You have not bought a category yet."
    caption="My purchases"
  />
);

export default MyPurchases;
