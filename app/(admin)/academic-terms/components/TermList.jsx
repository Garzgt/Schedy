'use client';

import TermStatusBadge from './TermStatusBadge';
import Skeleton from '@/components/ui/Skeleton';
import styles from './TermList.module.css';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatSemester(semester) {
  if (semester === '1st') return '1st Semester';
  if (semester === '2nd') return '2nd Semester';
  return semester;
}

function TermSkeletonCard() {
  return (
    <div className={styles.skeletonCard}>
      <div className="flex flex-col gap-3 flex-1">
        <div className="flex items-center gap-3">
          <Skeleton width="160px" height="18px" />
          <Skeleton width="64px" height="22px" rounded="full" />
        </div>
        <Skeleton width="120px" height="14px" />
        <Skeleton width="100px" height="12px" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton width="80px" height="36px" rounded="md" />
        <Skeleton width="80px" height="36px" rounded="md" />
      </div>
    </div>
  );
}

export default function TermList({ terms, loading, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className={styles.listWrapper}>
        {Array.from({ length: 4 }).map((_, i) => (
          <TermSkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!terms || terms.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIconWrapper}>
          <svg
            className={styles.emptyIcon}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
            />
          </svg>
        </div>
        <p className={styles.emptyTitle}>No Academic Terms Yet</p>
        <p className={styles.emptySubtitle}>
          Add your first academic term to get started.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.listWrapper}>
      {terms.map((term) => (
        <div
          key={term.id}
          className={`${styles.termCard} ${term.status === 'active' ? styles.activeCard : ''}`}
          aria-label={`${term.academic_year} ${formatSemester(term.semester)}`}
        >
          {/* Active indicator bar */}
          {term.status === 'active' && (
            <div className={styles.activeBar} aria-hidden="true" />
          )}

          {/* Top Row: Year + Badge */}
          <div className={styles.termHeader}>
            <div className={styles.termTitleRow}>
              <h3 className={styles.termYear}>A.Y. {term.academic_year}</h3>
              <TermStatusBadge status={term.status} />
            </div>
            <p className={styles.termSemester}>{formatSemester(term.semester)}</p>
          </div>

          {/* Bottom Row: Date + Actions */}
          <div className={styles.termFooter}>
            <div className={styles.termMeta}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className={styles.metaIcon}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className={styles.termDate}>
                Created {formatDate(term.created_at)}
              </span>
              {term.updated_at && term.updated_at !== term.created_at && (
                <span className={styles.updatedDate}>
                  · Updated {formatDate(term.updated_at)}
                </span>
              )}
            </div>

            <div className={styles.termActions}>
              <button
                className={styles.editBtn}
                onClick={() => onEdit(term)}
                aria-label={`Edit ${term.academic_year} ${formatSemester(term.semester)}`}
                type="button"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className={styles.btnIcon}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                  />
                </svg>
                <span>Edit</span>
              </button>

              <button
                className={styles.deleteBtn}
                onClick={() => onDelete(term)}
                aria-label={`Delete ${term.academic_year} ${formatSemester(term.semester)}`}
                type="button"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className={styles.btnIcon}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                  />
                </svg>
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}