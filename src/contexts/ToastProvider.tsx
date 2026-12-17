'use client';

import React, { useCallback, useMemo } from 'react';
import { ToastContext, type Toast, type ToastContextValue, type ToastVariant } from './ToastContext';
import { toast as notify } from 'react-toastify';

const DEFAULT_DURATIONS_MS: Record<ToastVariant, number> = {
    success: 3000,
    error: 5000,
    info: 7000,
    warning: 7000,
};

interface ToastProviderProps {
    children: React.ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
    const toasts: Toast[] = [];

    const dismiss = useCallback((id: string) => {
        notify.dismiss(id);
    }, []);

    const show = useCallback(
        (message: string, variant: ToastVariant = 'info', durationMs?: number) => {
            notify(message, {
                type: variant,
                autoClose: durationMs ?? DEFAULT_DURATIONS_MS[variant],
            });
        },
        [],
    );

    const success = useCallback((message: string, durationMs?: number) => show(message, 'success', durationMs), [show]);
    const error = useCallback((message: string, durationMs?: number) => show(message, 'error', durationMs), [show]);
    const info = useCallback((message: string, durationMs?: number) => show(message, 'info', durationMs), [show]);
    const warning = useCallback((message: string, durationMs?: number) => show(message, 'warning', durationMs), [show]);

    const value = useMemo<ToastContextValue>(
        () => ({ toasts, show, success, error, info, warning, dismiss }),
        [toasts, show, success, error, info, warning, dismiss],
    );

    return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
