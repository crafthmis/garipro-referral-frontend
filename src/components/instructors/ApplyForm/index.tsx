'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, ClipboardCheck, FileText, ShieldCheck, User } from 'lucide-react';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import { submitApplication } from '@/api/instructorService';
import { referralErrorCode, referralErrorMessage, referralRetryAfter } from '@/api/referralErrors';
import { verifyReferral } from '@/api/referralService';
import { getSchool } from '@/api/schoolService';
import { WizardShell, useWizardSteps } from '@/components/common/Wizard';
import type { StepperStep } from '@/components/common/Wizard';
import Notice from '@/components/common/Panel/Notice';
import NavigationLink from '@/components/NavigationLink';
import ApplicationFields, { type ApplicationLocks } from '@/components/instructors/ApplicationFields';
import ApplicationReview from '@/components/instructors/ApplicationReview';
import ReferralConfirm, { type ConfirmValues } from '@/components/instructors/ReferralConfirm';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useLovs } from '@/hooks/useLovs';
import {
  APPLICATION_STEPS,
  EMPTY_DRAFT,
  effectiveIdType,
  firstStepWithError,
  idNumberProblem,
  normaliseIdNumber,
  toFormInput,
  validateDraft,
  validateStep,
} from '@/utils/applicationForm';
import type { ApplicationDraft, ApplicationStep, FormLists } from '@/utils/applicationForm';
import ApplyClosed from './ApplyClosed';
import styles from './ApplyForm.module.css';

/** Backend field names that the form shows under another key. */
const FIELD_ALIASES: Record<string, string> = {
  school_id: 'school',
  new_school_name: 'new_school_name',
  new_school_county: 'new_school_county',
};

const STEPS: StepperStep[] = [
  { number: 1, label: 'Confirm it’s you', Icon: ShieldCheck },
  { number: 2, label: 'Your details', Icon: User },
  { number: 3, label: 'Where you teach', Icon: Building2 },
  { number: 4, label: 'Documents', Icon: FileText },
  { number: 5, label: 'Review', Icon: ClipboardCheck },
];

const BREADCRUMB = [{ label: 'Sign in', href: '/login' }, { label: 'Apply as an instructor' }];

const EMPTY_CONFIRM: ConfirmValues = { contact: '', id_type: '', id_number: '' };

/** What a verified referral fixes for the rest of the form. */
interface Verified {
  applyToken: string;
  /** Every contact the referral carries (the one confirmed with, and any other it holds): those fields stay read-only. */
  locks: ApplicationLocks;
}

const isUntouched = (draft: ApplicationDraft, confirm: ConfirmValues): boolean =>
  !confirm.contact &&
  !confirm.id_number &&
  !draft.first_name &&
  !draft.last_name &&
  !draft.email &&
  !draft.phone &&
  !draft.licence_number &&
  !draft.branch_text &&
  draft.school.schoolId === null &&
  draft.school.newSchool === null &&
  Object.keys(draft.files).length === 0;

interface ApplyWizardProps {
  lists: FormLists;
  /** The `ref` value of the invitation link. */
  token: string;
}

/** The instructor sign-up as five steps: confirm it is you, details, school, documents, then a review before sending. */
const ApplyWizard: React.FC<ApplyWizardProps> = ({ lists, token }) => {
  const router = useRouter();
  const { currentStep, setCurrentStep, goNext, goBack } = useWizardSteps<number>(1, STEPS.length);
  const [draft, setDraft] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [confirm, setConfirm] = useState<ConfirmValues>(EMPTY_CONFIRM);
  const [verified, setVerified] = useState<Verified | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);
  /** Set when the link itself cannot be used (unknown, used, expired, revoked or locked). */
  const [deadLink, setDeadLink] = useState<{ title: string; message: string } | null>(null);

  const step: ApplicationStep = APPLICATION_STEPS[currentStep - 1];
  const isLast = currentStep === STEPS.length;
  const pickedId = draft.school.schoolId;
  // The review shows the picked school by name; the lookup is public and only runs once a school is picked.
  const pickedSchool = useAsyncData(() => (pickedId === null ? Promise.resolve(null) : getSchool(pickedId)), [pickedId]);
  const pickedText = pickedSchool.data ? `${pickedSchool.data.name}, ${pickedSchool.data.town}, ${pickedSchool.data.county_name}` : undefined;

  const goToStep = (target: ApplicationStep) => setCurrentStep(APPLICATION_STEPS.indexOf(target) + 1);

  /** Checks the invitation: on success the ID and the confirmed contact are fixed and the form is prefilled. */
  const confirmIdentity = async () => {
    const idTypeCode = effectiveIdType(confirm.id_type, lists.idTypes);
    const problems: Record<string, string> = {};
    if (!confirm.contact.trim()) problems.contact = 'Enter the email address or phone number the invitation was sent to.';
    const idError = idNumberProblem(
      lists.idTypes.find((t) => t.code === idTypeCode),
      confirm.id_number,
    );
    if (idError) problems.id_number = idError;
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }

    setFormError('');
    setIsSending(true);
    try {
      const contact = confirm.contact.trim();
      const result = await verifyReferral({ token, contact, id_type: idTypeCode, id_number: normaliseIdNumber(confirm.id_number) });
      const kind: 'email' | 'phone' = contact.includes('@') ? 'email' : 'phone';
      const prefill = result.prefill;
      setDraft((prev) => ({
        ...prev,
        first_name: prev.first_name || prefill.first_name || '',
        email: prefill.email || (kind === 'email' ? contact : prev.email),
        phone: prefill.phone || (kind === 'phone' ? contact : prev.phone),
        id_type: prefill.id_type,
        national_id_number: prefill.id_number,
      }));
      setConfirm({ contact, id_type: prefill.id_type, id_number: prefill.id_number });
      // The contact confirmed with is always the referral's; the other is fixed only when the referral carries it too.
      setVerified({
        applyToken: result.apply_token,
        locks: { identity: true, email: kind === 'email' || !!prefill.email, phone: kind === 'phone' || !!prefill.phone },
      });
      goNext();
    } catch (err) {
      console.error('[ApplyForm] Verify failed:', err);
      const code = referralErrorCode(err);
      const message = referralErrorMessage(err, 'We could not check your details. Try again.');
      if (code === 'link_invalid') {
        setDeadLink({ title: 'This invitation cannot be used', message });
      } else if (code === 'referral_locked') {
        setDeadLink({ title: 'This invitation is locked', message });
      } else if (code === 'rate_limited') {
        // A throttled check never counted as a wrong try, so the tries left stay as they were.
        const wait = referralRetryAfter(err);
        setFormError(wait ? `Too many tries from this connection. Wait ${wait} ${wait === 1 ? 'second' : 'seconds'} and try again.` : message);
      } else {
        setFormError(message);
      }
    } finally {
      setIsSending(false);
    }
  };

  const send = async () => {
    if (!verified) {
      goToStep('confirm');
      return;
    }
    const problems = validateDraft(draft, lists);
    const input = toFormInput(draft, lists);
    const target = firstStepWithError(problems, lists);
    if (target || !input) {
      setErrors(problems);
      setFormError('Check the highlighted values and try again.');
      if (target) goToStep(target);
      return;
    }

    setErrors({});
    setFormError('');
    setIsSending(true);
    try {
      await submitApplication(input, verified.applyToken);
      setIsDone(true);
    } catch (err) {
      console.error('[ApplyForm] Submit failed:', err);
      if (referralErrorCode(err) === 'referral_required') {
        // The apply token lasts 30 minutes: confirm again, keeping everything else typed.
        setVerified(null);
        setErrors({});
        setFormError(referralErrorMessage(err, 'Your confirmation has expired. Confirm that it is you again.'));
        goToStep('confirm');
        return;
      }
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[FIELD_ALIASES[f.field] ?? f.field] = f.message;
      const code = instructorErrorCode(err);
      if (code === 'invalid_county') byField.new_school_county = 'Choose a county from the list.';
      if (code === 'licence_taken') byField.licence_number = 'This licence number cannot be used.';
      if (code === 'contact_taken') {
        const field = (err as { data?: { field?: unknown } }).data?.field;
        byField[field === 'phone' ? 'phone' : 'email'] = 'This email address or phone number is already registered.';
      }
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'Your application could not be sent.'));
      const errorStep = firstStepWithError(byField, lists);
      if (errorStep) goToStep(errorStep);
    } finally {
      setIsSending(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      void send();
      return;
    }
    if (step === 'confirm') {
      if (verified) {
        setErrors({});
        setFormError('');
        goNext();
      } else {
        void confirmIdentity();
      }
      return;
    }
    const problems = validateStep(draft, step, lists);
    setErrors(problems);
    if (Object.keys(problems).length > 0) {
      setFormError('Check the highlighted values and try again.');
      return;
    }
    setFormError('');
    goNext();
  };

  const handleBack = () => {
    setFormError('');
    goBack();
  };

  if (deadLink) return <ApplyClosed title={deadLink.title} message={deadLink.message} tone="error" />;

  if (isDone) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.success}>
            <h1 className={styles.title}>Application received</h1>
            <Notice tone="success">Thank you. Your application is waiting for review.</Notice>
            <p className={styles.successText}>
              We will notify you by email and SMS when it has been decided. You can then sign in with your email or phone number.
            </p>
            <NavigationLink href="/login" className={styles.link}>
              Go to sign in
            </NavigationLink>
          </div>
        </div>
      </div>
    );
  }

  const locked = verified?.locks;

  return (
    <WizardShell
      breadcrumbTitle="Apply as an instructor"
      breadcrumbDescription="Confirm your invitation, then tell us about yourself and your driving school. A GariPro team member reviews every application."
      breadcrumbItems={BREADCRUMB}
      steps={STEPS}
      currentStep={currentStep}
      onBack={handleBack}
      backLabel="Back"
      onCancel={() => router.push('/login')}
      dirty={!isUntouched(draft, confirm)}
      primaryAction={{
        label: isLast ? 'Send application' : step === 'confirm' && !verified ? 'Confirm' : 'Next',
        onClick: handleNext,
        disabled: isSending,
        final: isLast,
      }}
      error={formError || null}
    >
      <div className={styles.stepBody}>
        {/* Every part stays mounted and the others are hidden, so the school choice and chosen files survive a step change. */}
        <div hidden={step !== 'confirm'}>
          <ReferralConfirm values={confirm} onChange={setConfirm} idTypes={lists.idTypes} errors={errors} verified={verified !== null} disabled={isSending} />
        </div>
        <div hidden={step !== 'details'}>
          <ApplicationFields draft={draft} onChange={setDraft} errors={errors} disabled={isSending} section="details" lists={lists} locked={locked} />
        </div>
        <div hidden={step !== 'school'}>
          <ApplicationFields draft={draft} onChange={setDraft} errors={errors} disabled={isSending} section="school" lists={lists} locked={locked} />
        </div>
        <div hidden={step !== 'documents'}>
          <ApplicationFields draft={draft} onChange={setDraft} errors={errors} disabled={isSending} section="documents" lists={lists} locked={locked} />
        </div>
        {step === 'review' && <ApplicationReview draft={draft} lists={lists} onEdit={goToStep} disabled={isSending} pickedSchoolText={pickedText} locked={locked} />}
        <p className={styles.footerLink}>
          Already approved?{' '}
          <NavigationLink href="/login" className={styles.link}>
            Sign in
          </NavigationLink>
        </p>
      </div>
    </WizardShell>
  );
};

/**
 * The public instructor sign-up. Open sign-up is closed: it works only from an invitation link (/apply?ref=...),
 * and without one the page says sign-up is by invitation only.
 */
const ApplyForm = () => {
  const params = useSearchParams();
  const token = params.get('ref')?.trim() ?? '';
  const lovs = useLovs();

  if (!token) return <ApplyClosed />;
  if (lovs.error) {
    return <ApplyClosed title="The form could not be loaded" message="The sign-up form could not be loaded. Reload the page in a moment." tone="error" />;
  }
  if (!lovs.lists) return null;
  return <ApplyWizard lists={lovs.lists} token={token} />;
};

export default ApplyForm;
