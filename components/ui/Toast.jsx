'use client';

import { useEffect } from 'react';
import styles from './Toast.module.css';

const ICONS = {
  success: '✓',
  error:   '✕',
  warning: '⚠',
  info:    'ℹ',
};

/**
 * Single toast item — rendered by ToastContainer
 * props: id, type, message, onDismiss
 */
export function Toast({ id, type = 'info', message, onDismiss }) {
  // auto-dismiss after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), 4000);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div className={`${styles.toast} ${styles[type]} animate-slide-in-right`} role="alert">
      <span className={styles.icon}>{ICONS[type]}</span>
      <span className={styles.message}>{message}</span>
      <button
        className={styles.close}
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </div>
  );
}

/**
 * ToastContainer — place once in admin layout
 * props: toasts (array), onDismiss (fn)
 */
export function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className={styles.container} aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <Toast key={t.id} {...t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}