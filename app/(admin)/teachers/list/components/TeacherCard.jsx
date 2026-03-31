'use client';

import { FiEdit2, FiTrash2, FiUser, FiCalendar, FiBookOpen } from 'react-icons/fi';
import styles from './TeacherCard.module.css';

export default function TeacherCard({ teacher, onEdit, onDelete }) {
  const isFullTime = teacher.employment_type === 'full_time';
  const isActive = teacher.status === 'active';

  return (
    <div className={styles.card}>

      {/* Top Banner */}
      <div className={`${styles.cardBanner} ${!isActive ? styles.cardBannerInactive : ''}`} />

      {/* Avatar */}
      <div className={styles.avatarSection}>
        {teacher.avatar_url ? (
          <img
            src={teacher.avatar_url}
            alt={teacher.name}
            className={styles.avatar}
          />
        ) : (
          <div className={styles.avatarPlaceholder}>
            <FiUser size={36} />
          </div>
        )}
        <div className={styles.statusIndicator}>
          <span className={`${styles.statusDot} ${isActive ? styles.active : styles.inactive}`} />
        </div>
      </div>

      {/* Info */}
      <div className={styles.info}>
        <h3 className={styles.name}>{teacher.name}</h3>

        <div className={styles.badges}>
          <span className={`${styles.badge} ${isFullTime ? styles.fullTime : styles.partTime}`}>
            {isFullTime ? '● Full-time' : '● Part-time'}
          </span>
          <span className={`${styles.badge} ${styles.statusBadge} ${isActive ? styles.activeBadge : styles.inactiveBadge}`}>
            {isActive ? '● Active' : '● Inactive'}
          </span>
        </div>
      </div>

      {/* Detail Stats */}
      <div className={styles.details}>
        <div className={styles.detailItem}>
          <div className={styles.detailIcon}>
            <FiCalendar size={16} />
          </div>
          <span className={styles.detailValue}>{teacher.max_teaching_days}</span>
          <span className={styles.detailLabel}>Days / Week</span>
        </div>
        <div className={styles.detailItem}>
          <div className={styles.detailIcon}>
            <FiBookOpen size={16} />
          </div>
          <span className={styles.detailValue}>{teacher.max_load_units}</span>
          <span className={styles.detailLabel}>Max Units</span>
        </div>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <button
          className={`${styles.actionBtn} ${styles.editBtn}`}
          onClick={() => onEdit(teacher)}
          title="Edit teacher"
        >
          <FiEdit2 size={15} />
          Edit
        </button>
        <button
          className={`${styles.actionBtn} ${styles.deleteBtn}`}
          onClick={() => onDelete(teacher)}
          title="Delete teacher"
        >
          <FiTrash2 size={15} />
          Delete
        </button>
      </div>

    </div>
  );
}