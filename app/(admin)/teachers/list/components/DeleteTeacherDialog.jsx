'use client';

import { useState } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { FiAlertTriangle, FiTrash2, FiX } from 'react-icons/fi';
import styles from './DeleteTeacherDialog.module.css';

export default function DeleteTeacherDialog({
  isOpen,
  onClose,
  onConfirm,
  teacher,
  references,
  loading
}) {
  const [confirmText, setConfirmText] = useState('');
  const hasReferences = references && references.total > 0;
  const canConfirm = confirmText.toUpperCase() === 'DELETE';

  const handleConfirm = () => {
    if (canConfirm) {
      onConfirm(true); // force delete
    }
  };

  const handleSimpleDelete = () => {
    onConfirm(false); // normal delete
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={hasReferences ? '⚠️ Warning: Cannot Delete Teacher' : 'Delete Teacher'}
      size="md"
    >
      <div className={styles.container}>

        {/* Teacher Info */}
        <div className={styles.teacherInfo}>
          <div className={styles.teacherIcon}>
            <FiAlertTriangle size={32} />
          </div>
          <div className={styles.teacherDetails}>
            <span className={styles.teacherLabel}>Teacher:</span>
            <span className={styles.teacherName}>{teacher?.name || 'Unknown'}</span>
          </div>
        </div>

        {hasReferences ? (
          <>
            {/* Warning Message */}
            <div className={styles.warningBox}>
              <p className={styles.warningTitle}>
                <FiAlertTriangle size={18} />
                This teacher has existing records
              </p>
              <p className={styles.warningText}>
                You must remove these records before deleting the teacher, or use
                <strong> Force Delete</strong> to remove everything at once.
              </p>
            </div>

            {/* References List */}
            <div className={styles.referencesList}>
              <p className={styles.referencesTitle}>Related Records:</p>
              {references.availability > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>📅</span>
                  <span className={styles.referenceText}>
                    <strong>{references.availability}</strong> availability record{references.availability !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              {references.assignments > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>📚</span>
                  <span className={styles.referenceText}>
                    <strong>{references.assignments}</strong> subject assignment{references.assignments !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              {references.schedules > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>📋</span>
                  <span className={styles.referenceText}>
                    <strong>{references.schedules}</strong> schedule entr{references.schedules !== 1 ? 'ies' : 'y'}
                  </span>
                </div>
              )}
              <div className={styles.referenceDivider} />
              <div className={`${styles.referenceItem} ${styles.referenceTotal}`}>
                <span className={styles.referenceIcon}>⚡</span>
                <span className={styles.referenceText}>
                  <strong>{references.total}</strong> total record{references.total !== 1 ? 's' : ''} will be deleted
                </span>
              </div>
            </div>

            {/* Confirmation Input */}
            <div className={styles.confirmSection}>
              <label className={styles.confirmLabel}>
                Type <strong>DELETE</strong> to confirm force deletion:
              </label>
              <input
                type="text"
                className={styles.confirmInput}
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE here"
                disabled={loading}
              />
            </div>

            {/* Footer Actions */}
            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={loading}
              >
                <FiX /> Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleConfirm}
                disabled={!canConfirm || loading}
                loading={loading}
              >
                <FiTrash2 /> Force Delete All
              </Button>
            </ModalFooter>

          </>
        ) : (
          <>
            {/* Simple Delete Confirmation */}
            <div className={styles.simpleMessage}>
              <p>Are you sure you want to delete <strong>{teacher?.name}</strong>?</p>
              <p className={styles.simpleHint}>This action cannot be undone.</p>
            </div>

            <ModalFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={loading}
              >
                <FiX /> Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleSimpleDelete}
                loading={loading}
                disabled={loading}
              >
                <FiTrash2 /> Delete Teacher
              </Button>
            </ModalFooter>
          </>
        )}

      </div>
    </Modal>
  );
}