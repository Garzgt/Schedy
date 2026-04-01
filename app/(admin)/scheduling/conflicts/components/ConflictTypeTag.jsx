// app/(admin)/scheduling/conflicts/components/ConflictTypeTag.jsx
'use client';

import styles from './ConflictTypeTag.module.css';

export default function ConflictTypeTag({ type }) {
  const typeConfig = {
    teacher_conflict: {
      label: 'Teacher Conflict',
      color: '#ef4444',
      bg: '#fee2e2',
    },
    room_conflict: {
      label: 'Room Conflict',
      color: '#dc2626',
      bg: '#fecaca',
    },
    section_conflict: {
      label: 'Section Conflict',
      color: '#f97316',
      bg: '#fed7aa',
    },
    venue_mismatch: {
      label: 'Venue Mismatch',
      color: '#f59e0b',
      bg: '#fef3c7',
    },
    invalid_assignment: {
      label: 'Invalid Assignment',
      color: '#8b5cf6',
      bg: '#ede9fe',
    },
    saturday_restriction: {
      label: 'Saturday Restriction',
      color: '#6366f1',
      bg: '#e0e7ff',
    },
  };

  const config = typeConfig[type] || {
    label: type || 'Unknown',
    color: '#64748b',
    bg: '#f1f5f9',
  };

  return (
    <div
      className={styles.tag}
      style={{
        '--tag-color': config.color,
        '--tag-bg': config.bg,
      }}
    >
      {config.label}
    </div>
  );
}