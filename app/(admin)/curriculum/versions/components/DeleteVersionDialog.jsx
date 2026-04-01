'use client';

import { useState, useEffect } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { FiAlertTriangle } from 'react-icons/fi';
import styles from './DeleteVersionDialog.module.css';

export default function DeleteVersionDialog({
  isOpen,
  onClose,
  onConfirm,
  version,
  subjectCount = 0,
  loading = false
}) {
  const [confirmText, setConfirmText] = useState('');
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    setIsValid(confirmText === 'DELETE');
  }, [confirmText]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmText('');
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (isValid) {
      onConfirm();
    }
  };

  if (!version) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Curriculum Version"
      maxWidth="500px"
    >
      <div className={styles.container}>
        <div className={styles.warningBox}>
          <FiAlertTriangle className={styles.warningIcon} />
          <div className={styles.warningContent}>
            <h4 className={styles.warningTitle}>Warning: This action cannot be undone</h4>
            <p className={styles.warningText}>
              You are about to permanently delete:
            </p>
          </div>
        </div>

        <div className={styles.versionInfo}>
          <div className={styles.infoRow}>
            <span className={styles.label}>Version:</span>
            <span className={styles.value}>{version.curriculum_name}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.label}>Code:</span>
            <span className={styles.value}>{version.version_code}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.label}>Program:</span>
            <span className={styles.value}>{version.program?.name}</span>
          </div>
        </div>

        {subjectCount > 0 && (
          <div className={styles.dangerBox}>
            <p className={styles.dangerText}>
              ⚠️ This will permanently delete <strong>{subjectCount} subject{subjectCount !== 1 ? 's' : ''}</strong> under this curriculum version.
            </p>
            <p className={styles.dangerSubtext}>
              All related data (prerequisites, teacher assignments) will also be removed.
            </p>
          </div>
        )}

        <div className={styles.confirmSection}>
          <label className={styles.confirmLabel}>
            Type <strong>DELETE</strong> to confirm:
          </label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE here"
            autoComplete="off"
            disabled={loading}
          />
          {confirmText && !isValid && (
            <p className={styles.validationError}>
              Please type exactly "DELETE" to proceed
            </p>
          )}
        </div>

        <div className={styles.actions}>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            disabled={!isValid || loading}
            loading={loading}
          >
            {loading ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}