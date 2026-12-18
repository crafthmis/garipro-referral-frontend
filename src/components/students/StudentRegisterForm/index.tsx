'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { verifyInvite } from '@/api/inviteService';
import { purchaseErrorCode, purchaseErrorMessage, purchaseFieldErrors } from '@/api/purchaseErrors';
import { registerStudent } from '@/api/purchaseService';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Notice from '@/components/common/Panel/Notice';
import NavigationLink from '@/components/NavigationLink';
import type { VerifyInviteResult } from '@/types/invite';
import type { RegisterStudentInput } from '@/types/purchase';
import styles from './StudentRegisterForm.module.css';

type FieldName = keyof RegisterStudentInput;
type FieldErrors = Partial<Record<FieldName, string>>;

const PHONE_PATTERN = /^(?:\+?254|0)?[17][0-9]{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_NAMES: FieldName[] = ['first_name', 'last_name', 'email', 'phone'];

const EMPTY: RegisterStudentInput = { first_name: '', last_name: '', email: '', phone: '' };

const validate = (values: RegisterStudentInput): FieldErrors => {
  const problems: FieldErrors = {};
  if (!values.first_name.trim()) problems.first_name = 'Enter your first name.';
  if (!values.last_name.trim()) problems.last_name = 'Enter your last name.';
  if (!values.email.trim()) problems.email = 'Enter your email address.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) problems.email = 'Enter a valid email address.';
  if (!values.phone.trim()) problems.phone = 'Enter your phone number.';
  else if (!PHONE_PATTERN.test(values.phone.replace(/[\s-]/g, ''))) problems.phone = 'Enter a Kenyan mobile number such as 0712 345 678.';
  return problems;
};

/** The public student sign-up. Nobody is signed in afterwards: the student signs in with a one-time code. */
const StudentRegisterForm = () => {
  const [values, setValues] = useState<RegisterStudentInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const inviteCode = useSearchParams().get('invite')?.trim() ?? '';
  const verifiedFor = useRef('');
  const [invite, setInvite] = useState<VerifyInviteResult | null>(null);
  const [inviteFailed, setInviteFailed] = useState(false);

  // One check per code, also under React strict mode; the code is never logged or shown.
  useEffect(() => {
    if (!inviteCode || verifiedFor.current === inviteCode) return;
    verifiedFor.current = inviteCode;
    verifyInvite({ code: inviteCode })
      .then((result) => {
        setInvite(result);
        setValues((prev) => (prev.first_name ? prev : { ...prev, first_name: result.student_first_name }));
      })
      .catch((err) => {
        console.error('[StudentRegisterForm] Invite check failed:', err);
        setInviteFailed(true);
      });
  }, [inviteCode]);

  const setField = (name: FieldName) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problems = validate(values);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }
    setFormError('');
    setIsSending(true);
    try {
      await registerStudent({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        phone: values.phone.replace(/[\s-]/g, ''),
      });
      setIsDone(true);
    } catch (err) {
      console.error('[StudentRegisterForm] Sign-up failed:', err);
      const byField: FieldErrors = {};
      for (const f of purchaseFieldErrors(err)) {
        const name = FIELD_NAMES.find((n) => n === f.field);
        if (name) byField[name] = f.message;
      }
      setErrors(byField);
      // account_exists never says whether the email or the phone matched.
      const code = purchaseErrorCode(err);
      const fallback = code === 'account_exists' ? 'An account already exists with those details. Sign in instead.' : 'Your account could not be created.';
      setFormError(purchaseErrorMessage(err, fallback));
    } finally {
      setIsSending(false);
    }
  };

  if (isDone) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.success}>
            <h1 className={styles.title}>Account created</h1>
            <Notice tone="success">Your account is created.</Notice>
            <p className={styles.successText}>Sign in with your email or phone number. We send you a one-time code to enter.</p>
            <NavigationLink href="/login" className={styles.link}>
              Go to sign in
            </NavigationLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Sign up as a student. You sign in afterwards with a one-time code.</p>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {invite && (
            <Notice tone="success">
              Hi {invite.student_first_name}, you are invited to buy {invite.category_label}. Sign up with the phone number your invitation was sent to.
            </Notice>
          )}
          {inviteFailed && <Notice tone="warning">This invitation link is not valid. You can still create an account.</Notice>}
          {formError && <Notice tone="error">{formError}</Notice>}
          <Input label="First name" name="first_name" value={values.first_name} onChange={setField('first_name')} error={errors.first_name} autoComplete="given-name" disabled={isSending} />
          <Input label="Last name" name="last_name" value={values.last_name} onChange={setField('last_name')} error={errors.last_name} autoComplete="family-name" disabled={isSending} />
          <Input label="Email" name="email" type="email" value={values.email} onChange={setField('email')} error={errors.email} autoComplete="email" disabled={isSending} />
          <Input label="Phone number" name="phone" type="tel" placeholder="0712 345 678" value={values.phone} onChange={setField('phone')} error={errors.phone} autoComplete="tel" disabled={isSending} />
          <Button type="submit" isLoading={isSending}>
            Create account
          </Button>
        </form>
        <p className={styles.footerLink}>
          <NavigationLink href="/login" className={styles.link}>
            Back to sign in
          </NavigationLink>
        </p>
      </div>
    </div>
  );
};

export default StudentRegisterForm;
