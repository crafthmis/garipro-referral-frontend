import React from 'react';
import styles from './Form.module.css';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** xs is a 1.5rem icon square; xsText is the compact size for a button with a text label. */
  size?: 'md' | 'sm' | 'icon' | 'xs' | 'xsText';
  /** Defaults to true to preserve the original form-submit behavior; inline/table/header buttons should pass false. */
  fullWidth?: boolean;
  isLoading?: boolean;
  /** Strong-gold fill for the single most important action of a screen. Use it on at most one button per screen. */
  featured?: boolean;
}

const SIZE_CLASS: Record<NonNullable<ButtonProps['size']>, string> = {
  md: '',
  sm: styles.sizeSm,
  icon: styles.sizeIcon,
  xs: styles.sizeXs,
  xsText: styles.sizeXsText,
};

/** The class list a Button uses, so a link (see ActionButton's href) can look exactly like one. */
export function buttonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  className = '',
  featured = false,
}: Pick<ButtonProps, 'variant' | 'size' | 'fullWidth' | 'className' | 'featured'>): string {
  return [styles.button, styles[variant], SIZE_CLASS[size], fullWidth ? styles.fullWidth : '', featured ? styles.featured : '', className]
    .filter(Boolean)
    .join(' ');
}

const Button: React.FC<ButtonProps> = ({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  isLoading = false,
  featured = false,
  ...rest
}) => {
  return (
    <button
      className={buttonClassName({ variant, size, fullWidth, className, featured })}
      {...rest}
      disabled={isLoading || rest.disabled}
      aria-busy={isLoading || undefined}
    >
      {isLoading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
};

export default Button; 