'use client';

import { FiEdit2, FiTrash2, FiUser, FiCalendar, FiBookOpen } from 'react-icons/fi';
import styles from './TeacherCard.module.css';

// Department color mapping
const DEPARTMENT_COLORS = {
  BSIT: {
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    light: '#dbeafe',
    border: '#bfdbfe',
    text: '#1d4ed8',
    icon: '#3b82f6'
  },
  BSBA: {
    gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
    light: '#d1fae5',
    border: '#a7f3d0',
    text: '#059669',
    icon: '#10b981'
  },
  BEED: {
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    light: '#fef3c7',
    border: '#fde68a',
    text: '#b45309',
    icon: '#f59e0b'
  },
  BSHM: {
    gradient: 'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
    light: '#fce7f3',
    border: '#fbcfe8',
    text: '#be185d',
    icon: '#ec4899'
  },
  MULTI: {
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
    light: '#ede9fe',
    border: '#ddd6fe',
    text: '#6d28d9',
    icon: '#8b5cf6'
  },
  DEFAULT: {
    gradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
    light: '#fee2e2',
    border: '#fecaca',
    text: '#dc2626',
    icon: '#ef4444'
  }
};

function getDepartmentColor(departments) {
  if (!departments || departments.length === 0) {
    return DEPARTMENT_COLORS.DEFAULT;
  }
  if (departments.length > 1) {
    return DEPARTMENT_COLORS.MULTI;
  }
  return DEPARTMENT_COLORS[departments[0]] || DEPARTMENT_COLORS.DEFAULT;
}

export default function TeacherCard({ teacher, onEdit, onDelete }) {
  const isFullTime = teacher.employment_type === 'full_time';
  const isActive = teacher.status === 'active';
  const departments = teacher.departments || [];
  const colors = getDepartmentColor(departments);

  return (
    <div
      className={styles.card}
      style={{ '--card-border-hover': colors.border }}
    >
      {/* Top Banner */}
      <div
        className={styles.cardBanner}
        style={{
          background: isActive ? colors.gradient : 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)'
        }}
      />

      {/* Avatar */}
      <div className={styles.avatarSection}>
        {teacher.avatar_url ? (
          <img
            src={teacher.avatar_url}
            alt={teacher.name}
            className={styles.avatar}
          />
        ) : (
          <div
            className={styles.avatarPlaceholder}
            style={{
              background: `linear-gradient(135deg, ${colors.light}, ${colors.border})`,
              color: colors.icon
            }}
          >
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

        {/* Department Badges */}
        {departments.length > 0 && (
          <div className={styles.departmentBadges}>
            {departments.map((dept) => {
              const deptColor = DEPARTMENT_COLORS[dept] || DEPARTMENT_COLORS.DEFAULT;
              return (
                <span
                  key={dept}
                  className={styles.departmentBadge}
                  style={{
                    background: deptColor.light,
                    color: deptColor.text,
                    borderColor: deptColor.border
                  }}
                >
                  {dept}
                </span>
              );
            })}
          </div>
        )}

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
        <div
          className={styles.detailItem}
          style={{ '--detail-hover-bg': colors.light, '--detail-hover-border': colors.border }}
        >
          <div className={styles.detailIcon} style={{ color: colors.icon }}>
            <FiCalendar size={16} />
          </div>
          <span className={styles.detailValue}>{teacher.max_teaching_days}</span>
          <span className={styles.detailLabel}>Days / Week</span>
        </div>
        <div
          className={styles.detailItem}
          style={{ '--detail-hover-bg': colors.light, '--detail-hover-border': colors.border }}
        >
          <div className={styles.detailIcon} style={{ color: colors.icon }}>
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