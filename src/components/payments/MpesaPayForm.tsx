'use client';

import React, { useState } from 'react';
import { initiateMpesaPayment } from '@/api/paymentService';
import { paymentErrorMessage, paymentFailureKind, paymentInProgressPayment } from '@/api/paymentErrors';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Notice from '@/components/common/Panel/Notice';
import styles from './MpesaPayForm.module.css';

interface MpesaPayFormProps {
  /** Called after a payment went through (or an open one was found), so the history can reload. */
  onFinished: () => void;
}

type Outcome = { tone: 'success' | 'warning' | 'error'; text: string } | null;

const PHONE_PATTERN = /^(?:\+?254|0)?[17][0-9]{8}$/;

/** Starts an M-Pesa STK push and waits for the customer to answer it on their phone. */
const MpesaPayForm = ({ onFinished }: MpesaPayFormProps) => {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [isWaiting, setIsWaiting] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalisedPhone = phone.replace(/[\s-]/g, '');
    const shillings = Number(amount);
    if (!PHONE_PATTERN.test(normalisedPhone)) {
      setFieldError('Enter a Kenyan mobile number such as 0712 345 678.');
      return;
    }
    if (!Number.isInteger(shillings) || shillings < 1) {
      setFieldError('Enter the amount in whole shillings, at least 1.');
      return;
    }
    setFieldError('');
    setOutcome(null);
    setIsWaiting(true);
    try {
      const result = await initiateMpesaPayment({ phone_number: normalisedPhone, amount_kes: shillings });
      setOutcome(
        result.status === 'processing'
          ? { tone: 'warning', text: 'Payment received. Your purchase is being completed and will show shortly.' }
          : { tone: 'success', text: `Payment of KES ${result.amount_kes} received. Thank you.` },
      );
      setAmount('');
      onFinished();
    } catch (error) {
      console.error('[MpesaPayForm] Payment failed:', error);
      const open = paymentInProgressPayment(error);
      const kind = paymentFailureKind(error);
      if (open) {
        setOutcome({ tone: 'warning', text: 'An earlier payment is still waiting for M-Pesa. Finish it on your phone and do not send another.' });
        onFinished();
      } else {
        setOutcome({
          tone: kind === 'unconfirmed' || kind === 'in_progress' ? 'warning' : 'error',
          text: paymentErrorMessage(error, 'The payment could not be started.'),
        });
      }
    } finally {
      setIsWaiting(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.help}>
        Enter the M-Pesa number and the amount. A prompt appears on that phone: enter your M-Pesa PIN to pay.
      </p>
      {outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}
      {isWaiting && <Notice tone="warning">Check your phone and enter your M-Pesa PIN. This can take up to a minute and a half.</Notice>}
      <Input
        label="M-Pesa phone number"
        name="phone"
        type="tel"
        placeholder="0712 345 678"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        autoComplete="tel"
        disabled={isWaiting}
      />
      <Input
        label="Amount (KES)"
        name="amount"
        type="number"
        min={1}
        step={1}
        placeholder="500"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={fieldError}
        disabled={isWaiting}
      />
      <Button type="submit" isLoading={isWaiting} className={styles.submitSpacing}>
        Pay with M-Pesa
      </Button>
    </form>
  );
};

export default MpesaPayForm;
