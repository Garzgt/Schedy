'use client';

import { FiTrash2, FiUser, FiPlus, FiBook } from 'react-icons/fi';
import { SkeletonTable } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import styles from './AssignmentList.module.css';

const SUBJECT_TYPE_LABELS = {
  lecture_only: 'Lecture',
  lecture_lab:  'Lec+Lab',
  pe:           'PE',
  practicum:    'Practicum',
  ojt:          'OJT',
  internship:   'Internship',
  field_study:  'Field Study',
  nstp:         'NSTP',
};

const PROGRAM_COLORS = {
  BSIT: { bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  BSBA: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  BEED: { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  BSHM: { bg: '#fce7f3', color: '#be185d', border: '#f9a8d4' },
};

const YEAR_LABELS = {
  '1': '1st Year',
  '2': '2nd Year',
  '3': '3rd Year',
  '4': '4th Year',
};

export default function AssignmentList({
  assignments,
  teachers,
  loading,
  onDelete,
  onAdd
}) {
  if (loading) {
    return <SkeletonTable rows={6} />;
  }

  if (!teachers || teachers.length === 0) {
    return (
      <EmptyState
        title="No Teachers Found"
        description="No teachers match your current filters. Try adjusting your search or department filter."
        icon="👨‍🏫"
      />
    );
  }

  // Group assignments by teacher_id
  const assignmentsByTeacher = {};
  assignments.forEach((a) => {
    if (!assignmentsByTeacher[a.teacher_id]) {
      assignmentsByTeacher[a.teacher_id] = [];
    }
    assignmentsByTeacher[a.teacher_id].push(a);
  });

  return (
    <div className={styles.container}>
      {teachers.map((teacher) => {
        const teacherAssignments = assignmentsByTeacher[teacher.id] || [];
        const totalSubjects = teacherAssignments.length;

        // Group by program_scope
        const byProgram = {};
        teacherAssignments.forEach((a) => {
          if (!byProgram[a.program_scope]) byProgram[a.program_scope] = [];
          byProgram[a.program_scope].push(a);
        });

        return (
          <div key={teacher.id} className={styles.teacherBlock}>

            {/* Teacher Header */}
            <div className={styles.teacherHeader}>
              <div className={styles.teacherAvatar}>
                {teacher.avatar_url ? (
                  <img
                    src={teacher.avatar_url}
                    alt={teacher.name}
                    className={styles.avatarImg}
                  />
                ) : (
                  <div className={styles.avatarPlaceholder}>
                    <FiUser size={18} />
                  </div>
                )}
              </div>

              <div className={styles.teacherInfo}>
                <span className={styles.teacherName}>{teacher.name}</span>
                <span className={styles.teacherMeta}>
                  {teacher.employment_type === 'full_time'
                    ? 'Full-time'
                    : 'Part-time'}
                  {teacher.departments?.length > 0 && (
                    <span className={styles.deptList}>
                      {' · '}
                      {teacher.departments.join(', ')}
                    </span>
                  )}
                </span>
              </div>

              <div className={styles.teacherStats}>
                <span className={styles.statChip}>
                  <FiBook size={12} />
                  {totalSubjects} subject{totalSubjects !== 1 ? 's' : ''} assigned
                </span>

                {/* Add Subject Button */}
                <button
                  className={styles.addSubjectBtn}
                  onClick={() => onAdd(teacher)}
                  title={`Assign subject to ${teacher.name}`}
                >
                  <FiPlus size={13} />
                  Add Subject
                </button>
              </div>
            </div>

            {/* Subjects Body */}
            <div className={styles.subjectsBody}>
              {totalSubjects === 0 ? (
                <div className={styles.noSubjects}>
                  <span>No subjects assigned yet.</span>
                  <button
                    className={styles.addFirstBtn}
                    onClick={() => onAdd(teacher)}
                  >
                    <FiPlus size={14} />
                    Assign First Subject
                  </button>
                </div>
              ) : (
                Object.entries(byProgram).map(([program, programAssignments]) => {
                  const pColor = PROGRAM_COLORS[program] || {
                    bg: '#f3f4f6',
                    color: '#6b7280',
                    border: '#e5e7eb'
                  };

                  return (
                    <div key={program} className={styles.programGroup}>

                      {/* Program Label */}
                      <div
                        className={styles.programLabel}
                        style={{
                          background: pColor.bg,
                          color: pColor.color,
                          borderColor: pColor.border
                        }}
                      >
                        {program}
                        <span className={styles.programCount}>
                          {programAssignments.length}
                        </span>
                      </div>

                      {/* Subject Chips */}
                      <div className={styles.subjectChips}>
                        {programAssignments.map((assignment) => {
                          const subjectColor =
                            assignment.subject?.color || '#90CAF9';
                          const textColor =
                            assignment.subject?.text_color || '#000000';

                          return (
                            <div
                              key={assignment.id}
                              className={styles.subjectChip}
                              style={{
                                background: subjectColor,
                                borderColor: subjectColor
                              }}
                            >
                              {/* Subject Info */}
                              <div className={styles.chipContent}>
                                <span
                                  className={styles.chipCode}
                                  style={{ color: textColor }}
                                >
                                  {assignment.subject?.subject_code}
                                </span>
                                <span
                                  className={styles.chipTitle}
                                  style={{ color: textColor, opacity: 0.85 }}
                                >
                                  {assignment.subject?.title}
                                </span>
                                <div className={styles.chipMeta}>
                                  <span
                                    className={styles.chipBadge}
                                    style={{ color: textColor, opacity: 0.75 }}
                                  >
                                    {YEAR_LABELS[assignment.subject?.year_level]}
                                  </span>
                                  <span
                                    className={styles.chipBadge}
                                    style={{ color: textColor, opacity: 0.75 }}
                                  >
                                    {assignment.subject?.semester} Sem
                                  </span>
                                  <span
                                    className={styles.chipBadge}
                                    style={{ color: textColor, opacity: 0.75 }}
                                  >
                                    {SUBJECT_TYPE_LABELS[assignment.subject?.subject_type]}
                                  </span>
                                </div>
                              </div>

                              {/* Delete Button */}
                              <button
                                className={styles.chipDeleteBtn}
                                onClick={() => onDelete(assignment)}
                                title="Remove assignment"
                                style={{ color: textColor }}
                              >
                                <FiTrash2 size={12} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}