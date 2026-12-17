import React from 'react';
import styles from './Form.module.css';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

const Textarea: React.FC<TextareaProps> = ({ label, id, name, error, ...rest }) => {
  const textareaId = id || name;

  return (
    <div className={styles.formControl}>
      <label htmlFor={textareaId} className={styles.label}>
        {label}
      </label>
      <textarea id={textareaId} name={name} className={styles.textarea} {...rest} />
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default Textarea;
