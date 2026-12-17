import React from 'react';
import styles from './Form.module.css';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  /** 'switch' renders the same native checkbox as a pill switch, for instant on/off filters. */
  variant?: 'checkbox' | 'switch';
  /** Keeps the label for screen readers and clicks but hides it visually, e.g. a bare toggle in a card header. */
  labelHidden?: boolean;
}

const Checkbox: React.FC<CheckboxProps> = ({ label, id, name, error, variant = 'checkbox', labelHidden = false, ...rest }) => {
  const checkboxId = id || name;
  const isSwitch = variant === 'switch';

  return (
    <div className={`${styles.formControl} ${isSwitch ? styles.switchContainer : styles.checkboxContainer}`}>
      <input
        type="checkbox"
        role={isSwitch ? 'switch' : undefined}
        id={checkboxId}
        name={name}
        className={isSwitch ? styles.switch : styles.checkbox}
        {...rest}
      />
      <label htmlFor={checkboxId} className={labelHidden ? styles.srOnly : styles.label}>
        {label}
      </label>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default Checkbox;
