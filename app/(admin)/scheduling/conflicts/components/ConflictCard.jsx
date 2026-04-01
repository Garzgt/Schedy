// app/(admin)/scheduling/conflicts/components/ConflictCard.jsx
'use client';

import { useState } from 'react';
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiUser,
  FiMapPin,
  FiBook,
} from 'react-icons/fi';
import ConflictTypeTag from './ConflictTypeTag';
import Button from '@/components/ui/Button';
import { markConflictResolved } from '../services/conflictService';
import styles from './ConflictCard.module.css';

export default function ConflictCard({ conflict, index, onRefresh, addToast }) {
  const [loading, setLoading] = useState(false);

  const handleResolve = async () => {
    try {
      setLoading(true);
      const { error } = await markConflictResolved(conflict.id);
      if (error) throw new Error(error);
      addToast('Conflict marked as resolved.', 'success');
      onRefresh();
    } catch (err) {
      console.error('[ConflictCard] Error:', err);
      addToast('Failed to resolve conflict.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const isResolved = conflict.is_resolved;

  return (
    <div
      className={`${styles.card} ${isResolved ? styles.resolved : ''}`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.iconWrapper}>
          {isResolved ? (
            <FiCheckCircle className={styles.icon} />
          ) : (
            <FiAlertTriangle className={styles.icon} />
          )}
        </div>

        <div className={styles.headerContent}>
          <ConflictTypeTag type={conflict.conflict_type} />
          {isResolved && (
            <div className={styles.resolvedBadge}>
              <FiCheckCircle />
              Resolved
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <div className={styles.description}>{conflict.description}</div>

      {/* Entry Details */}
      {conflict.entry_a && (
        <div className={styles.entryBox}>
          <h4 className={styles.entryTitle}>Entry A</h4>
          <div className={styles.entryDetails}>
            <div className={styles.detail}>
              <FiBook className={styles.detailIcon} />
              <span>
                {conflict.entry_a.subjects?.subject_code || 'Unknown'} -{' '}
                {conflict.entry_a.subjects?.title || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiUser className={styles.detailIcon} />
              <span>
                Section: {conflict.entry_a.sections?.section_name || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiUser className={styles.detailIcon} />
              <span>
                Teacher: {conflict.entry_a.teachers?.name || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiMapPin className={styles.detailIcon} />
              <span>Venue: {conflict.entry_a.venues?.name || 'N/A'}</span>
            </div>
            <div className={styles.detail}>
              <FiClock className={styles.detailIcon} />
              <span>
                {conflict.entry_a.day} • {conflict.entry_a.start_time} -{' '}
                {conflict.entry_a.end_time}
              </span>
            </div>
          </div>
        </div>
      )}

      {conflict.entry_b && (
        <div className={styles.entryBox}>
          <h4 className={styles.entryTitle}>Entry B</h4>
          <div className={styles.entryDetails}>
            <div className={styles.detail}>
              <FiBook className={styles.detailIcon} />
              <span>
                {conflict.entry_b.subjects?.subject_code || 'Unknown'} -{' '}
                {conflict.entry_b.subjects?.title || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiUser className={styles.detailIcon} />
              <span>
                Section: {conflict.entry_b.sections?.section_name || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiUser className={styles.detailIcon} />
              <span>
                Teacher: {conflict.entry_b.teachers?.name || 'N/A'}
              </span>
            </div>
            <div className={styles.detail}>
              <FiMapPin className={styles.detailIcon} />
              <span>Venue: {conflict.entry_b.venues?.name || 'N/A'}</span>
            </div>
            <div className={styles.detail}>
              <FiClock className={styles.detailIcon} />
              <span>
                {conflict.entry_b.day} • {conflict.entry_b.start_time} -{' '}
                {conflict.entry_b.end_time}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      {!isResolved && (
        <div className={styles.footer}>
          <Button
            variant="primary"
            size="sm"
            onClick={handleResolve}
            loading={loading}
            icon={<FiCheckCircle />}
          >
            Mark as Resolved
          </Button>
        </div>
      )}

      {isResolved && conflict.resolved_at && (
        <div className={styles.resolvedInfo}>
          Resolved on {new Date(conflict.resolved_at).toLocaleString()}
        </div>
      )}
    </div>
  );
}