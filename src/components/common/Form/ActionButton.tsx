import React from 'react';
import { Pencil, Trash2, Unlink, Eye, Plus, Save, X, RotateCcw, Play, ArrowRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import Button, { buttonClassName } from './Button';

/**
 * One icon, variant and label per kind of action, so Edit/Delete/etc. look the same on every page.
 *   edit    Pencil  secondary      remove  Unlink  danger   (detach, e.g. remove a student / unassign a test)
 *   delete  Trash2  danger         view    Eye     secondary
 *   add     Plus    primary        save    Save    primary
 *   cancel  (none)  ghost          close   X       ghost    (also clear / dismiss)
 *   retake  RotateCcw primary      (start another attempt of a test)
 *   start   Play    primary        continue ArrowRight primary  (begin / resume a test)
 * Icon size follows the button size: 14px on small buttons, 16px on medium and icon-only buttons.
 */
export type ActionName = 'edit' | 'delete' | 'remove' | 'view' | 'add' | 'save' | 'cancel' | 'close' | 'retake' | 'start' | 'continue';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export const ACTIONS: Record<ActionName, { icon: LucideIcon | null; variant: ButtonVariant; label: string }> = {
  edit: { icon: Pencil, variant: 'secondary', label: 'Edit' },
  delete: { icon: Trash2, variant: 'danger', label: 'Delete' },
  remove: { icon: Unlink, variant: 'danger', label: 'Remove' },
  view: { icon: Eye, variant: 'secondary', label: 'View' },
  add: { icon: Plus, variant: 'primary', label: 'Add' },
  save: { icon: Save, variant: 'primary', label: 'Save changes' },
  cancel: { icon: null, variant: 'ghost', label: 'Cancel' },
  close: { icon: X, variant: 'ghost', label: 'Close' },
  retake: { icon: RotateCcw, variant: 'primary', label: 'Retake' },
  start: { icon: Play, variant: 'primary', label: 'Start' },
  continue: { icon: ArrowRight, variant: 'primary', label: 'Continue' },
};

const ICON_SIZE = { sm: 14, md: 16, icon: 16 } as const;

type NativeButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>;

interface ActionButtonProps extends NativeButtonProps {
  action: ActionName;
  /** Overrides the action's default label. */
  children?: React.ReactNode;
  size?: 'sm' | 'md';
  variant?: ButtonVariant;
  fullWidth?: boolean;
  isLoading?: boolean;
  /** Strong-gold fill for the single most important action of a screen. */
  featured?: boolean;
  /** Renders a real link (open in new tab, copy address) that looks like the button. */
  href?: string;
}

/** A labelled action button: the action's icon followed by its label. */
export function ActionButton({
  action,
  children,
  size = 'sm',
  variant,
  fullWidth = false,
  featured = false,
  href,
  ...rest
}: ActionButtonProps) {
  const spec = ACTIONS[action];
  const Icon = spec.icon;
  if (href) {
    return (
      <Link
        href={href}
        className={buttonClassName({ variant: variant ?? spec.variant, size: size === 'sm' ? 'sm' : 'md', fullWidth, featured, className: rest.className })}
        data-action={action}
        onClick={rest.onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
      >
        {Icon && <Icon size={ICON_SIZE[size]} aria-hidden="true" />}
        {children ?? spec.label}
      </Link>
    );
  }
  return (
    <Button
      variant={variant ?? spec.variant}
      size={size === 'sm' ? 'sm' : 'md'}
      fullWidth={fullWidth}
      featured={featured}
      data-action={action}
      {...rest}
    >
      {Icon && <Icon size={ICON_SIZE[size]} aria-hidden="true" />}
      {children ?? spec.label}
    </Button>
  );
}

interface IconButtonProps extends NativeButtonProps {
  action: ActionName;
  /** Required: names the control for screen readers and the hover tooltip. */
  label: string;
  variant?: ButtonVariant;
  /** A 1.5rem square with a 14px icon, for dense rails only. Defaults to the 2rem square. */
  compact?: boolean;
  /** Renders a real link (open in new tab, copy address) that looks like the button. */
  href?: string;
}

/** An icon-only action button (2rem square, or 1.5rem when compact) with an accessible name. */
export function IconButton({ action, label, variant, compact = false, href, ...rest }: IconButtonProps) {
  const spec = ACTIONS[action];
  const Icon = spec.icon ?? X;
  if (href) {
    return (
      <Link
        href={href}
        className={buttonClassName({ variant: variant ?? spec.variant, size: compact ? 'xs' : 'icon', fullWidth: false, className: rest.className })}
        aria-label={label}
        title={label}
        data-action={action}
        onClick={rest.onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
      >
        <Icon size={compact ? ICON_SIZE.sm : ICON_SIZE.icon} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <Button
      variant={variant ?? spec.variant}
      size={compact ? 'xs' : 'icon'}
      fullWidth={false}
      aria-label={label}
      title={label}
      data-action={action}
      {...rest}
    >
      <Icon size={compact ? ICON_SIZE.sm : ICON_SIZE.icon} aria-hidden="true" />
    </Button>
  );
}

export default ActionButton;
