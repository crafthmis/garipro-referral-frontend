import React from 'react';
import { Check } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from './Stepper.module.css';

export interface StepperStep {
  number: number;
  label: string;
  Icon: LucideIcon;
}

export interface StepperProps {
  steps: StepperStep[];
  currentStep: number;
  orientation?: 'horizontal' | 'vertical';
  circleSize?: number;
  iconSize?: number;
  checkIconSize?: number;
  ariaLabel?: string;
  /** 'icon' (default) shows each step's icon; 'numbered' shows its number, with a gold current step. */
  variant?: 'icon' | 'numbered';
}

export default function Stepper({
  steps,
  currentStep,
  orientation = 'horizontal',
  circleSize = 40,
  iconSize,
  checkIconSize,
  ariaLabel = 'Wizard steps',
  variant = 'icon',
}: StepperProps) {
  const resolvedIconSize = iconSize ?? Math.round(circleSize * 0.45);
  const resolvedCheckSize = checkIconSize ?? Math.round(circleSize * 0.4);

  return (
    <div
      className={`${styles.stepper} ${orientation === 'vertical' ? styles.vertical : styles.horizontal} ${variant === 'numbered' ? styles.numbered : ''}`.trim()}
      role={orientation === 'vertical' ? 'navigation' : undefined}
      aria-label={orientation === 'vertical' ? ariaLabel : undefined}
      style={{ '--stepper-circle-size': `${circleSize}px` } as React.CSSProperties}
    >
      {steps.map((step, index) => {
        const isCompleted = step.number < currentStep;
        const isActive = step.number === currentStep;
        const { Icon } = step;

        return (
          <div key={step.number} className={styles.stepWrapper}>
            <div className={orientation === 'vertical' ? styles.stepRow : styles.stepColumn} aria-current={isActive ? 'step' : undefined}>
              <div
                className={[
                  styles.circle,
                  isCompleted ? styles.circleCompleted : '',
                  isActive ? styles.circleActive : '',
                ].filter(Boolean).join(' ')}
              >
                {isCompleted ? (
                  <Check size={resolvedCheckSize} strokeWidth={2.5} />
                ) : variant === 'numbered' ? (
                  <span className={styles.stepNumber}>{step.number}</span>
                ) : (
                  <Icon size={resolvedIconSize} strokeWidth={1.75} />
                )}
              </div>
              <span
                className={[
                  styles.label,
                  orientation === 'horizontal' ? styles.labelEyebrow : '',
                  isActive ? styles.labelActive : '',
                  isCompleted ? styles.labelCompleted : '',
                ].filter(Boolean).join(' ')}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={[styles.connector, isCompleted ? styles.connectorDone : '']
                  .filter(Boolean)
                  .join(' ')}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
