'use client';

import React, { useState } from 'react';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import { changeInstructorPlacement } from '@/api/instructorService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Textarea from '@/components/common/Form/Textarea';
import Notice from '@/components/common/Panel/Notice';
import SchoolPicker from '@/components/schools/SchoolPicker';
import { reasonProblem } from '@/utils/applicationForm';
import type { ChangePlacementInput, Instructor } from '@/types/instructor';
import type { SchoolSelection } from '@/types/school';
import styles from './PlacementDialog.module.css';

interface PlacementDialogProps {
  /** The instructor to move; null keeps the dialog closed. */
  instructor: Instructor | null;
  onClose: () => void;
  onSaved: (instructor: Instructor) => void;
}

/** Staff change an instructor's school and branch text with a reason. Leaving the school empty keeps the current one. */
const PlacementDialog: React.FC<PlacementDialogProps> = ({ instructor, onClose, onSaved }) => {
  // The parent keys this component by instructor id and last update, so it starts from the current placement.
  const [school, setSchool] = useState<SchoolSelection>({ schoolId: null, newSchool: null });
  const [branch, setBranch] = useState(instructor?.branch_text ?? '');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!instructor) return;
    const next: Record<string, string> = {};
    const reasonError = reasonProblem(reason);
    if (reasonError) next.reason = reasonError;
    if (school.newSchool) {
      if (!school.newSchool.name.trim()) next.new_school_name = 'Enter the school name.';
      if (!school.newSchool.county) next.new_school_county = 'Choose a county from the list.';
    }
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    const input: ChangePlacementInput = { reason: reason.trim(), branch_text: branch.trim() };
    if (school.newSchool) input.new_school = { ...school.newSchool, name: school.newSchool.name.trim() };
    else input.school_id = school.schoolId ?? instructor.school_id;

    setIsSaving(true);
    try {
      onSaved(await changeInstructorPlacement(instructor.usr_id, input));
    } catch (err) {
      console.error('[PlacementDialog] Save failed:', err);
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[f.field === 'school_id' ? 'school' : f.field] = f.message;
      if (instructorErrorCode(err) === 'invalid_county') byField.new_school_county = 'Choose a county from the list.';
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'The placement could not be changed.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={instructor !== null}
      onClose={onClose}
      dismissible={!isSaving}
      title="Change placement"
      footer={
        <>
          <Button variant="ghost" fullWidth={false} onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button fullWidth={false} onClick={handleSave} isLoading={isSaving}>
            Save placement
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <p className={styles.text}>Now at {instructor?.school_name ?? '-'}. Pick another school below only to move the instructor.</p>
        {formError && <Notice tone="error">{formError}</Notice>}
        <SchoolPicker value={school} onChange={setSchool} errors={errors} disabled={isSaving} />
        <Input label="Branch (free text)" name="branch_text" value={branch} onChange={(e) => setBranch(e.target.value)} error={errors.branch_text} disabled={isSaving} />
        <Textarea label="Reason for the change" name="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />
      </div>
    </Dialog>
  );
};

export default PlacementDialog;
