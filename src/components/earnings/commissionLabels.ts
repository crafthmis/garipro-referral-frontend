import type { PillVariant } from '@/components/common/Form/StatusPill';
import type { CommissionKind, CommissionStatus } from '@/types/commission';

export const KIND_LABEL: Record<CommissionKind, string> = {
  referral: 'Referral',
  revenue_share: 'Revenue share',
  clawback: 'Clawback',
};

export const COMMISSION_STATUS_VARIANT: Record<CommissionStatus, PillVariant> = {
  held: 'warning',
  payable: 'highlight',
  batched: 'primary',
  paid: 'success',
  reversed: 'neutral',
};

export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = {
  held: 'Held',
  payable: 'Payable',
  batched: 'Batched',
  paid: 'Paid',
  reversed: 'Reversed',
};
