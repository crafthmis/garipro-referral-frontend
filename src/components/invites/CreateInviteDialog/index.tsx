'use client';

import React, { useState } from 'react';
import { getLicenceCategories } from '@/api/lovService';
import { inviteErrorMessage, inviteFieldErrors } from '@/api/inviteErrors';
import { createInvite } from '@/api/inviteService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Select from '@/components/common/Form/Select';
import Notice from '@/components/common/Panel/Notice';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { formatDateTime } from '@/utils/format';
import type { CreateInviteResult } from '@/types/invite';
import styles from './CreateInviteDialog.module.css';

interface CreateInviteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after an invite was created, so the list can reload. */
  onCreated: (result: CreateInviteResult) => void;
}

type FieldName = 'student_name' | 'phone' | 'category_code';

interface FormState {
  student_name: string;
  phone: string;
  category_code: string;
}

const EMPTY: FormState = { student_name: '', phone: '', category_code: '' };
const PHONE_PATTERN = /^(?:\+?254|0)?[17][0-9]{8}$/;
const FIELD_NAMES: FieldName[] = ['student_name', 'phone', 'category_code'];

const validate = (form: FormState): Partial<Record<FieldName, string>> => {
  const problems: Partial<Record<FieldName, string>> = {};
  const name = form.student_name.trim();
  if (name.length < 2 || name.length > 100) problems.student_name = 'Enter the student name, 2 to 100 characters.';
  if (!PHONE_PATTERN.test(form.phone.replace(/[\s-]/g, ''))) problems.phone = 'Enter a Kenyan mobile number such as 0712 345 678.';
  if (!form.category_code) problems.category_code = 'Choose a licence category.';
  return problems;
};

/** Invites one student for one licence category (invites.create): the student gets an SMS and the instructor gets the link once. */
const CreateInviteDialog: React.FC<CreateInviteDialogProps> = ({ isOpen, onClose, onCreated }) => {
  const toast = useToast();
  const categories = useAsyncData(() => getLicenceCategories(), []);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<CreateInviteResult | null>(null);

  const close = () => {
    setForm(EMPTY);
    setErrors({});
    setFormError('');
    setResult(null);
    onClose();
  };

  const setText = (key: FieldName) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSave = async () => {
    const problems = validate(form);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }
    setFormError('');
    setIsSaving(true);
    try {
      const created = await createInvite({
        student_name: form.student_name.trim(),
        phone: form.phone.replace(/[\s-]/g, ''),
        category_code: form.category_code,
      });
      setResult(created);
      onCreated(created);
    } catch (err) {
      console.error('[CreateInviteDialog] Create failed:', err);
      const byField: Partial<Record<FieldName, string>> = {};
      for (const f of inviteFieldErrors(err)) {
        const name = FIELD_NAMES.find((n) => n === f.field);
        if (name) byField[name] = f.message;
      }
      setErrors(byField);
      setFormError(inviteErrorMessage(err, 'The invitation could not be created.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.link);
      toast.success('Link copied.');
    } catch (err) {
      console.error('[CreateInviteDialog] Copy failed:', err);
    }
  };

  const whatsappHref = result
    ? `https://wa.me/?text=${encodeURIComponent(`Hi ${form.student_name.trim()}, here is your GariPro invitation: ${result.link}`)}`
    : '';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      dismissible={!isSaving}
      maxWidth="560px"
      title="Invite a student"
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
            <Button fullWidth={false} onClick={handleSave} isLoading={isSaving} disabled={!categories.data}>
              Send invitation
            </Button>
          </>
        )
      }
    >
      <div className={styles.body}>
        {result ? (
          <>
            <Notice tone="success">The invitation was sent by SMS. It is valid until {formatDateTime(result.expires_at)}.</Notice>
            <p className={styles.hint}>You can also share the link yourself. It is shown only now.</p>
            <div className={styles.linkRow}>
              <Input label="Invitation link" name="invite_link" value={result.link} readOnly containerClassName={styles.linkField} />
              <Button variant="ghost" fullWidth={false} onClick={handleCopy}>
                Copy
              </Button>
            </div>
            <a className={styles.whatsapp} href={whatsappHref} target="_blank" rel="noopener noreferrer">
              Share on WhatsApp
            </a>
          </>
        ) : (
          <>
            <p className={styles.hint}>
              The student gets a sign-up link by SMS. Their purchase of the category below is credited to you when they sign up with this phone number.
            </p>
            {formError && <Notice tone="error">{formError}</Notice>}
            {categories.error && <Notice tone="error">The licence categories could not be loaded. Close this window and try again.</Notice>}
            {categories.isLoading && !categories.data && <p className={styles.hint}>Loading...</p>}
            {categories.data && (
              <>
                <Input label="Student name" name="invite_student_name" value={form.student_name} onChange={setText('student_name')} error={errors.student_name} disabled={isSaving} autoComplete="off" />
                <Input label="Phone number" name="invite_phone" type="tel" placeholder="0712 345 678" value={form.phone} onChange={setText('phone')} error={errors.phone} disabled={isSaving} autoComplete="off" />
                <Select
                  label="Licence category"
                  name="invite_category"
                  value={form.category_code}
                  onChange={setText('category_code')}
                  error={errors.category_code}
                  options={[{ value: '', label: 'Choose a category' }, ...categories.data.map((c) => ({ value: c.code, label: c.name }))]}
                  disabled={isSaving}
                />
              </>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
};

export default CreateInviteDialog;
