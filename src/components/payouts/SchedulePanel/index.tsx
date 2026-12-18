'use client';

import React, { useState } from 'react';
import { commissionErrorMessage } from '@/api/commissionErrors';
import { getPayoutSchedule, setPayoutSchedule } from '@/api/payoutService';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Select from '@/components/common/Form/Select';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { PayoutPeriod, PayoutSchedule, SetPayoutScheduleInput } from '@/types/payout';
import styles from './SchedulePanel.module.css';

const PERIOD_OPTIONS: Array<{ value: PayoutPeriod; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'fortnightly', label: 'Fortnightly' },
  { value: 'monthly', label: 'Monthly' },
];

const WEEKDAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((label, index) => ({
  value: index + 1,
  label,
}));

const MONTH_DAY_OPTIONS = Array.from({ length: 28 }, (_, index) => ({ value: index + 1, label: String(index + 1) }));

/** YYYY-MM-DD as a readable date, without a time zone shift; the original text when it cannot be read. */
const formatRunDate = (value: string): string => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const date = new Date(year, (month ?? 1) - 1, day);
  if (!year || !month || !day || Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { dateStyle: 'medium' });
};

const isPeriod = (value: string): value is PayoutPeriod => PERIOD_OPTIONS.some((o) => o.value === value);

interface SchedulePanelProps {
  /** Called after a saved change so the page can reload what depends on the schedule. */
  onSaved?: () => void;
}

/** The payout period and day, shown to everyone with payouts.read_all and editable with payouts.manage. */
const SchedulePanel = ({ onSaved }: SchedulePanelProps) => {
  const toast = useToast();
  const { hasPermission, permissionsReady } = useAuth();
  const canManage = hasPermission('payouts.manage');
  const [pickedPeriod, setPeriod] = useState<PayoutPeriod | null>(null);
  const [pickedWeekday, setWeekday] = useState<number | null>(null);
  const [pickedMonthDay, setMonthDay] = useState<number | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const schedule = useAsyncData<PayoutSchedule | null>(() => {
    if (!permissionsReady) return Promise.resolve(null);
    return getPayoutSchedule();
  }, [permissionsReady]);

  const stored = schedule.data;
  // What the user picked wins; until then the stored values are shown.
  const period = pickedPeriod ?? stored?.period ?? 'weekly';
  const weekday = pickedWeekday ?? stored?.weekday ?? 5;
  const monthDay = pickedMonthDay ?? stored?.month_day ?? 1;

  const isMonthly = period === 'monthly';
  const unchanged =
    stored !== null &&
    stored.period === period &&
    (isMonthly ? stored.month_day === monthDay : stored.weekday === weekday);

  const closeDialog = () => {
    if (isSaving) return;
    setIsConfirming(false);
    setSaveError('');
  };

  const save = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError('');
    const input: SetPayoutScheduleInput = isMonthly ? { period, month_day: monthDay } : { period, weekday };
    try {
      await setPayoutSchedule(input);
      setIsConfirming(false);
      toast.success('The payout schedule was saved.');
      setPeriod(null);
      setWeekday(null);
      setMonthDay(null);
      schedule.reload();
      onSaved?.();
    } catch (error) {
      console.error('[SchedulePanel] Schedule change failed:', error);
      const message = commissionErrorMessage(error, 'The schedule could not be saved.');
      setSaveError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const disabled = !canManage || schedule.isLoading || stored === null || isSaving;

  return (
    <Panel title="Payout schedule">
      {schedule.error && <Notice tone="error">The payout schedule could not be loaded.</Notice>}
      <div className={styles.fields}>
        <Select
          label="Period"
          name="payout_period"
          value={period}
          disabled={disabled}
          options={PERIOD_OPTIONS}
          onChange={(e) => {
            if (isPeriod(e.target.value)) setPeriod(e.target.value);
          }}
        />
        {isMonthly ? (
          <Select
            label="Day of the month"
            name="payout_month_day"
            value={monthDay}
            disabled={disabled}
            options={MONTH_DAY_OPTIONS}
            onChange={(e) => setMonthDay(Number(e.target.value))}
          />
        ) : (
          <Select
            label="Day of the week"
            name="payout_weekday"
            value={weekday}
            disabled={disabled}
            options={WEEKDAY_OPTIONS}
            onChange={(e) => setWeekday(Number(e.target.value))}
          />
        )}
      </div>
      {stored && (
        <p className={styles.next}>
          Next payout: {formatRunDate(stored.next_run_date)} from {stored.hour}:00 (Nairobi time)
        </p>
      )}
      {canManage && (
        <div className={styles.footer}>
          <Button type="button" fullWidth={false} disabled={disabled || unchanged} onClick={() => setIsConfirming(true)}>
            Save
          </Button>
        </div>
      )}
      <Dialog isOpen={isConfirming} onClose={closeDialog} title="Change the payout schedule" dismissible={!isSaving}>
        {saveError && <Notice tone="error">{saveError}</Notice>}
        <p className={styles.help}>Change the payout schedule? It applies from the next run. Past batches are not changed.</p>
        <div className={styles.footer}>
          <Button type="button" variant="secondary" fullWidth={false} onClick={closeDialog} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" fullWidth={false} isLoading={isSaving} onClick={save}>
            Change schedule
          </Button>
        </div>
      </Dialog>
    </Panel>
  );
};

export default SchedulePanel;
