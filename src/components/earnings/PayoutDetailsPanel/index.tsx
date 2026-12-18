'use client';

import React, { useRef, useState } from 'react';
import { commissionErrorMessage, commissionFieldErrors } from '@/api/commissionErrors';
import { getMyPayoutDetails, saveMyPayoutDetails } from '@/api/payoutService';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import StatusPill, { type PillVariant } from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime } from '@/utils/format';
import styles from './PayoutDetailsPanel.module.css';

type FieldName = 'mpesa_phone' | 'kra_pin';
type FieldErrors = Partial<Record<FieldName, string>>;

const PHONE_PATTERN = /^(?:\+?254|0)?[17][0-9]{8}$/;
const KRA_PATTERN = /^A[0-9]{9}[A-Z]$/;

const validate = (phone: string, pin: string): FieldErrors => {
  const problems: FieldErrors = {};
  if (!phone.trim()) problems.mpesa_phone = 'Enter your M-Pesa number.';
  else if (!PHONE_PATTERN.test(phone.replace(/[\s-]/g, ''))) problems.mpesa_phone = 'Enter a Kenyan mobile number such as 0712 345 678.';
  if (!pin.trim()) problems.kra_pin = 'Enter your KRA PIN.';
  else if (!KRA_PATTERN.test(pin.trim().toUpperCase())) problems.kra_pin = 'A KRA PIN is the letter A, nine digits and a letter, such as A123456789Z.';
  return problems;
};

const isFuture = (value: string | null): boolean => {
  if (!value) return false;
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && time > Date.now();
};

/** The earner's M-Pesa number and KRA PIN, with their verification state. */
const PayoutDetailsPanel = () => {
  const { data, isLoading, error, reload } = useAsyncData(() => getMyPayoutDetails(), []);
  // null until the earner types: the form then shows what is saved.
  const [phoneDraft, setPhone] = useState<string | null>(null);
  const [pinDraft, setPin] = useState<string | null>(null);
  const phone = phoneDraft ?? data?.mpesa_phone ?? '';
  const pin = pinDraft ?? data?.kra_pin ?? '';
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    setSuccess('');
    const problems = validate(phone, pin);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }
    setFormError('');
    savingRef.current = true;
    setIsSaving(true);
    try {
      const result = await saveMyPayoutDetails({ mpesa_phone: phone.replace(/[\s-]/g, ''), kra_pin: pin.trim().toUpperCase() });
      setSuccess(
        result.number_changed
          ? 'Payout details saved. Because the number changed, payouts are held for a few days until it is verified again.'
          : 'Payout details saved.',
      );
      setPhone(null);
      setPin(null);
      reload();
    } catch (err) {
      console.error('[PayoutDetailsPanel] Save failed:', err);
      const byField: FieldErrors = {};
      for (const f of commissionFieldErrors(err)) {
        if (f.field === 'mpesa_phone' || f.field === 'kra_pin') byField[f.field] = f.message;
      }
      setErrors(byField);
      setFormError(commissionErrorMessage(err, 'Your payout details could not be saved.'));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  let pillText = 'Not set';
  let pillVariant: PillVariant = 'neutral';
  if (data) {
    pillText = data.verified ? 'Verified' : 'Waiting for verification';
    pillVariant = data.verified ? 'success' : 'warning';
  }

  return (
    <Panel title="Payout details">
      {error && <Notice tone="error">Your payout details could not be loaded. Try again in a moment.</Notice>}
      <div className={styles.header}>
        <StatusPill text={pillText} variant={pillVariant} />
      </div>
      {data && isFuture(data.payout_hold_until) && (
        <p className={styles.hold}>Payouts are on hold until {formatDateTime(data.payout_hold_until)}.</p>
      )}
      <p className={styles.help}>Changing your M-Pesa number holds your payouts for a few days, and the new number has to be verified again.</p>
      {success && <Notice tone="success">{success}</Notice>}
      {formError && <Notice tone="error">{formError}</Notice>}
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <Input label="M-Pesa number" name="mpesa_phone" type="tel" placeholder="0712 345 678" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.mpesa_phone} autoComplete="tel" disabled={isLoading || isSaving} />
        <Input label="KRA PIN" name="kra_pin" placeholder="A123456789Z" value={pin} onChange={(e) => setPin(e.target.value)} error={errors.kra_pin} autoComplete="off" disabled={isLoading || isSaving} />
        <Button type="submit" fullWidth={false} isLoading={isSaving} disabled={isLoading}>
          Save payout details
        </Button>
      </form>
    </Panel>
  );
};

export default PayoutDetailsPanel;
