'use client';

import { createContext, useContext } from 'react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
    id: string;
    message: string;
    variant: ToastVariant;
}

export interface ToastContextValue {
    toasts: Toast[];
    show: (message: string, variant?: ToastVariant, durationMs?: number) => void;
    success: (message: string, durationMs?: number) => void;
    error: (message: string, durationMs?: number) => void;
    info: (message: string, durationMs?: number) => void;
    warning: (message: string, durationMs?: number) => void;
    dismiss: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('[useToast] must be used inside <ToastProvider>');
    }
    return ctx;
}
