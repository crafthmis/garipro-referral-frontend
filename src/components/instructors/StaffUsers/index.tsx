'use client';

import React, { useState } from 'react';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import { createStaffUser } from '@/api/instructorService';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { emailProblem } from '@/utils/applicationForm';
import styles from './StaffUsers.module.css';

interface FormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

const EMPTY: FormState = { first_name: '', last_name: '', email: '', phone: '' };

/** The administrator creates a content creator account (staff_users.create). */
const StaffUsers = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const setField = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.first_name.trim()) next.first_name = 'Enter the first name.';
    if (!form.last_name.trim()) next.last_name = 'Enter the last name.';
    const emailError = emailProblem(form.email);
    if (emailError) next.email = emailError;
    if (!form.phone.trim()) next.phone = 'Enter the phone number.';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    setIsSaving(true);
    try {
      await createStaffUser({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
      toast.success('Content creator created. They can sign in with a code sent to their email or phone.');
      setForm(EMPTY);
    } catch (err) {
      console.error('[StaffUsers] Create failed:', err);
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[f.field] = f.message;
      if (instructorErrorCode(err) === 'contact_taken') byField.email = 'This email address or phone number is already registered.';
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'The user could not be created.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageShell title="Users" subtitle="Create content creator accounts. They review applications and manage schools and questions.">
      <Panel title="New content creator">
        {!hasPermission('staff_users.create') ? (
          <Notice tone="warning">You do not have permission to create users.</Notice>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {formError && <Notice tone="error">{formError}</Notice>}
            <Input label="First name" name="first_name" value={form.first_name} onChange={setField('first_name')} error={errors.first_name} disabled={isSaving} />
            <Input label="Last name" name="last_name" value={form.last_name} onChange={setField('last_name')} error={errors.last_name} disabled={isSaving} />
            <Input label="Email" name="email" type="email" value={form.email} onChange={setField('email')} error={errors.email} disabled={isSaving} />
            <Input label="Phone number" name="phone" type="tel" value={form.phone} onChange={setField('phone')} error={errors.phone} disabled={isSaving} />
            <Button type="submit" fullWidth={false} isLoading={isSaving}>
              Create content creator
            </Button>
          </form>
        )}
      </Panel>
    </PageShell>
  );
};

export default StaffUsers;
