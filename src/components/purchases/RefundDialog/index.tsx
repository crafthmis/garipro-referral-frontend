'use client';

import React, { useState } from 'react';
import { commissionErrorMessage } from '@/api/commissionErrors';
import { refundPurchase } from '@/api/commissionService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Textarea from '@/components/common/Form/Textarea';
import Notice from '@/components/common/Panel/Notice';
import type { RefundResult } from '@/types/commission';
import type { Purchase } from '@/types/purchase';
import styles from './RefundDialog.module.css';

interface RefundDialogProps {
  /** The purchase to refund; null keeps the dialog closed. */
  purchase: Purchase | null;
  onClose: () => void;
  /** Called after a refund went through, so the list can reload. */
  onRefunded: () => void;
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** Asks for the reason and refunds a paid purchase once, then shows what was reversed. */
const RefundDialog = ({ purchase, onClose, onRefunded }: RefundDialogProps) => {
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RefundResult | null>(null);

  if (!purchase) return null;

  const trimmed = reason.trim();
  const valid = trimmed.length >= 1 && trimmed.length <= 200;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || result) return;
    if (!valid) {
      setError('Give a reason of 1 to 200 characters.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      const done = await refundPurchase(purchase.purchase_id, trimmed);
      setResult(done);
      onRefunded();
    } catch (err) {
      console.error('[RefundDialog] Refund failed:', err);
      setError(commissionErrorMessage(err, 'The refund could not be made.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog isOpen onClose={onClose} title={`Refund purchase #${purchase.purchase_id}`} dismissible={!isSaving}>
      <form onSubmit={submit} noValidate>
        {result ? (
          <>
            <Notice tone="success">
              Refunded: {plural(result.reversed, 'commission row', 'commission rows')} reversed, {plural(result.clawbacks, 'clawback', 'clawbacks')} written.
            </Notice>
            <div className={styles.footer}>
              <Button type="button" fullWidth={false} onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className={styles.help}>
              Refunds {purchase.category_label} for {purchase.student_name} and reverses the commissions earned on it.
            </p>
            {error && <Notice tone="error">{error}</Notice>}
            <Textarea label="Reason" name="reason" value={reason} maxLength={200} rows={3} onChange={(e) => setReason(e.target.value)} disabled={isSaving} />
            <div className={styles.footer}>
              <Button type="button" variant="secondary" fullWidth={false} onClick={onClose} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" fullWidth={false} isLoading={isSaving} disabled={!valid}>
                Refund purchase
              </Button>
            </div>
          </>
        )}
      </form>
    </Dialog>
  );
};

export default RefundDialog;
