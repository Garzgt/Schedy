    'use client';

import { useState, useEffect } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { FiAlertTriangle } from 'react-icons/fi';
import styles from './DeleteSubjectDialog.module.css';

export default function DeleteSubjectDialog({
  isOpen,
  onClose,
  onConfirm,
  subject,
  assignments,
  loading
}) {
  const [confirmText, setConfirmText] = useState('');
  const [canDelete, setCanDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmText('');
      setCanDelete(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setCanDelete(confirmText === 'DELETE');
  }, [confirmText]);

  if (!subject) return null;

  const hasAssignments = assignments && assignments.count > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Delete Subject"
      size="md"
    >
      <div className={styles.content}>
        {/* Warning Icon */}
        <div className={styles.warningIcon}>
          <FiAlertTriangle size={48} />
        </div>

        {/* Subject Info */}
        <div className={styles.subjectInfo}>
          <h3>{subject.title}</h3>
          <p className={styles.subjectCode}>{subject.subject_code}</p>
        </div>

        {/* Assignment Warning */}
        {hasAssignments && (
          <div className={styles.warningBox}>
            <div className={styles.warningHeader}>
              <FiAlertTriangle size={20} />
              <span>Teacher Assignments Found</span>
            </div>
            <p className={styles.warningText}>
              This subject is assigned to <strong>{assignments.count}</strong>{' '}
              teacher{assignments.count !== 1 ? 's' : ''}:
            </p>
            <ul className={styles.teacherList}>
              {assignments.teachers.map((teacher, index) => (
                <li key={index}>{teacher}</li>
              ))}
            </ul>
            <p className={styles.warningNote}>
              Deleting this subject will automatically remove all teacher assignments.
            </p>
          </div>
        )}

        {/* No Assignments */}
        {!hasAssignments && (
          <p className={styles.confirmText}>
            Are you sure you want to delete this subject? This action cannot be undone.
          </p>
        )}

        {/* Confirmation Input */}
        <div className={styles.confirmInput}>
          <label>
            Type <strong>DELETE</strong> to confirm:
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
            placeholder="Type DELETE"
            autoFocus
            disabled={loading}
          />
        </div>
      </div>

      {/* Footer */}
      <div className={styles.footer}>
        <Button
          variant="secondary"
          onClick={onClose}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          disabled={!canDelete || loading}
          loading={loading}
        >
          {hasAssignments ? 'Delete Subject & Remove Assignments' : 'Delete Subject'}
        </Button>
      </div>
    </Modal>
  );
}