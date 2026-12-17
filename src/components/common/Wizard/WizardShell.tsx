import React from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import Breadcrumb, { type BreadcrumbItem } from '@/components/common/Breadcrumb';
import Stepper, { type StepperStep } from './Stepper';
import { useLeaveGuard } from './useLeaveGuard';
import styles from './WizardShell.module.css';

export interface WizardShellPrimaryAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Overrides the icon. Without it the button shows a Next arrow, or a Save icon on the final step. */
  icon?: React.ReactNode;
  /** True on the last step: the button reads as a save, not as "next". */
  final?: boolean;
}

export interface WizardShellProps {
  breadcrumbTitle: string;
  breadcrumbDescription?: string;
  breadcrumbItems: BreadcrumbItem[];
  steps: StepperStep[];
  currentStep: number;
  circleSize?: number;
  /** Passed to the Stepper. Numbered circles with a gold current step are the standard; 'icon' stays available. */
  stepperVariant?: 'icon' | 'numbered';
  /** Goes one step back. Hidden on the first step, where Cancel leaves the wizard instead. */
  onBack: () => void;
  backLabel: string;
  /** Leaves the wizard. Without it, Cancel on the first step calls onBack and is not shown on later steps. */
  onCancel?: () => void;
  cancelLabel?: string;
  /** True while the form has unsaved input: Cancel and a browser refresh ask before discarding it. */
  dirty?: boolean;
  primaryAction: WizardShellPrimaryAction;
  error?: string | null;
  successMessage?: string | null;
  children: React.ReactNode;
}

export default function WizardShell({
  breadcrumbTitle,
  breadcrumbDescription,
  breadcrumbItems,
  steps,
  currentStep,
  circleSize = 40,
  stepperVariant = 'numbered',
  onBack,
  backLabel,
  onCancel,
  cancelLabel = 'Cancel',
  dirty = false,
  primaryAction,
  error,
  successMessage,
  children,
}: WizardShellProps) {
  const { requestLeave, leaveDialog } = useLeaveGuard(dirty);
  const isFirst = steps.length === 0 || currentStep <= steps[0].number;
  const leave = onCancel ?? (isFirst ? onBack : undefined);
  const primaryIcon = primaryAction.icon ?? (primaryAction.final ? <Save size={16} /> : <ArrowRight size={16} />);

  return (
    <div className={styles.root}>
      <Breadcrumb title={breadcrumbTitle} description={breadcrumbDescription} items={breadcrumbItems} />

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          {!isFirst && (
            <button type="button" className={styles.backBtn} onClick={onBack}>
              <ArrowLeft size={16} />
              {backLabel}
            </button>
          )}
        </div>

        <div className={styles.headerCenter}>
          <Stepper steps={steps} currentStep={currentStep} orientation="horizontal" circleSize={circleSize} variant={stepperVariant} />
        </div>

        <div className={styles.headerRight}>
          {leave && (
            <button type="button" className={styles.backBtn} onClick={() => requestLeave(leave)}>
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={primaryAction.onClick}
            disabled={primaryAction.disabled}
          >
            {primaryAction.label}
            {primaryIcon}
          </button>
        </div>
      </div>

      <div className={styles.content}>
        {children}
        {error && <p className={styles.error}>{error}</p>}
        {successMessage && <p className={styles.success}>{successMessage}</p>}
      </div>
      {leaveDialog}
    </div>
  );
}
