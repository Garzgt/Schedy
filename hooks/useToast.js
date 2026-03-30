'use client';

import { useState, useCallback } from 'react';
import { uid } from '@/utils/helpers';

/**
 * useToast — manages toast state
 * Returns: { toasts, toast, dismissToast }
 *
 * Usage:
 *   const { toasts, toast, dismissToast } = useToast();
 *   toast.success('Saved!');
 *   toast.error('Something went wrong.');
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, message) => {
    const id = uid();
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg) => addToast('success', msg),
    error:   (msg) => addToast('error',   msg),
    warning: (msg) => addToast('warning', msg),
    info:    (msg) => addToast('info',    msg),
  };

  return { toasts, toast, dismissToast };
}