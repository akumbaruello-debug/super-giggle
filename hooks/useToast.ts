'use client';

import { useCallback } from 'react';
import type { Toast } from '@/components/Toast';

const TOAST_EVENT = 'app-notification';

let toastId = 0;

function dispatchToast(toast: Omit<Toast, 'id'> & { id?: string }) {
  const id = toast.id ?? `toast-${toastId++}-${Date.now()}`;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: {
        id,
        title: toast.title,
        message: toast.message,
        type: toast.type || 'info',
        duration: toast.duration,
      },
    }),
  );
}

export function useToast() {
  const success = useCallback((message: string, title = 'Success', duration?: number) => {
    dispatchToast({ title, message, type: 'success', duration });
  }, []);

  const error = useCallback((message: string, title = 'Error', duration?: number) => {
    dispatchToast({ title, message, type: 'error', duration });
  }, []);

  const info = useCallback((message: string, title = 'Info', duration?: number) => {
    dispatchToast({ title, message, type: 'info', duration });
  }, []);

  return { success, error, info };
}
