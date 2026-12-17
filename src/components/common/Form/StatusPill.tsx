import React from 'react';
import Ribbon, { type RibbonTone } from '@/components/common/Ribbon';
import styles from './StatusPill.module.css';

export type PillVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'highlight';

interface StatusPillProps {
  text: string;
  variant?: PillVariant;
  className?: string;
}

/** StatusPill keeps its six variants; each one is a Ribbon tone. primary was the gold support tone and is now brand. */
const variantTone: Record<PillVariant, RibbonTone> = {
  primary: 'brand',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  neutral: 'neutral',
  highlight: 'highlight',
};

const StatusPill: React.FC<StatusPillProps> = ({ text, variant = 'neutral', className = '' }) => {
  return (
    <Ribbon tone={variantTone[variant]} size="md" icon={<span className={styles.dot} />} className={className}>
      {text}
    </Ribbon>
  );
};

export default StatusPill;
