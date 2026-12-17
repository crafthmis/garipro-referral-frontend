'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';

/**
 * Unsaved-work guard for a wizard or form: the browser asks before a refresh or tab close while `dirty`, and
 * `requestLeave(go)` runs `go` straight away when clean or after the "Leave this page?" dialog when dirty.
 * Render `leaveDialog` once in the component.
 */
export function useLeaveGuard(dirty: boolean) {
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent): void => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const requestLeave = useCallback(
    (go: () => void) => {
      if (!dirty) {
        go();
        return;
      }
      pending.current = go;
      setOpen(true);
    },
    [dirty],
  );

  const keepEditing = useCallback(() => {
    pending.current = null;
    setOpen(false);
  }, []);

  const discard = useCallback(() => {
    const go = pending.current;
    pending.current = null;
    setOpen(false);
    go?.();
  }, []);

  const leaveDialog: React.ReactNode = (
    <Dialog
      isOpen={open}
      onClose={keepEditing}
      title="Discard your changes?"
      footer={
        <>
          <Button variant="secondary" size="sm" fullWidth={false} onClick={keepEditing}>
            Keep editing
          </Button>
          <Button variant="danger" size="sm" fullWidth={false} onClick={discard}>
            Discard changes
          </Button>
        </>
      }
    >
      <p>What you entered on this page has not been saved and will be lost.</p>
    </Dialog>
  );

  return { requestLeave, leaveDialog };
}

export default useLeaveGuard;
