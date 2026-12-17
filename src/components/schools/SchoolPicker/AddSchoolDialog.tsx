'use client';

import React, { useState } from 'react';
import { createSchool } from '@/api/schoolService';
import { schoolErrorCode, schoolErrorMessage, schoolFieldErrors } from '@/api/schoolErrors';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Notice from '@/components/common/Panel/Notice';
import CountySelect from '@/components/schools/CountySelect';
import type { School } from '@/types/school';
import styles from './SchoolPicker.module.css';

interface AddSchoolDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called with the saved school and whether it already existed. */
  onSaved: (result: { school: School; existing: boolean }) => void;
}

interface FormState {
  name: string;
  town: string;
  county: string;
  licence: string;
}

const EMPTY: FormState = { name: '', town: '', county: '', licence: '' };

/** Staff (schools.create) add a school to the registry. A duplicate is not an error: the backend returns the existing record. */
const AddSchoolDialog: React.FC<AddSchoolDialogProps> = ({ isOpen, onClose, onSaved }) => {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    setForm(EMPTY);
    setFieldErrors({});
    setFormError('');
    onClose();
  };

  const setField = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSave = async () => {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Enter the school name.';
    if (!form.town.trim()) errors.town = 'Enter the town.';
    if (!form.county) errors.county = 'Choose a county from the list.';
    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    const licence = form.licence.trim();
    setIsSaving(true);
    try {
      const result = await createSchool({
        name: form.name.trim(),
        town: form.town.trim(),
        county: form.county,
        ...(licence ? { licence_number: licence } : {}),
      });
      onSaved({ school: result.school, existing: result.existing });
      close();
    } catch (err) {
      console.error('[AddSchoolDialog] Save failed:', err);
      const byField: Record<string, string> = {};
      for (const f of schoolFieldErrors(err)) byField[f.field] = f.message;
      if (schoolErrorCode(err) === 'invalid_county') byField.county = 'Choose a county from the list.';
      setFieldErrors(byField);
      setFormError(schoolErrorMessage(err, 'The school could not be added.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      dismissible={!isSaving}
      title="Add a school"
      footer={
        <>
          <Button variant="ghost" fullWidth={false} onClick={close} disabled={isSaving}>
            Cancel
          </Button>
          <Button fullWidth={false} onClick={handleSave} isLoading={isSaving}>
            Add school
          </Button>
        </>
      }
    >
      <div className={styles.dialogBody}>
        {formError && <Notice tone="error">{formError}</Notice>}
        <Input label="School name" name="name" value={form.name} onChange={setField('name')} error={fieldErrors.name} />
        <Input label="Town" name="town" value={form.town} onChange={setField('town')} error={fieldErrors.town} />
        <CountySelect value={form.county} onChange={(code) => setForm((prev) => ({ ...prev, county: code }))} error={fieldErrors.county} disabled={isSaving} />
        <Input
          label="Licence number (optional)"
          name="licence_number"
          value={form.licence}
          onChange={setField('licence')}
          error={fieldErrors.licence_number}
        />
      </div>
    </Dialog>
  );
};

export default AddSchoolDialog;
