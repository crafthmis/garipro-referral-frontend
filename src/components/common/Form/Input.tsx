import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import styles from './Form.module.css';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  showPasswordToggle?: boolean;
  containerClassName?: string;
}

const Input: React.FC<InputProps> = ({
  label,
  id,
  name,
  type,
  error,
  showPasswordToggle = false,
  className = '',
  containerClassName = '',
  ...rest
}) => {
  const inputId = id || name;
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Determine actual input type
  const actualType = showPasswordToggle && type === 'password' 
    ? (showPassword ? 'text' : 'password')
    : type;

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    rest.onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    rest.onBlur?.(e);
  };

  return (
    <div className={`${styles.formControl} ${containerClassName}`}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={styles.inputWrapper}>
        <input 
          id={inputId} 
          name={name} 
          type={actualType}
          className={`${styles.input} ${showPasswordToggle ? styles.inputWithIcon : ''} ${className}`}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest} 
        />
        {showPasswordToggle && type === 'password' && (
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className={styles.passwordToggle}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className={styles.passwordIcon} />
            ) : (
              <Eye className={styles.passwordIcon} />
            )}
          </button>
        )}
      </div>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
};

export default Input;
