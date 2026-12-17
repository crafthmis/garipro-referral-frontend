'use client';

import React from 'react';
import Button from '@/components/common/Form/Button';
import type { ApplicationLocks } from '@/components/instructors/ApplicationFields';
import { useCounties } from '@/hooks/useCounties';
import { effectiveIdType, normaliseIdNumber, normaliseLicence } from '@/utils/applicationForm';
import type { ApplicationDraft, ApplicationStep, FormLists } from '@/utils/applicationForm';
import styles from './ApplicationReview.module.css';

interface ApplicationReviewProps {
  draft: ApplicationDraft;
  /** The ID types and document types the form was built from. */
  lists: FormLists;
  /** Goes back to the step that holds the section being edited. */
  onEdit: (step: ApplicationStep) => void;
  disabled?: boolean;
  /** The existing school the applicant picked (its name and place), when there is one. */
  pickedSchoolText?: string;
  /** What the referral fixed: those rows are marked as confirmed and cannot be changed. */
  locked?: ApplicationLocks;
}

const CONFIRMED = ' (confirmed, fixed)';

interface Section {
  title: string;
  step: ApplicationStep;
  rows: Array<[string, string]>;
}

/** The last wizard step: everything the applicant entered, grouped by step, each with an Edit button. */
const ApplicationReview: React.FC<ApplicationReviewProps> = ({ draft, lists, onEdit, disabled = false, pickedSchoolText, locked }) => {
  const { schoolId, newSchool } = draft.school;
  const { nameOf } = useCounties();
  const schoolText =
    schoolId !== null
      ? (pickedSchoolText ?? 'Chosen school')
      : newSchool
        ? `New school: ${newSchool.name.trim()}, ${newSchool.county ? nameOf(newSchool.county) : ''}${newSchool.town?.trim() ? `, ${newSchool.town.trim()}` : ''}`
        : '';

  const idTypeCode = effectiveIdType(draft.id_type, lists.idTypes);
  const idTypeName = lists.idTypes.find((t) => t.code === idTypeCode)?.name ?? idTypeCode;

  const sections: Section[] = [
    {
      title: 'Your details',
      step: 'details',
      rows: [
        ['Name', `${draft.first_name.trim()} ${draft.last_name.trim()}`],
        ['Email' + (locked?.email ? CONFIRMED : ''), draft.email.trim()],
        ['Phone number' + (locked?.phone ? CONFIRMED : ''), draft.phone.trim()],
        ['ID type' + (locked?.identity ? CONFIRMED : ''), idTypeName],
        ['ID number' + (locked?.identity ? CONFIRMED : ''), normaliseIdNumber(draft.national_id_number)],
        ['Instructor licence number', normaliseLicence(draft.licence_number)],
      ],
    },
    {
      title: 'Where you teach',
      step: 'school',
      rows: [
        ['School', schoolText],
        ['Branch', draft.branch_text.trim()],
      ],
    },
    {
      title: 'Documents',
      step: 'documents',
      rows: lists.docTypes.map((doc): [string, string] => [doc.name, draft.files[doc.code]?.name ?? '']),
    },
  ];

  return (
    <div className={styles.review}>
      <p className={styles.hint}>Check everything before you send it. A GariPro team member reviews every application.</p>
      {sections.map((section) => (
        <section key={section.step} className={styles.section}>
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{section.title}</h2>
            <Button variant="ghost" size="xsText" fullWidth={false} onClick={() => onEdit(section.step)} disabled={disabled}>
              Edit
            </Button>
          </header>
          <dl className={styles.rows}>
            {section.rows.map(([label, value]) => (
              <React.Fragment key={label}>
                <dt className={styles.label}>{label}</dt>
                <dd className={styles.value}>{value || '-'}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
};

export default ApplicationReview;
