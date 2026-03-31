'use client';

import { FiTrash2, FiUser, FiBook, FiTag } from 'react-icons/fi';
import { SkeletonTable } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import styles from './AssignmentList.module.css';

const SUBJECT_TYPE_LABELS = {
  lecture_only: 'Lecture',
  lecture_lab:  'Lec + Lab',
  pe:           'PE',
  practicum:    'Practicum',
  ojt:          'OJT',
  internship:   'Internship',
  field_study:  'Field Study',
  nstp:         'NSTP',
};

const SUBJECT_TYPE_COLORS = {
  lecture_only: { bg: '#dbeafe', color: '#1d4ed8' },
  lecture_lab:  { bg: '#e0e7ff', color: '#4338ca' },
  pe:           { bg: '#dcfce7', color: '#15803d' },
  practicum:    { bg: '#fef3c7', color: '#b45309' },
  ojt:          { bg: '#ffedd5', color: '#c2410c' },
  internship:   { bg: '#fce7f3', color: '#be185d' },
  field_study:  { bg: '#f0fdf4', color: '#166534' },
  nstp:         { bg: '#f1f5f9', color: '#475569' },
};

const PROGRAM_COLORS = {
  BSIT: { bg: '#dbeafe', color: '#1d4ed8' },
  BSBA: { bg: '#dcfce7', color: '#15803d' },
  BEED: { bg: '#fef3c7', color: '#b45309' },
  BSHM: { bg: '#fce7f3', color: '#be185d' },
};

const YEAR_LABELS = {
  '1': '1st Year',
  '2': '2nd Year',
  '3': '3rd Year',
  '4': '4th Year',
};

export default function AssignmentList({
  assignments,
  loading,
  onDelete
}) {
  if (loading) {
    return <SkeletonTable rows={8} />;
  }

  if (assignments.length === 0) {
    return (
      <EmptyState
        title="No Assignments Found"
        description="No subject assignments match your filters. Try adjusting them or add a new assignment."
        icon="📋"
      />
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.headerRow}>
              <th className={styles.th}>Teacher</th>
              <th className={styles.th}>Subject</th>
              <th className={styles.th}>Type</th>
              <th className={styles.th}>Program</th>
              <th className={styles.th}>Year / Sem</th>
              <th className={styles.th}>Term</th>
              <th className={styles.th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment, index) => {
              const typeStyle = SUBJECT_TYPE_COLORS[assignment.subject?.subject_type] || { bg: '#f3f4f6', color: '#6b7280' };
              const programStyle = PROGRAM_COLORS[assignment.program_scope] || { bg: '#f3f4f6', color: '#6b7280' };
              const subjectColor = assignment.subject?.color || '#90CAF9';

              return (
                <tr
                  key={assignment.id}
                  className={`${styles.row} ${index % 2 === 0 ? styles.rowEven : styles.rowOdd}`}
                >
                  {/* Teacher */}
                  <td className={styles.td}>
                    <div className={styles.teacherCell}>
                      {assignment.teacher?.avatar_url ? (
                        <img
                          src={assignment.teacher.avatar_url}
                          alt={assignment.teacher.name}
                          className={styles.teacherAvatar}
                        />
                      ) : (
                        <div className={styles.teacherAvatarPlaceholder}>
                          <FiUser size={14} />
                        </div>
                      )}
                      <div className={styles.teacherInfo}>
                        <span className={styles.teacherName}>
                          {assignment.teacher?.name}
                        </span>
                        <span className={styles.teacherType}>
                          {assignment.teacher?.employment_type === 'full_time'
                            ? 'Full-time'
                            : 'Part-time'}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Subject */}
                  <td className={styles.td}>
                    <div className={styles.subjectCell}>
                      <div
                        className={styles.subjectColorBar}
                        style={{ background: subjectColor }}
                      />
                      <div className={styles.subjectInfo}>
                        <span className={styles.subjectCode}>
                          {assignment.subject?.subject_code}
                        </span>
                        <span className={styles.subjectTitle}>
                          {assignment.subject?.title}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Type */}
                  <td className={styles.td}>
                    <span
                      className={styles.typeBadge}
                      style={{
                        background: typeStyle.bg,
                        color: typeStyle.color
                      }}
                    >
                      {SUBJECT_TYPE_LABELS[assignment.subject?.subject_type] || '—'}
                    </span>
                  </td>

                  {/* Program */}
                  <td className={styles.td}>
                    <span
                      className={styles.programBadge}
                      style={{
                        background: programStyle.bg,
                        color: programStyle.color
                      }}
                    >
                      {assignment.program_scope}
                    </span>
                  </td>

                  {/* Year / Sem */}
                  <td className={styles.td}>
                    <div className={styles.yearSemCell}>
                      <span className={styles.yearLabel}>
                        {YEAR_LABELS[assignment.subject?.year_level] || '—'}
                      </span>
                      <span className={styles.semLabel}>
                        {assignment.subject?.semester} Sem
                      </span>
                    </div>
                  </td>

                  {/* Term */}
                  <td className={styles.td}>
                    <div className={styles.termCell}>
                      <span className={styles.termYear}>
                        {assignment.term?.academic_year}
                      </span>
                      <span className={styles.termSem}>
                        {assignment.term?.semester} Sem
                      </span>
                      {assignment.term?.status === 'active' && (
                        <span className={styles.activeTag}>Active</span>
                      )}
                    </div>
                  </td>

                  {/* Action */}
                  <td className={styles.td}>
                    <button
                      className={styles.deleteBtn}
                      onClick={() => onDelete(assignment)}
                      title="Remove assignment"
                    >
                      <FiTrash2 size={15} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}