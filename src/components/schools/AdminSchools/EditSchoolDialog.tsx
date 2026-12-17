'use client';

import React, { useState } from 'react';
import { editSchool } from '@/api/schoolService';
import { schoolErrorCode, schoolErrorMessage, schoolFieldErrors } from '@/api/schoolErrors';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Textarea from '@/components/common/Form/Textarea';
import Notice from '@/components/common/Panel/Notice';
import CountySelect from '@/components/schools/CountySelect';
import { reasonProblem } from '@/utils/applicationForm';
import type { EditSchoolInput, School } from '@/types/school';
import styles from './AdminSchools.module.css';

interface EditSchoolDialogProps {
  /** The school to edit; null keeps the dialog closed. */
  school: School | null;
  onClose: () => void;
  onSaved: (school: School) => void;
}

interface FormState {
  name: string;
  town: string;
  county: string;
  licence: string;
  reason: string;
}

const _stateOf = (school: School | null): FormState => ({
  name: school?.name ?? '',
  town: school?.town ?? '',
  county: school?.county ?? '',
  licence: school?.licence_number ?? '',
  reason: '',
});

/** Edits a school with a reason (schools.edit); only the changed values are sent. The instructor who entered it is told. */
const EditSchoolDialog: React.FC<EditSchoolDialogProps> = ({ school, onClose, onSaved }) => {
  // The parent keys this component by school id, so the form starts from the school it was opened for.
  const [form, setForm] = useState<FormState>(() => _stateOf(school));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const setField = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSave = async () => {
    if (!school) return;
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Enter the school name.';
    if (!form.county) errors.county = 'Choose a county from the list.';
    const reasonError = reasonProblem(form.reason);
    if (reasonError) errors.reason = reasonError;

    const input: EditSchoolInput = { reason: form.reason.trim() };
    if (form.name.trim() !== school.name) input.name = form.name.trim();
    if (form.town.trim() !== school.town) input.town = form.town.trim();
    if (form.county !== school.county) input.county = form.county;
    if (form.licence.trim() !== (school.licence_number ?? '')) input.licence_number = form.licence.trim();
    if (Object.keys(input).length === 1 && !errors.reason) errors.name = 'Change at least one value.';

    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      const saved = await editSchool(school.school_id, input);
      onSaved(saved);
    } catch (err) {
      console.error('[EditSchoolDialog] Save failed:', err);
      const byField: Record<string, string> = {};
      for (const f of schoolFieldErrors(err)) byField[f.field] = f.message;
      if (schoolErrorCode(err) === 'invalid_county') byField.county = 'Choose a county from the list.';
      setFieldErrors(byField);
      setFormError(schoolErrorMessage(err, 'The school could not be changed.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={school !== null}
      onClose={onClose}
      dismissible={!isSaving}
      title="Edit school"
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
      <div className={styles.dialogBody}>
        <p className={styles.dialogText}>The instructor who added this school is told what changed and why.</p>
        {formError && <Notice tone="error">{formError}</Notice>}
        <Input label="School name" name="name" value={form.name} onChange={setField('name')} error={fieldErrors.name} />
        <Input label="Town" name="town" value={form.town} onChange={setField('town')} error={fieldErrors.town} />
        <CountySelect
          value={form.county}
          onChange={(code) => setForm((prev) => ({ ...prev, county: code }))}
          error={fieldErrors.county}
          disabled={isSaving}
          currentName={school?.county_name}
        />
        <Input label="Licence number" name="licence_number" value={form.licence} onChange={setField('licence')} error={fieldErrors.licence_number} />
        <Textarea label="Reason for the change" name="reason" rows={3} value={form.reason} onChange={setField('reason')} error={fieldErrors.reason} />
      </div>
    </Dialog>
  );
};

export default EditSchoolDialog;
