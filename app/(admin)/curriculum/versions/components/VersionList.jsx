'use client';

import { FiEdit2, FiTrash2, FiBookOpen, FiCalendar, FiCode } from 'react-icons/fi';
import Button from '@/components/ui/Button';
import styles from './VersionList.module.css';

const programColors = {
  BSIT: { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', badge: '#2563eb' },
  BSBA: { bg: '#fefce8', border: '#fde68a', text: '#92400e', badge: '#d97706' },
  BEED: { bg: '#f0fdf4', border: '#bbf7d0', text: '#14532d', badge: '#16a34a' },
  BSHM: { bg: '#fdf4ff', border: '#e9d5ff', text: '#581c87', badge: '#9333ea' },
};

const programIcons = {
  BSIT: '💻',
  BSBA: '💼',
  BEED: '📚',
  BSHM: '🏨',
};

export default function VersionList({ versions, onEdit, onDelete }) {
  return (
    <div className={styles.list}>
      {versions.map((version, index) => {
        const code = version.program?.code || 'BSIT';
        const colors = programColors[code] || programColors.BSIT;
        const icon = programIcons[code] || '🎓';

        return (
          <div
            key={version.id}
            className={styles.card}
            style={{ animationDelay: `${index * 0.07}s` }}
          >
            {/* Top Color Bar */}
            <div
              className={styles.topBar}
              style={{ background: `linear-gradient(90deg, ${colors.badge}, ${colors.badge}cc)` }}
            />

            {/* Card Header */}
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <div
                  className={styles.programIcon}
                  style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
                >
                  {icon}
                </div>
                <div
                  className={styles.programBadge}
                  style={{
                    background: colors.bg,
                    border: `1px solid ${colors.border}`,
                    color: colors.badge
                  }}
                >
                  {code}
                </div>
              </div>

              <div className={styles.headerRight}>
                {version.is_active ? (
                  <div className={styles.activeBadge}>
                    <span className={styles.pulseDot} />
                    Active
                  </div>
                ) : (
                  <div className={styles.inactiveBadge}>
                    Inactive
                  </div>
                )}
              </div>
            </div>

            {/* Card Body */}
            <div className={styles.body}>
              <h3 className={styles.name}>{version.curriculum_name}</h3>
              <p className={styles.programName}>{version.program?.name}</p>

              <div className={styles.metaList}>
                <div className={styles.metaItem}>
                  <div className={styles.metaIcon}>
                    <FiCode size={13} />
                  </div>
                  <div className={styles.metaContent}>
                    <span className={styles.metaLabel}>Version Code</span>
                    <span className={styles.metaValue}>{version.version_code}</span>
                  </div>
                </div>

                <div className={styles.metaItem}>
                  <div className={styles.metaIcon}>
                    <FiCalendar size={13} />
                  </div>
                  <div className={styles.metaContent}>
                    <span className={styles.metaLabel}>Effective Year</span>
                    <span className={styles.metaValue}>{version.effective_year}</span>
                  </div>
                </div>

                <div className={styles.metaItem}>
                  <div className={styles.metaIcon}>
                    <FiBookOpen size={13} />
                  </div>
                  <div className={styles.metaContent}>
                    <span className={styles.metaLabel}>Program</span>
                    <span className={styles.metaValue}>{version.program?.name}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Footer */}
            <div className={styles.footer}>
              <button
                className={`${styles.actionBtn} ${styles.editBtn}`}
                onClick={() => onEdit(version)}
              >
                <FiEdit2 size={14} />
                <span>Edit</span>
              </button>
              <button
                className={`${styles.actionBtn} ${styles.deleteBtn}`}
                onClick={() => onDelete(version)}
              >
                <FiTrash2 size={14} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}