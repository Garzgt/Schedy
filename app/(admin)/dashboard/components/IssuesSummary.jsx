'use client';

import { useRouter } from 'next/navigation';
import styles from './IssuesSummary.module.css';

const conflictLabels = {
  teacher_conflict:    { label: 'Teacher Conflict',   color: 'red'    },
  room_conflict:       { label: 'Room Conflict',       color: 'orange' },
  section_conflict:    { label: 'Section Conflict',    color: 'amber'  },
  venue_mismatch:      { label: 'Venue Mismatch',      color: 'purple' },
  invalid_assignment:  { label: 'Invalid Assignment',  color: 'gray'   },
  saturday_restriction:{ label: 'Saturday Restriction',color: 'blue'   },
};

export default function IssuesSummary({ issues = [] }) {
  const router = useRouter();

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <h2 className={styles.title}>Issues Summary</h2>
        {issues.length > 0 && (
          <span className={styles.badge}>{issues.length}</span>
        )}
      </div>

      <div className={styles.body}>
        {issues.length === 0 ? (
          <div className={styles.allClear}>
            <div className={styles.allClearIcon}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <p className={styles.allClearText}>No issues detected</p>
            <p className={styles.allClearSub}>All schedules are conflict-free</p>
          </div>
        ) : (
          <div className={styles.list}>
            {issues.map((issue) => {
              const meta = conflictLabels[issue.conflict_type] ?? {
                label: issue.conflict_type,
                color: 'gray',
              };
              return (
                <div key={issue.id} className={styles.item}>
                  <div className={`${styles.itemDot} ${styles[`dot_${meta.color}`]}`} />
                  <div className={styles.itemInfo}>
                    <span className={`${styles.itemType} ${styles[`type_${meta.color}`]}`}>
                      {meta.label}
                    </span>
                    <span className={styles.itemDesc}>
                      {issue.description ?? 'No description available'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <button
          className={styles.viewAll}
          onClick={() => router.push('/scheduling/conflicts')}
        >
          View All Conflicts
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}