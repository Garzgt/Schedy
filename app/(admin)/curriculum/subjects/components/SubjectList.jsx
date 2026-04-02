'use client';

import { FiEdit2, FiTrash2, FiClock, FiMapPin, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import SubjectTypeTag from './SubjectTypeTag';
import styles from './SubjectList.module.css';

const DELIVERY_LABELS = {
  split_lec_lab: 'Split Lec/Lab',
  combined_lec_lab: 'Combined',
  split_lecture_only: 'Split Lecture (1.5h x 2 days)',
  flexible: 'Flexible',
  single_day: 'Single Day',
};

export default function SubjectList({ 
  subjects, 
  onEdit, 
  onDelete,
  currentPage,
  totalPages,
  itemsPerPage,
  totalItems,
  onPageChange,
  onItemsPerPageChange
}) {
  const generatePageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }

    return pages;
  };

  return (
    <>
      <div className={styles.list}>
        {subjects.map((subject, index) => (
          <div
            key={subject.id}
            className={styles.card}
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            {/* Color Strip */}
            <div
              className={styles.colorStrip}
              style={{ background: subject.color || '#90CAF9' }}
            />

            {/* Card Content */}
            <div className={styles.content}>
              {/* Header Row */}
              <div className={styles.header}>
                <div className={styles.headerLeft}>
                  {/* Subject Block Mini Preview */}
                  <div
                    className={styles.miniBlock}
                    style={{
                      background: subject.color || '#90CAF9',
                      color: subject.text_color || '#000000'
                    }}
                  >
                    {subject.subject_code}
                  </div>

                  <div className={styles.titleGroup}>
                    <h3 className={styles.title}>{subject.title}</h3>
                    <p className={styles.version}>
                      {subject.curriculum_version?.program?.code} •{' '}
                      {subject.curriculum_version?.curriculum_name}
                    </p>
                  </div>
                </div>

                <div className={styles.headerRight}>
                  <SubjectTypeTag type={subject.subject_type} />
                </div>
              </div>

              {/* Meta Row */}
              <div className={styles.metaRow}>
                <div className={styles.metaBadge}>
                  Year {subject.year_level} • {subject.semester} Sem
                </div>

                <div className={styles.metaBadge}>
                  {subject.lec_units > 0 && `${subject.lec_units} Lec`}
                  {subject.lec_units > 0 && subject.lab_units > 0 && ' + '}
                  {subject.lab_units > 0 && `${subject.lab_units} Lab`}
                  {' '}= {subject.credit_units} units
                </div>

                <div className={styles.metaBadge}>
                  {DELIVERY_LABELS[subject.delivery_pattern] || subject.delivery_pattern}
                </div>

                {subject.required_venue_type && (
                  <div className={styles.metaBadge}>
                    <FiMapPin size={11} />
                    {subject.required_venue_type}
                    {subject.required_venue_subtype && ` / ${subject.required_venue_subtype}`}
                  </div>
                )}

                {subject.duration_override_hours && (
                  <div className={styles.metaBadge}>
                    <FiClock size={11} />
                    {subject.duration_override_hours}h
                  </div>
                )}
              </div>

              {/* Prerequisites */}
              {subject.prerequisites && subject.prerequisites.length > 0 && (
                <div className={styles.prereqRow}>
                  <span className={styles.prereqLabel}>Prereqs:</span>
                  {subject.prerequisites.map((p) => (
                    <span key={p.id} className={styles.prereqTag}>
                      {p.prerequisite?.subject_code}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className={styles.actions}>
              <button
                className={`${styles.actionBtn} ${styles.editBtn}`}
                onClick={() => onEdit(subject)}
              >
                <FiEdit2 size={14} />
              </button>
              <button
                className={`${styles.actionBtn} ${styles.deleteBtn}`}
                onClick={() => onDelete(subject)}
              >
                <FiTrash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <div className={styles.paginationLeft}>
            <span className={styles.perPageLabel}>Show:</span>
            <select
              className={styles.perPageSelect}
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className={styles.perPageLabel}>per page</span>
          </div>

          <div className={styles.paginationCenter}>
            <button
              className={styles.pageBtn}
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <FiChevronLeft />
            </button>

            {generatePageNumbers().map((page, index) => (
              page === '...' ? (
                <span key={`ellipsis-${index}`} className={styles.pageEllipsis}>
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  className={`${styles.pageBtn} ${currentPage === page ? styles.activePage : ''}`}
                  onClick={() => onPageChange(page)}
                >
                  {page}
                </button>
              )
            ))}

            <button
              className={styles.pageBtn}
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <FiChevronRight />
            </button>
          </div>

          <div className={styles.paginationRight}>
            Page {currentPage} of {totalPages}
          </div>
        </div>
      )}
    </>
  );
}