'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { FiAlertTriangle, FiTrash2, FiX, FiLock, FiShield } from 'react-icons/fi';
import styles from './DeleteTermDialog.module.css';

export default function DeleteTermDialog({
  isOpen,
  onClose,
  onConfirm,
  term,
  references,
  loading,
  refsLoading
}) {
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const hasReferences = references && references.total > 0;
  const canConfirm = confirmText.toUpperCase() === 'DELETE' && password.length >= 6;

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      setPassword('');
      setShowPassword(false);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (canConfirm) {
      onConfirm(true, password); // force delete with password
    }
  };

  const handleSimpleDelete = () => {
    onConfirm(false, null); // normal delete
  };

  const formatSemester = (sem) => {
    if (sem === '1st') return '1st Semester';
    if (sem === '2nd') return '2nd Semester';
    return sem;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        hasReferences
          ? '🔒 Secure Delete Required'
          : 'Delete Academic Term'
      }
      size="md"
    >
      <div className={styles.container}>

        {/* Term Info */}
        <div className={styles.termInfo}>
          <div className={`${styles.termIcon} ${hasReferences ? styles.danger : ''}`}>
            {hasReferences ? <FiShield size={28} /> : <FiAlertTriangle size={28} />}
          </div>
          <div className={styles.termDetails}>
            <span className={styles.termLabel}>Academic Term:</span>
            <span className={styles.termName}>
              A.Y. {term?.academic_year} — {formatSemester(term?.semester)}
            </span>
            {term?.status === 'active' && (
              <span className={styles.activeBadge}>Currently Active</span>
            )}
          </div>
        </div>

        {refsLoading ? (
          <div className={styles.loadingBox}>
            <div className={styles.spinner} />
            <span>Checking related records...</span>
          </div>
        ) : hasReferences ? (
          <>
            {/* Critical Warning */}
            <div className={styles.criticalWarning}>
              <div className={styles.warningHeader}>
                <FiAlertTriangle size={20} />
                <span>⚠️ CRITICAL: This term has linked data</span>
              </div>
              <p className={styles.warningText}>
                Deleting this academic term will <strong>permanently remove ALL</strong> the 
                following records. This action is <strong>irreversible</strong> and requires 
                admin password verification.
              </p>
            </div>

            {/* References List */}
            <div className={styles.referencesList}>
              <p className={styles.referencesTitle}>📋 Records that will be deleted:</p>
              
              {references.sections > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>🎓</span>
                  <span className={styles.referenceText}>
                    <strong>{references.sections}</strong> section{references.sections !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              {references.schedules > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>📅</span>
                  <span className={styles.referenceText}>
                    <strong>{references.schedules}</strong> schedule entr{references.schedules !== 1 ? 'ies' : 'y'}
                  </span>
                </div>
              )}
              
              {references.assignments > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>👨‍🏫</span>
                  <span className={styles.referenceText}>
                    <strong>{references.assignments}</strong> teacher assignment{references.assignments !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              {references.conflicts > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>⚠️</span>
                  <span className={styles.referenceText}>
                    <strong>{references.conflicts}</strong> conflict log{references.conflicts !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              {references.logs > 0 && (
                <div className={styles.referenceItem}>
                  <span className={styles.referenceIcon}>📝</span>
                  <span className={styles.referenceText}>
                    <strong>{references.logs}</strong> generation log{references.logs !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              <div className={styles.referenceDivider} />
              
              <div className={`${styles.referenceItem} ${styles.referenceTotal}`}>
                <span className={styles.referenceIcon}>💀</span>
                <span className={styles.referenceText}>
                  <strong>{references.total}</strong> total record{references.total !== 1 ? 's' : ''} will be permanently deleted
                </span>
              </div>
            </div>

            {/* Security Section */}
            <div className={styles.securitySection}>
              <div className={styles.securityHeader}>
                <FiLock size={16} />
                <span>Security Verification</span>
              </div>

              {/* Admin Password */}
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>
                  Admin Password <span className={styles.required}>*</span>
                </label>
                <div className={styles.passwordWrapper}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={styles.passwordInput}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your admin password"
                    disabled={loading}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className={styles.togglePassword}
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              {/* Type DELETE */}
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>
                  Type <strong className={styles.deleteWord}>DELETE</strong> to confirm
                  <span className={styles.required}>*</span>
                </label>
                <input
                  type="text"
                  className={`${styles.confirmInput} ${
                    confirmText && confirmText.toUpperCase() === 'DELETE'
                      ? styles.confirmInputValid
                      : ''
                  }`}
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type DELETE here"
                  disabled={loading}
                  autoComplete="off"
                />
              </div>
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
                <FiTrash2 /> Force Delete Everything
              </Button>
            </ModalFooter>
          </>
        ) : (
          <>
            {/* Simple Delete (No References) */}
            <div className={styles.simpleMessage}>
              <p>Are you sure you want to delete this academic term?</p>
              <p className={styles.simpleHint}>
                This term has no linked records and can be safely deleted.
              </p>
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
                <FiTrash2 /> Delete Term
              </Button>
            </ModalFooter>
          </>
        )}
      </div>
    </Modal>
  );
}