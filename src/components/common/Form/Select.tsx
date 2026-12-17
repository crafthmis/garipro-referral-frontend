import React from 'react';
import styles from './Form.module.css';

interface SelectOption {
  value: string | number;
  label: string;
  /** Listed but not pickable; put the reason in the label. */
  disabled?: boolean;
  /** A run of options with the same group is shown under one heading (an optgroup). */
  group?: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: SelectOption[];
  containerClassName?: string;
}

/** Splits the options into runs of the same group; an option without a group stands alone. */
const toRuns = (options: SelectOption[]): Array<{ group: string | undefined; items: SelectOption[] }> => {
  const runs: Array<{ group: string | undefined; items: SelectOption[] }> = [];
  for (const option of options) {
    const last = runs[runs.length - 1];
    if (last && last.group === option.group) last.items.push(option);
    else runs.push({ group: option.group, items: [option] });
  }
  return runs;
};

const Select: React.FC<SelectProps> = ({ label, id, name, error, options, containerClassName = '', className = '', ...rest }) => {
  const selectId = id || name;
  const renderOption = (option: SelectOption) => (
    <option key={option.value} value={option.value} disabled={option.disabled}>
      {option.label}
    </option>
  );

  return (
    <div className={`${styles.formControl} ${containerClassName}`}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>
      <select id={selectId} name={name} className={`${styles.select} ${className}`} {...rest}>
        {toRuns(options).map((run, index) =>
          run.group ? (
            <optgroup key={`${run.group}-${index}`} label={run.group}>
              {run.items.map(renderOption)}
            </optgroup>
          ) : (
            run.items.map(renderOption)
          ),
        )}
      </select>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default Select;
