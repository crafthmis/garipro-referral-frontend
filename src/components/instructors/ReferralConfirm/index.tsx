'use client';

import React from 'react';
import Input from '@/components/common/Form/Input';
import Select from '@/components/common/Form/Select';
import Notice from '@/components/common/Panel/Notice';
import { effectiveIdType } from '@/utils/applicationForm';
import type { IdentificationType } from '@/types/lov';
import styles from './ReferralConfirm.module.css';

/** What the person types to prove the invitation is theirs. */
export interface ConfirmValues {
  contact: string;
  id_type: string;
  id_number: string;
}

interface ReferralConfirmProps {
  values: ConfirmValues;
  onChange: (values: ConfirmValues) => void;
  idTypes: IdentificationType[];
  errors: Record<string, string>;
  /** True once the referral was verified: the three fields stay as they were confirmed. */
  verified: boolean;
  disabled?: boolean;
}

/** First wizard step, "Confirm it's you": the email or phone the invitation went to, plus the ID type and number. */
const ReferralConfirm: React.FC<ReferralConfirmProps> = ({ values, onChange, idTypes, errors, verified, disabled = false }) => {
  const idTypeCode = effectiveIdType(values.id_type, idTypes);
  const idType = idTypes.find((t) => t.code === idTypeCode);
  const locked = disabled || verified;

  return (
    <div className={styles.confirm}>
      <h2 className={styles.heading}>Confirm it&apos;s you</h2>
      <p className={styles.hint}>
        Enter the email address or phone number the invitation was sent to, and your ID. They must match: either your email and ID, or your phone
        number and ID.
      </p>
      {verified && <Notice tone="success">Confirmed. These details are now fixed for this application.</Notice>}
      <Input
        label="Email or phone number"
        name="contact"
        value={values.contact}
        onChange={(e) => onChange({ ...values, contact: e.target.value })}
        error={errors.contact}
        readOnly={verified}
        disabled={disabled}
        autoComplete="off"
      />
      <Select
        label="ID type"
        name="confirm_id_type"
        value={idTypeCode}
        onChange={(e) => onChange({ ...values, id_type: e.target.value })}
        options={idTypes.map((t) => ({ value: t.code, label: t.name }))}
        error={errors.id_type}
        disabled={locked}
      />
      <Input
        label="ID number"
        name="confirm_id_number"
        value={values.id_number}
        onChange={(e) => onChange({ ...values, id_number: e.target.value })}
        error={errors.id_number}
        readOnly={verified}
        disabled={disabled}
        autoComplete="off"
      />
      {idType?.metadata.hint && <p className={styles.hint}>{idType.metadata.hint}</p>}
    </div>
  );
};

export default ReferralConfirm;
