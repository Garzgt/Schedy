import styles from './SubjectTypeTag.module.css';

const TYPE_CONFIG = {
  lecture_only: { label: 'Lecture', color: '#3b82f6', bg: '#eff6ff' },
  lecture_lab: { label: 'Lec + Lab', color: '#8b5cf6', bg: '#f5f3ff' },
  pe: { label: 'PE', color: '#16a34a', bg: '#f0fdf4' },
  practicum: { label: 'Practicum', color: '#f59e0b', bg: '#fffbeb' },
  ojt: { label: 'OJT', color: '#f97316', bg: '#fff7ed' },
  internship: { label: 'Internship', color: '#ec4899', bg: '#fdf2f8' },
  field_study: { label: 'Field Study', color: '#06b6d4', bg: '#ecfeff' },
  nstp: { label: 'NSTP', color: '#64748b', bg: '#f1f5f9' }, // ← ADDED
};

export default function SubjectTypeTag({ type }) {
  const config = TYPE_CONFIG[type] || { label: type, color: '#6b7280', bg: '#f3f4f6' };

  return (
    <span
      className={styles.tag}
      style={{
        color: config.color,
        background: config.bg,
        border: `1px solid ${config.color}30`
      }}
    >
      {config.label}
    </span>
  );
}