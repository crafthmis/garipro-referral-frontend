import React from 'react';
import styles from './Form.module.css';

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  /** Accessible name (aria-label): say what the switch turns on or off. */
  label: string;
  id?: string;
  className?: string;
  'data-testid'?: string;
}

/** A pill on/off switch (button with role="switch"). The page decides what a change does; the switch only reports the wanted value. */
const Switch: React.FC<SwitchProps> = ({ checked, onChange, disabled, label, id, className, 'data-testid': testId }) => (
  <button
    type="button"
    role="switch"
    id={id}
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    data-testid={testId}
    className={[styles.toggleSwitch, className ?? ''].filter(Boolean).join(' ')}
    onClick={() => onChange(!checked)}
  />
);

export default Switch;
