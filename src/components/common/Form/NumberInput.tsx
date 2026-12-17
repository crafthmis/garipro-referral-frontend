import React from 'react';
import styles from './Form.module.css';

interface NumberInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  containerClassName?: string;
}

const NumberInput: React.FC<NumberInputProps> = ({ label, id, name, error, containerClassName = '', className = '', ...rest }) => {
  const inputId = id || name;

  return (
    <div className={`${styles.formControl} ${containerClassName}`}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input
        type="number"
        id={inputId}
        name={name}
        className={`${styles.input} ${className}`}
        {...rest}
      />
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default NumberInput;
