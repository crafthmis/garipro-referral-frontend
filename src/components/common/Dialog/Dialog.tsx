import React, { useEffect, useId, useRef } from 'react';
import ReactDOM from 'react-dom';
import { X } from 'lucide-react';
import styles from './Dialog.module.css';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** When false, the dialog cannot be dismissed via Escape, overlay-click, or the close button. Defaults to true. */
  dismissible?: boolean;
  /** A wider dialog for forms (CSS length, e.g. "600px"); the default stays 500px. */
  maxWidth?: string;
  /** Opt-in: under 600px wide the dialog becomes a bottom sheet (full width, footer kept in reach). Defaults to false. */
  sheetOnPhone?: boolean;
}

const Dialog: React.FC<DialogProps> = ({ isOpen, onClose, title, children, footer, dismissible = true, maxWidth, sheetOnPhone = false }) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  // Escape closes only a dismissible dialog (a caller passes dismissible={false} while a save is in flight).
  useEffect(() => {
    if (!dismissible || !isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose, dismissible, isOpen]);

  // Focus: into the dialog on open (first field, else the dialog itself), Tab kept inside, and back to the opener on close.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const node = dialogRef.current;
    if (node) {
      const first = node.querySelector<HTMLElement>(`.${styles.body} ${FOCUSABLE.split(', ').join(`, .${styles.body} `)}`);
      (first ?? node).focus();
    }
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === firstItem || active === dialogRef.current)) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && active === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (opener && opener.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return ReactDOM.createPortal(
    <div className={sheetOnPhone ? `${styles.overlay} ${styles.overlaySheet}` : styles.overlay} onClick={dismissible ? onClose : undefined}>
      <div
        ref={dialogRef}
        className={sheetOnPhone ? `${styles.dialog} ${styles.sheet}` : styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={maxWidth ? { maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>{title}</h2>
          {dismissible && (
            <button onClick={onClose} className={styles.closeButton} aria-label="Close">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    // In full screen (Tutor Board Present) only the full-screen element is drawn, so the dialog goes inside it.
    document.fullscreenElement ?? document.body
  );
};

export default Dialog;
