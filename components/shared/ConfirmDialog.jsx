'use client';

import { useEffect, useRef } from 'react';
import styles from './ConfirmDialog.module.css';

/**
 * props:
 *   isOpen - boolean
 *   onConfirm - function
 *   onCancel / onClose - function (both work)
 *   title - string
 *   message - string
 *   confirmLabel / confirmText - string (default 'Confirm')
 *   cancelLabel - string (default 'Cancel')
 *   variant - 'danger' | 'warning' | 'info' (default 'danger')
 *   loading - boolean (default false)
 */
export default function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  onClose,
  title,
  message,
  confirmLabel,
  confirmText,
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
}) {
  const overlayRef = useRef(null);

  // ✅ Support both onCancel and onClose
  const handleCancel = onCancel || onClose;

  // ✅ Support both confirmLabel and confirmText
  const buttonLabel = confirmLabel || confirmText || 'Confirm';

  // Close on ESC
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape' && !loading && handleCancel) handleCancel();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, loading, handleCancel]);

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === overlayRef.current && !loading && handleCancel) {
          handleCancel();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <div className={`${styles.dialog} animate-scale-in`}>
        {/* Icon */}
        <div className={`${styles.iconWrapper} ${styles[variant]}`}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className={styles.icon}
            aria-hidden="true"
          >
            {variant === 'danger' && (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            )}
            {variant === 'warning' && (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            )}
            {variant === 'info' && (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            )}
          </svg>
        </div>

        {/* Title */}
        <h2 id="confirm-dialog-title" className={styles.title}>
          {title}
        </h2>

        {/* Message */}
        <p id="confirm-dialog-description" className={styles.message}>
          {message}
        </p>

        {/* Actions */}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={handleCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${styles.confirmBtn} ${styles[variant]}`}
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <span className={styles.btnLoading}>
                <span className={styles.spinner} aria-hidden="true" />
                Processing...
              </span>
            ) : (
              buttonLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}