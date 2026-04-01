// app/(admin)/scheduling/manage/components/ScheduleBlock.jsx
'use client';

import { FiEdit3, FiTrash2 } from 'react-icons/fi';
import styles from './ScheduleBlock.module.css';

export default function ScheduleBlock({ entry, onEdit, onDelete }) {
  const subjectColor = entry.subject?.color || '#64748b';
  const textColor = entry.subject?.text_color || '#ffffff';

  return (
    <div
      className={styles.block}
      style={{
        background: subjectColor,
        color: textColor,
        borderLeft: `4px solid ${adjustBrightness(subjectColor, -20)}`,
      }}
    >
      <div className={styles.header}>
        <div className={styles.subjectCode}>
          {entry.subject?.subject_code || 'Unknown'}
        </div>
        <div className={styles.sessionPart}>
          {formatSessionPart(entry.session_part)}
        </div>
      </div>

      <div className={styles.time}>
        {entry.start_time} - {entry.end_time}
      </div>

      <div className={styles.info}>
        <div className={styles.infoItem}>
          📚 {entry.section?.section_name || 'N/A'}
        </div>
        <div className={styles.infoItem}>
          👤 {entry.teacher?.name || 'N/A'}
        </div>
        <div className={styles.infoItem}>
          📍 {entry.venue?.name || 'N/A'}
        </div>
      </div>

      <div className={styles.actions}>
        <button
          className={styles.editButton}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(entry);
          }}
          title="Edit"
        >
          <FiEdit3 />
        </button>
        <button
          className={styles.deleteButton}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(entry);
          }}
          title="Delete"
        >
          <FiTrash2 />
        </button>
      </div>
    </div>
  );
}

function formatSessionPart(part) {
  const labels = {
    lecture: 'LEC',
    lab: 'LAB',
    combined: 'COMBINED',
    ojt: 'OJT',
    practicum: 'PRACTICUM',
    internship: 'INTERNSHIP',
    field_study: 'FIELD STUDY',
  };
  return labels[part] || part?.toUpperCase() || '';
}

function adjustBrightness(hex, percent) {
  // Simple brightness adjustment
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  return (
    '#' +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
}