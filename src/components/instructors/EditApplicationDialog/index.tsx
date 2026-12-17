'use client';

import React, { useState } from 'react';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import { editApplication } from '@/api/instructorService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Textarea from '@/components/common/Form/Textarea';
import Notice from '@/components/common/Panel/Notice';
import SchoolPicker from '@/components/schools/SchoolPicker';
import { emailProblem, reasonProblem } from '@/utils/applicationForm';
import { applicationSchoolLabel } from '@/utils/format';
import type { Application, EditApplicationInput } from '@/types/instructor';
import type { SchoolSelection } from '@/types/school';
import styles from './EditApplicationDialog.module.css';

interface EditApplicationDialogProps {
  /** The pending application to edit; null keeps the dialog closed. */
  application: Application | null;
  onClose: () => void;
  onSaved: (application: Application) => void;
}

type TextKey = 'first_name' | 'last_name' | 'email' | 'phone' | 'national_id_number' | 'licence_number' | 'branch_text';

const TEXT_FIELDS: Array<{ key: TextKey; label: string }> = [
  { key: 'first_name', label: 'First name' },
  { key: 'last_name', label: 'Last name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone number' },
  { key: 'national_id_number', label: 'National ID number' },
  { key: 'licence_number', label: 'Instructor licence number' },
  { key: 'branch_text', label: 'Branch (free text)' },
];

const _valuesOf = (application: Application | null): Record<TextKey, string> => ({
  first_name: application?.first_name ?? '',
  last_name: application?.last_name ?? '',
  email: application?.email ?? '',
  phone: application?.phone ?? '',
  national_id_number: application?.national_id_number ?? '',
  licence_number: application?.licence_number ?? '',
  branch_text: application?.branch_text ?? '',
});

/** Corrects a pending application with a written reason; only changed values are sent and the applicant is told. */
const EditApplicationDialog: React.FC<EditApplicationDialogProps> = ({ application, onClose, onSaved }) => {
  // The parent keys this component by application id, so the form starts from the application it was opened for.
  const [values, setValues] = useState<Record<TextKey, string>>(() => _valuesOf(application));
  const [school, setSchool] = useState<SchoolSelection>({ schoolId: null, newSchool: null });
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!application) return;
    const next: Record<string, string> = {};
    const original = _valuesOf(application);
    const input: EditApplicationInput = { reason: reason.trim() };
    for (const { key } of TEXT_FIELDS) {
      const value = values[key].trim();
      if (value === original[key]) continue;
      if (!value && key !== 'branch_text') next[key] = 'This cannot be empty.';
      else input[key] = value;
    }
    if (input.email && emailProblem(input.email)) next.email = emailProblem(input.email);
    if (school.schoolId !== null) input.school_id = school.schoolId;
    else if (school.newSchool) {
      if (!school.newSchool.name.trim()) next.new_school_name = 'Enter the school name.';
      if (!school.newSchool.county) next.new_school_county = 'Choose a county from the list.';
      input.new_school = { ...school.newSchool, name: school.newSchool.name.trim() };
    }
    const reasonError = reasonProblem(reason);
    if (reasonError) next.reason = reasonError;
    if (Object.keys(input).length === 1 && Object.keys(next).length === 0) next.reason = 'Change at least one value.';

    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    setIsSaving(true);
    try {
      const saved = await editApplication(application.application_id, input);
      onSaved(saved);
    } catch (err) {
      console.error('[EditApplicationDialog] Save failed:', err);
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[f.field === 'school_id' ? 'school' : f.field] = f.message;
      if (instructorErrorCode(err) === 'invalid_county') byField.new_school_county = 'Choose a county from the list.';
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'The application could not be changed.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={application !== null}
      onClose={onClose}
      dismissible={!isSaving}
      maxWidth="600px"
      title="Edit application"
      footer={
        <>
          <Button variant="ghost" fullWidth={false} onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button fullWidth={false} onClick={handleSave} isLoading={isSaving}>
            Save changes
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <p className={styles.text}>The applicant is told by email and SMS what changed and why.</p>
        {formError && <Notice tone="error">{formError}</Notice>}
        {TEXT_FIELDS.map(({ key, label }) => (
          <Input
            key={key}
            label={label}
            name={key}
            value={values[key]}
            onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
            error={errors[key]}
            disabled={isSaving}
          />
        ))}
        <p className={styles.text}>
          School now: {application ? applicationSchoolLabel(application) : '-'}. Choose another below only to change it.
        </p>
        <SchoolPicker value={school} onChange={setSchool} errors={errors} disabled={isSaving} />
        <Textarea label="Reason for the change" name="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />
      </div>
    </Dialog>
  );
};

export default EditApplicationDialog;
