'use client';

import { useEffect, useRef } from 'react';
import styles from './Modal.module.css';

/**
 * props:
 *   isOpen   - bool
 *   onClose  - fn
 *   title    - string
 *   size     - 'sm' | 'md' | 'lg' | 'xl' (default 'md')
 *   children
 */
export default function Modal({ isOpen, onClose, title, size = 'md', children }) {
  const overlayRef = useRef(null);

  // close on ESC
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`${styles.modal} ${styles[size]} animate-scale-in`}>
        {/* header */}
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close modal">✕</button>
        </div>
        {/* body */}
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}

// Reusable footer for modal action buttons
export function ModalFooter({ children }) {
  return <div className={styles.footer}>{children}</div>;
}