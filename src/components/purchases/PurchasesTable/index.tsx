'use client';

import React, { type ReactNode } from 'react';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import { formatDateTime } from '@/utils/format';
import type { Purchase, PurchaseStatus } from '@/types/purchase';

const STATUS_VARIANT: Record<PurchaseStatus, PillVariant> = {
  pending: 'warning',
  paid: 'success',
  failed: 'danger',
  refunded: 'neutral',
};

const money = (value: number | null): string => (value === null ? '' : `KES ${value.toLocaleString()}`);

const COLUMNS: Array<DataTableColumn<Purchase>> = [
  { key: 'id', header: 'Purchase', rowHeader: true, render: (p) => `#${p.purchase_id}` },
  { key: 'student', header: 'Student', render: (p) => p.student_name },
  { key: 'category', header: 'Category', render: (p) => p.category_label },
  { key: 'amount', header: 'Amount', align: 'right', render: (p) => money(p.amount) },
  { key: 'net', header: 'Net', align: 'right', lowPriority: true, render: (p) => money(p.net_amount) },
  { key: 'vat', header: 'VAT', align: 'right', lowPriority: true, render: (p) => money(p.vat_amount) },
  { key: 'status', header: 'Status', render: (p) => <StatusPill text={p.status} variant={STATUS_VARIANT[p.status]} /> },
  { key: 'receipt', header: 'Receipt', lowPriority: true, render: (p) => p.mpesa_receipt_number ?? '' },
  { key: 'date', header: 'Date', lowPriority: true, render: (p) => formatDateTime(p.paid_at ?? p.date_created) },
];

interface PurchasesTableProps {
  purchases: Purchase[];
  isLoading: boolean;
  /** When given, an Actions column shows what this returns for each row. */
  renderActions?: (purchase: Purchase) => ReactNode;
}

const PurchasesTable = ({ purchases, isLoading, renderActions }: PurchasesTableProps) => (
  <DataTable
    columns={renderActions ? [...COLUMNS, { key: 'actions', header: 'Actions', stickyEnd: true, render: renderActions }] : COLUMNS}
    data={purchases}
    rowKey={(p) => p.purchase_id}
    isLoading={isLoading}
    emptyMessage="No purchases found."
    caption="Purchases"
  />
);

export default PurchasesTable;
