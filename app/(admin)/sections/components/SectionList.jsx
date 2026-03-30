'use client';

import { FiEdit2, FiTrash2, FiCalendar, FiBook } from 'react-icons/fi';
import styles from './SectionList.module.css';

const PROGRAM_COLORS = {
  BSIT: { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', badge: '#2563eb' },
  BSBA: { bg: '#fefce8', border: '#fde68a', text: '#92400e', badge: '#d97706' },
  BEED: { bg: '#f0fdf4', border: '#bbf7d0', text: '#14532d', badge: '#16a34a' },
  BSHM: { bg: '#fdf4ff', border: '#e9d5ff', text: '#581c87', badge: '#9333ea' },
};

const PROGRAM_ICONS = {
  BSIT: '💻',
  BSBA: '💼',
  BEED: '📚',
  BSHM: '🏨',
};

const YEAR_LABELS = {
  '1': '1st Year',
  '2': '2nd Year',
  '3': '3rd Year',
  '4': '4th Year',
};

export default function SectionList({ sections, onEdit, onDelete }) {
  // Group sections by program
  const grouped = sections.reduce((acc, section) => {
    const code = section.program?.code || 'Other';
    if (!acc[code]) acc[code] = [];
    acc[code].push(section);
    return acc;
  }, {});

  return (
    <div className={styles.container}>
      {Object.entries(grouped).map(([programCode, programSections]) => {
        const colors = PROGRAM_COLORS[programCode] || PROGRAM_COLORS.BSIT;
        const icon = PROGRAM_ICONS[programCode] || '🎓';

        return (
          <div key={programCode} className={styles.programGroup}>
            {/* Program Header */}
            <div
              className={styles.groupHeader}
              style={{
                background: colors.bg,
                border: `1px solid ${colors.border}`
              }}
            >
              <span className={styles.groupIcon}>{icon}</span>
              <span
                className={styles.groupCode}
                style={{ color: colors.badge }}
              >
                {programCode}
              </span>
              <span className={styles.groupCount}>
                {programSections.length} section{programSections.length !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Sections Grid */}
            <div className={styles.grid}>
              {programSections.map((section, index) => (
                <div
                  key={section.id}
                  className={styles.card}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Status indicator top bar */}
                  <div
                    className={styles.statusBar}
                    style={{
                      background: section.status === 'active'
                        ? colors.badge
                        : '#9ca3af'
                    }}
                  />

                  <div className={styles.cardBody}>
                    {/* Section Name */}
                    <div className={styles.nameRow}>
                      <h3 className={styles.sectionName}>
                        {section.section_name}
                      </h3>
                      {section.status === 'active' ? (
                        <span className={styles.activeDot} />
                      ) : (
                        <span className={styles.inactiveDot} />
                      )}
                    </div>

                    {/* Year Level */}
                    <div
                      className={styles.yearBadge}
                      style={{
                        background: colors.bg,
                        border: `1px solid ${colors.border}`,
                        color: colors.badge
                      }}
                    >
                      {YEAR_LABELS[section.year_level] || `Year ${section.year_level}`}
                    </div>

                    {/* Meta Info */}
                    <div className={styles.metaList}>
                      <div className={styles.metaItem}>
                        <FiCalendar size={12} className={styles.metaIcon} />
                        <span className={styles.metaText}>
                          A.Y. {section.term?.academic_year} •{' '}
                          {section.term?.semester} Sem
                        </span>
                      </div>

                      <div className={styles.metaItem}>
                        <FiBook size={12} className={styles.metaIcon} />
                        <span className={styles.metaText}>
                          {section.curriculum_version?.curriculum_name}
                        </span>
                      </div>
                    </div>

                    {/* Saturday Blocked Tag */}
                    {section.saturday_blocked && (
                      <div className={styles.saturdayTag}>
                        🚫 Saturday blocked
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className={styles.actions}>
                    <button
                      className={`${styles.actionBtn} ${styles.editBtn}`}
                      onClick={() => onEdit(section)}
                      title="Edit section"
                    >
                      <FiEdit2 size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      className={`${styles.actionBtn} ${styles.deleteBtn}`}
                      onClick={() => onDelete(section)}
                      title="Delete section"
                    >
                      <FiTrash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}