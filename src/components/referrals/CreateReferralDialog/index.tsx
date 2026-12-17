'use client';

import React, { useState } from 'react';
import { referralErrorCode, referralErrorMessage, referralFieldErrors } from '@/api/referralErrors';
import { createReferral } from '@/api/referralService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Select from '@/components/common/Form/Select';
import Notice from '@/components/common/Panel/Notice';
import { useLovs } from '@/hooks/useLovs';
import { effectiveIdType, emailProblem, idNumberProblem, normaliseIdNumber } from '@/utils/applicationForm';
import { formatDateTime } from '@/utils/format';
import type { CreateReferralResult } from '@/types/referral';
import styles from './CreateReferralDialog.module.css';

interface CreateReferralDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after a referral was created, so the list can reload. */
  onCreated: (result: CreateReferralResult) => void;
}

interface FormState {
  id_type: string;
  id_number: string;
  email: string;
  phone: string;
  first_name: string;
}

const EMPTY: FormState = { id_type: '', id_number: '', email: '', phone: '', first_name: '' };

/** How the one-time link was sent, in words. */
const notifiedText = (result: CreateReferralResult): string => {
  const sent = [result.notified.email ? 'email' : '', result.notified.sms ? 'SMS' : ''].filter(Boolean);
  if (sent.length === 0) return 'The link could not be sent by email or SMS. Create the referral again to resend it.';
  return `The link was sent by ${sent.join(' and ')}.`;
};

/** Invites a person to sign up as an instructor (referrals.create): the one-time link goes to them, never to the referrer. */
const CreateReferralDialog: React.FC<CreateReferralDialogProps> = ({ isOpen, onClose, onCreated }) => {
  const lovs = useLovs();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<CreateReferralResult | null>(null);

  const close = () => {
    setForm(EMPTY);
    setErrors({});
    setFormError('');
    setResult(null);
    onClose();
  };

  const setText = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const idTypes = lovs.lists?.idTypes ?? [];
  const idTypeCode = effectiveIdType(form.id_type, idTypes);

  const handleSave = async () => {
    const next: Record<string, string> = {};
    const idError = idNumberProblem(
      idTypes.find((t) => t.code === idTypeCode),
      form.id_number,
    );
    if (idError) next.id_number = idError;
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (!email && !phone) next.email = 'Enter an email address or a phone number, or both.';
    else if (email && emailProblem(email)) next.email = emailProblem(email);
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }

    setIsSaving(true);
    try {
      const created = await createReferral({
        id_type: idTypeCode,
        id_number: normaliseIdNumber(form.id_number),
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
        ...(form.first_name.trim() ? { first_name: form.first_name.trim() } : {}),
      });
      setResult(created);
      onCreated(created);
    } catch (err) {
      console.error('[CreateReferralDialog] Create failed:', err);
      const byField: Record<string, string> = {};
      for (const f of referralFieldErrors(err)) byField[f.field === 'id_number' || f.field === 'national_id_number' ? 'id_number' : f.field] = f.message;
      if (referralErrorCode(err) === 'already_instructor') byField.id_number = 'This person is already an instructor.';
      setErrors(byField);
      setFormError(referralErrorMessage(err, 'The invitation could not be created.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      dismissible={!isSaving}
      maxWidth="560px"
      title="Invite an instructor"
      footer={
        result ? (
          <Button fullWidth={false} onClick={close}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" fullWidth={false} onClick={close} disabled={isSaving}>
              Cancel
            </Button>
            <Button fullWidth={false} onClick={handleSave} isLoading={isSaving} disabled={!lovs.lists}>
              Send invitation
            </Button>
          </>
        )
      }
    >
      <div className={styles.body}>
        {result ? (
          <>
            <Notice tone="success">
              Invitation created. {notifiedText(result)} It is valid until {formatDateTime(result.expires_at)}.
            </Notice>
            {result.replaced && <Notice tone="warning">An earlier open invitation for this ID was withdrawn and replaced by this one.</Notice>}
          </>
        ) : (
          <>
            <p className={styles.hint}>
              The person gets a one-time sign-up link by email and SMS. They must confirm the email or phone number and the ID below. Inviting the same
              ID again replaces the earlier link, which is also how a link is sent again.
            </p>
            {formError && <Notice tone="error">{formError}</Notice>}
            {lovs.error && <Notice tone="error">The ID types could not be loaded. Close this window and try again.</Notice>}
            {lovs.isLoading && !lovs.lists && <p className={styles.hint}>Loading...</p>}
            {lovs.lists && (
              <>
                <Select
                  label="ID type"
                  name="referral_id_type"
                  value={idTypeCode}
                  onChange={(e) => setForm((prev) => ({ ...prev, id_type: e.target.value }))}
                  options={idTypes.map((t) => ({ value: t.code, label: t.name }))}
                  disabled={isSaving}
                />
                <Input label="ID number" name="referral_id_number" value={form.id_number} onChange={setText('id_number')} error={errors.id_number} disabled={isSaving} autoComplete="off" />
                <Input label="Email" name="referral_email" type="email" value={form.email} onChange={setText('email')} error={errors.email} disabled={isSaving} autoComplete="off" />
                <Input label="Phone number" name="referral_phone" type="tel" value={form.phone} onChange={setText('phone')} error={errors.phone} disabled={isSaving} autoComplete="off" />
                <Input label="First name (optional)" name="referral_first_name" value={form.first_name} onChange={setText('first_name')} error={errors.first_name} disabled={isSaving} autoComplete="off" />
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
};

export default CreateReferralDialog;
