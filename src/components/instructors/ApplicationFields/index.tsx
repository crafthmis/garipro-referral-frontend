'use client';

import React from 'react';
import Input from '@/components/common/Form/Input';
import Select from '@/components/common/Form/Select';
import SchoolPicker from '@/components/schools/SchoolPicker';
import { acceptFor, documentHint, effectiveIdType } from '@/utils/applicationForm';
import type { ApplicationFileKind } from '@/types/instructor';
import type { ApplicationDraft, FormLists } from '@/utils/applicationForm';
import styles from './ApplicationFields.module.css';

interface ApplicationFieldsProps {
  draft: ApplicationDraft;
  onChange: (draft: ApplicationDraft) => void;
  /** Problems by field name (client checks and the backend's data.fields). */
  errors: Record<string, string>;
  disabled?: boolean;
  /** The ID types and document types the form is built from. */
  lists: FormLists;
  /** Fields fixed by a verified referral: the ID type and number, and every contact the referral carries. */
  locked?: ApplicationLocks;
  /** Shows one part of the form (a wizard step). Without it every part shows. */
  section?: ApplicationSection;
}

export type ApplicationSection = 'details' | 'school' | 'documents';

/** What a verified referral fixes: the ID, and each contact it carries (the applicant fills only the other one). */
export interface ApplicationLocks {
  identity: boolean;
  email: boolean;
  phone: boolean;
}

type TextKey = 'first_name' | 'last_name' | 'email' | 'phone' | 'national_id_number' | 'licence_number' | 'branch_text';

/** The details, school, branch text and four files of an instructor application (sign-up and staff create). */
const ApplicationFields: React.FC<ApplicationFieldsProps> = ({ draft, onChange, errors, disabled = false, lists, locked, section }) => {
  const idTypeCode = effectiveIdType(draft.id_type, lists.idTypes);
  const idType = lists.idTypes.find((t) => t.code === idTypeCode);
  const show = (part: ApplicationSection) => section === undefined || section === part;
  const setText = (key: TextKey) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...draft, [key]: e.target.value });

  const setFile = (kind: ApplicationFileKind) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const files = { ...draft.files };
    if (file) files[kind] = file;
    else delete files[kind];
    onChange({ ...draft, files });
  };

  return (
    <div className={styles.fields}>
      {show('details') && (
        <>
      <h2 className={styles.heading}>Your details</h2>
      <div className={styles.pair}>
        <Input label="First name" name="first_name" value={draft.first_name} onChange={setText('first_name')} error={errors.first_name} disabled={disabled} />
        <Input label="Last name" name="last_name" value={draft.last_name} onChange={setText('last_name')} error={errors.last_name} disabled={disabled} />
      </div>
      <Input label="Email" name="email" type="email" value={draft.email} onChange={setText('email')} error={errors.email} disabled={disabled} readOnly={locked?.email === true} autoComplete="email" />
      <Input label="Phone number" name="phone" type="tel" value={draft.phone} onChange={setText('phone')} error={errors.phone} disabled={disabled} readOnly={locked?.phone === true} autoComplete="tel" />
      <div className={styles.pair}>
        <Select
          label="ID type"
          name="id_type"
          value={idTypeCode}
          onChange={(e) => onChange({ ...draft, id_type: e.target.value })}
          options={lists.idTypes.map((t) => ({ value: t.code, label: t.name }))}
          disabled={disabled || locked?.identity === true}
        />
        <Input
          label="ID number"
          name="national_id_number"
          value={draft.national_id_number}
          onChange={setText('national_id_number')}
          error={errors.national_id_number}
          disabled={disabled}
          readOnly={locked?.identity === true}
        />
      </div>
      {idType?.metadata.hint && <p className={styles.hint}>{idType.metadata.hint}</p>}
      <div className={styles.pair}>
        <Input
          label="Instructor licence number"
          name="licence_number"
          placeholder="e.g. RTL90211 (spaces, hyphens and slashes are ignored)"
          value={draft.licence_number}
          onChange={setText('licence_number')}
          error={errors.licence_number}
          disabled={disabled}
        />
      </div>
        </>
      )}

      {show('school') && (
        <>
      <h2 className={styles.heading}>Where you teach</h2>
      <SchoolPicker value={draft.school} onChange={(school) => onChange({ ...draft, school })} errors={errors} disabled={disabled} />
      <Input
        label="Branch (optional)"
        name="branch_text"
        value={draft.branch_text}
        onChange={setText('branch_text')}
        error={errors.branch_text}
        disabled={disabled}
        placeholder="For example Westlands"
      />
        </>
      )}

      {show('documents') && (
        <>
      <h2 className={styles.heading}>Documents</h2>
      {lists.docTypes.map((doc) => (
        <div key={doc.code} className={styles.docField}>
          <Input
            label={doc.name}
            name={doc.code}
            type="file"
            accept={acceptFor(doc)}
            onChange={setFile(doc.code)}
            error={errors[doc.code]}
            disabled={disabled}
            aria-describedby={`${doc.code}_hint`}
          />
          <p id={`${doc.code}_hint`} className={styles.hint}>
            {documentHint(doc)}
          </p>
        </div>
      ))}
        </>
      )}
    </div>
  );
};

export default ApplicationFields;
