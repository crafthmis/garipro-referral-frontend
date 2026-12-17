'use client';

import React, { useState } from 'react';
import { instructorErrorMessage, instructorFieldErrors } from '@/api/instructorErrors';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Textarea from '@/components/common/Form/Textarea';
import Notice from '@/components/common/Panel/Notice';
import { reasonProblem } from '@/utils/applicationForm';
import styles from './ReasonDialog.module.css';

interface ReasonDialogProps {
  isOpen: boolean;
  title: string;
  /** One line telling the user what will happen. */
  intro: string;
  confirmLabel: string;
  /** Also asks where the instruction came from (suspend and reinstate). */
  askSource?: boolean;
  onClose: () => void;
  /** Throws when the call fails; the message is shown in the dialog. */
  onConfirm: (input: { reason: string; source: string }) => Promise<void>;
}

const MAX_SOURCE_LENGTH = 300;

/** A confirmation that needs a written reason (and, for suspend and reinstate, a source). */
const ReasonDialog: React.FC<ReasonDialogProps> = ({ isOpen, title, intro, confirmLabel, askSource = false, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [source, setSource] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    setReason('');
    setSource('');
    setErrors({});
    setFormError('');
    onClose();
  };

  const handleConfirm = async () => {
    const next: Record<string, string> = {};
    const reasonError = reasonProblem(reason);
    if (reasonError) next.reason = reasonError;
    if (askSource) {
      if (!source.trim()) next.source = 'Enter where this instruction came from.';
      else if (source.trim().length > MAX_SOURCE_LENGTH) next.source = `Keep the source under ${MAX_SOURCE_LENGTH} characters.`;
    }
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    setIsSaving(true);
    try {
      await onConfirm({ reason: reason.trim(), source: source.trim() });
      close();
    } catch (err) {
      console.error('[ReasonDialog] Action failed:', err);
      const byField: Record<string, string> = {};
      for (const f of instructorFieldErrors(err)) byField[f.field] = f.message;
      setErrors(byField);
      setFormError(instructorErrorMessage(err, 'That could not be done.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      dismissible={!isSaving}
      title={title}
      footer={
        <>
          <Button variant="ghost" fullWidth={false} onClick={close} disabled={isSaving}>
            Cancel
          </Button>
          <Button fullWidth={false} onClick={handleConfirm} isLoading={isSaving}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <p className={styles.text}>{intro}</p>
        {formError && <Notice tone="error">{formError}</Notice>}
        <Textarea label="Reason" name="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />
        {askSource && (
          <Input
            label="Source (who or what asked for this)"
            name="source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            error={errors.source}
          />
        )}
      </div>
    </Dialog>
  );
};

export default ReasonDialog;
