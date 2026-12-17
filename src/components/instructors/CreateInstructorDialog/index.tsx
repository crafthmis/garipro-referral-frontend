'use client';

import React, { useState } from 'react';
import { instructorErrorCode, instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import { createInstructor } from '@/api/instructorService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Notice from '@/components/common/Panel/Notice';
import ApplicationFields from '@/components/instructors/ApplicationFields';
import { useLovs } from '@/hooks/useLovs';
import { EMPTY_DRAFT, toFormInput, validateDraft } from '@/utils/applicationForm';
import type { CreateInstructorResult } from '@/types/instructor';
import type { ApplicationDraft } from '@/utils/applicationForm';
import styles from './CreateInstructorDialog.module.css';

interface CreateInstructorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (result: CreateInstructorResult) => void;
}

/** Staff (instructors.create) add an instructor directly: the application is submitted and approved at once. */
const CreateInstructorDialog: React.FC<CreateInstructorDialogProps> = ({ isOpen, onClose, onCreated }) => {
  const lovs = useLovs();
  const [draft, setDraft] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setFormError('');
    onClose();
  };

  const handleSave = async () => {
    if (!lovs.lists) return;
    const problems = validateDraft(draft, lovs.lists);
    setErrors(problems);
    setFormError('');
    const input = toFormInput(draft, lovs.lists);
    if (Object.keys(problems).length > 0 || !input) {
      setFormError('Check the highlighted values and try again.');
      return;
    }
    setIsSaving(true);
    try {
      const result = await createInstructor(input);
      onCreated(result);
      close();
    } catch (err) {
      console.error('[CreateInstructorDialog] Save failed:', err);
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[f.field === 'school_id' ? 'school' : f.field] = f.message;
      const code = instructorErrorCode(err);
      if (code === 'invalid_county') byField.new_school_county = 'Choose a county from the list.';
      if (code === 'licence_taken') byField.licence_number = 'This licence number is already registered.';
      if (code === 'contact_taken') byField.email = 'This email address or phone number is already registered.';
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'The instructor could not be added.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      dismissible={!isSaving}
      maxWidth="680px"
      title="Add an instructor"
      footer={
        <>
          <Button variant="ghost" fullWidth={false} onClick={close} disabled={isSaving}>
            Cancel
          </Button>
          <Button fullWidth={false} onClick={handleSave} isLoading={isSaving} disabled={!lovs.lists}>
            Add instructor
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        {formError && <Notice tone="error">{formError}</Notice>}
        {lovs.error && <Notice tone="error">The ID types and document list could not be loaded. Close this window and try again.</Notice>}
        {lovs.isLoading && !lovs.lists && <p>Loading...</p>}
        {lovs.lists && <ApplicationFields draft={draft} onChange={setDraft} errors={errors} disabled={isSaving} lists={lovs.lists} />}
      </div>
    </Dialog>
  );
};

export default CreateInstructorDialog;
