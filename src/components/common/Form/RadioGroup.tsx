import React, { useId } from 'react';
import styles from './Form.module.css';

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  /** Short supporting line under the label. */
  hint?: string;
}

interface RadioGroupProps<T extends string> {
  /** Names the group, shown as its legend. */
  label: string;
  name: string;
  options: Array<RadioOption<T>>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  /** Stacks the choices in a column instead of one wrapping row. */
  vertical?: boolean;
  error?: string;
}

/**
 * One choice out of a few, as native radio buttons (arrow keys, form semantics and screen readers come for free).
 * Use it for a form field; tabs and the segmented bar are for switching what a page shows.
 */
export default function RadioGroup<T extends string>({ label, name, options, value, onChange, disabled, vertical = false, error }: RadioGroupProps<T>) {
  const groupId = useId();
  return (
    <fieldset className={styles.radioGroup} disabled={disabled} aria-describedby={error ? `${groupId}-err` : undefined}>
      <legend className={styles.label}>{label}</legend>
      <div className={vertical ? styles.radioListVertical : styles.radioList}>
        {options.map((o) => {
          const id = `${groupId}-${o.value}`;
          return (
            <div key={o.value} className={styles.radioOption}>
              <input type="radio" id={id} name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className={styles.radio} />
              <label htmlFor={id} className={styles.radioLabel}>
                {o.label}
                {o.hint && <span className={styles.radioHint}>{o.hint}</span>}
              </label>
            </div>
          );
        })}
      </div>
      {error && <span id={`${groupId}-err`} className={styles.error}>{error}</span>}
    </fieldset>
  );
}
