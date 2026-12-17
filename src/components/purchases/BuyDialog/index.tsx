'use client';

import React, { useState } from 'react';
import { paymentInProgressPayment } from '@/api/paymentErrors';
import { purchaseErrorMessage, purchaseFailureKind, purchaseFieldErrors } from '@/api/purchaseErrors';
import { startPurchase } from '@/api/purchaseService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Notice from '@/components/common/Panel/Notice';
import styles from './BuyDialog.module.css';

interface BuyDialogProps {
  /** The category being bought; null keeps the dialog closed. */
  category: { code: string; label: string } | null;
  onClose: () => void;
  /** Called whenever the purchase list may have changed. */
  onFinished: () => void;
}

type Outcome = { tone: 'success' | 'warning' | 'error'; text: string; canRetry: boolean; done: boolean };

const PHONE_PATTERN = /^(?:\+?254|0)?[17][0-9]{8}$/;

/** Asks for the M-Pesa number only, starts the purchase and waits for the answer on the phone. */
const BuyDialog = ({ category, onClose, onFinished }: BuyDialogProps) => {
  const [phone, setPhone] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [isWaiting, setIsWaiting] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);


  if (!category) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalisedPhone = phone.replace(/[\s-]/g, '');
    if (!PHONE_PATTERN.test(normalisedPhone)) {
      setFieldError('Enter a Kenyan mobile number such as 0712 345 678.');
      return;
    }
    setFieldError('');
    setOutcome(null);
    setIsWaiting(true);
    try {
      const result = await startPurchase({ category_code: category.code, phone: normalisedPhone });
      setOutcome({
        tone: result.payment.status === 'completed' ? 'success' : 'warning',
        text:
          result.payment.status === 'completed'
            ? `Payment received, you now have ${category.label}.`
            : 'Payment received. Your purchase is being completed and will show shortly.',
        canRetry: false,
        done: true,
      });
      onFinished();
    } catch (error) {
      console.error('[BuyDialog] Purchase failed:', error);
      const kind = purchaseFailureKind(error);
      const phoneError = purchaseFieldErrors(error).find((f) => f.field === 'phone');
      if (phoneError) {
        setFieldError(phoneError.message);
        return;
      }
      const text = purchaseErrorMessage(error, 'The purchase could not be started.');
      if (paymentInProgressPayment(error) || kind === 'in_progress') {
        setOutcome({ tone: 'warning', text: 'An earlier prompt is still waiting for M-Pesa. Finish it on your phone and do not send another.', canRetry: false, done: true });
        onFinished();
      } else if (kind === 'unconfirmed') {
        setOutcome({
          tone: 'warning',
          text: 'We cannot tell whether you were charged. Check My purchases below before trying again.',
          canRetry: false,
          done: true,
        });
        onFinished();
      } else if (kind === 'already_purchased') {
        setOutcome({ tone: 'warning', text: text, canRetry: false, done: true });
        onFinished();
      } else if (kind === 'cancelled' || kind === 'failed') {
        setOutcome({ tone: 'error', text: 'Nothing was charged. You can try again.', canRetry: true, done: false });
      } else {
        setOutcome({ tone: 'error', text, canRetry: true, done: false });
      }
    } finally {
      setIsWaiting(false);
    }
  };

  return (
    <Dialog isOpen onClose={onClose} title={`Buy ${category.label}`} dismissible={!isWaiting}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}
        {isWaiting && <Notice tone="warning">Check your phone and enter your M-Pesa PIN. This can take up to a minute and a half.</Notice>}
        {!outcome?.done && (
          <>
            <p className={styles.help}>Enter the M-Pesa number to pay with. A prompt appears on that phone.</p>
            <Input
              label="M-Pesa phone number"
              name="phone"
              type="tel"
              placeholder="0712 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              error={fieldError}
              disabled={isWaiting}
            />
            <Button type="submit" isLoading={isWaiting} className={styles.submitSpacing}>
              {outcome?.canRetry ? 'Try again' : 'Pay with M-Pesa'}
            </Button>
          </>
        )}
        {outcome?.done && (
          <Button type="button" onClick={onClose} className={styles.submitSpacing}>
            Close
          </Button>
        )}
      </form>
    </Dialog>
  );
};

export default BuyDialog;
