'use client';

import React, { useState } from 'react';
import { getStuckPayments, resolveMpesaPayment } from '@/api/paymentService';
import { paymentErrorMessage } from '@/api/paymentErrors';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { ResolveAction, StuckPayment } from '@/types/payment';
import styles from './StuckPayments.module.css';

interface PendingAction {
  payment: StuckPayment;
  action: ResolveAction;
}

const RECEIPT_PATTERN = /^[A-Za-z0-9]{6,20}$/;

const StuckPayments = () => {
  const toast = useToast();
  const { data, isLoading, error, reload } = useAsyncData(() => getStuckPayments(), []);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [receipt, setReceipt] = useState('');
  const [receiptError, setReceiptError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const closeDialog = () => {
    setPending(null);
    setReceipt('');
    setReceiptError('');
  };

  const handleConfirm = async () => {
    if (!pending) return;
    if (pending.action === 'resolve' && !RECEIPT_PATTERN.test(receipt.trim())) {
      setReceiptError('Use 6 to 20 letters or digits.');
      return;
    }
    setIsSaving(true);
    try {
      await resolveMpesaPayment(pending.payment.payment_id, {
        action: pending.action,
        ...(pending.action === 'resolve' ? { receipt: receipt.trim() } : {}),
      });
      toast.success(pending.action === 'resolve' ? 'Payment marked as paid.' : 'Payment dismissed.');
      closeDialog();
      reload();
    } catch (err) {
      console.error('[StuckPayments] Settling failed:', err);
      toast.error(paymentErrorMessage(err, 'The payment could not be settled.'));
    } finally {
      setIsSaving(false);
    }
  };

  const columns: Array<DataTableColumn<StuckPayment>> = [
    { key: 'id', header: 'Payment', rowHeader: true, render: (p) => `#${p.payment_id}` },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => `KES ${p.amount_kes.toLocaleString()}` },
    { key: 'phone', header: 'Phone', lowPriority: true, render: (p) => p.phone_number },
    { key: 'kind', header: 'Problem', render: (p) => (p.kind === 'payment_pending' ? 'Still waiting for M-Pesa' : 'Paid, not delivered') },
    { key: 'stuck', header: 'Stuck for', align: 'right', render: (p) => `${p.minutes_stuck} min` },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (p) => (
        <div className={styles.actions}>
          <Button size="xsText" fullWidth={false} onClick={() => setPending({ payment: p, action: 'resolve' })}>
            Resolve
          </Button>
          <Button size="xsText" variant="secondary" fullWidth={false} onClick={() => setPending({ payment: p, action: 'dismiss' })}>
            Dismiss
          </Button>
        </div>
      ),
    },
  ];

  const isResolve = pending?.action === 'resolve';

  return (
    <PageShell title="Stuck payments" subtitle="Payments that need a person to settle them.">
      <Panel>
        {error && <Notice tone="error">Stuck payments could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={columns}
          data={data?.items ?? []}
          rowKey={(p) => p.payment_id}
          isLoading={isLoading}
          emptyMessage="Nothing is stuck."
          caption="Stuck payments"
        />
      </Panel>
      <Dialog
        isOpen={pending !== null}
        onClose={closeDialog}
        dismissible={!isSaving}
        title={isResolve ? 'Resolve payment' : 'Dismiss payment'}
        footer={
          <>
            <Button variant="ghost" fullWidth={false} onClick={closeDialog} disabled={isSaving}>
              Cancel
            </Button>
            <Button fullWidth={false} onClick={handleConfirm} isLoading={isSaving}>
              {isResolve ? 'Mark as paid' : 'Dismiss'}
            </Button>
          </>
        }
      >
        <div className={styles.dialogBody}>
          {isResolve ? (
            <>
              <p className={styles.dialogText}>Enter the M-Pesa receipt you checked for payment #{pending?.payment.payment_id}.</p>
              <Input
                label="M-Pesa receipt"
                name="receipt"
                value={receipt}
                onChange={(e) => setReceipt(e.target.value)}
                error={receiptError}
              />
            </>
          ) : (
            <p className={styles.dialogText}>
              Dismiss payment #{pending?.payment.payment_id}? Nothing will be charged and no purchase will be completed.
            </p>
          )}
        </div>
      </Dialog>
    </PageShell>
  );
};

export default StuckPayments;
