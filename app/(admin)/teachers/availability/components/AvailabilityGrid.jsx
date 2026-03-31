'use client';

import { FiEdit2, FiTrash2, FiUser, FiClock, FiPlus, FiZap } from 'react-icons/fi';
import { SkeletonTable } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import styles from './AvailabilityGrid.module.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DAY_SHORT = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat'
};

const DAY_COLORS = {
  Monday:    { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  Tuesday:   { bg: '#f0fdf4', border: '#bbf7d0', text: '#15803d' },
  Wednesday: { bg: '#fefce8', border: '#fde68a', text: '#b45309' },
  Thursday:  { bg: '#fdf4ff', border: '#e9d5ff', text: '#7e22ce' },
  Friday:    { bg: '#fff7ed', border: '#fed7aa', text: '#c2410c' },
  Saturday:  { bg: '#fef2f2', border: '#fecaca', text: '#dc2626' }
};

function formatTime(timeStr) {
  if (!timeStr) return '--';
  const [hourStr, minStr] = timeStr.split(':');
  let hour = parseInt(hourStr);
  const min = minStr || '00';
  const ampm = hour >= 12 ? 'PM' : 'AM';
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return `${String(hour).padStart(2, '0')}:${min} ${ampm}`;
}

function computeDuration(start, end) {
  if (!start || !end) return '';
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const totalMins = (eh * 60 + em) - (sh * 60 + sm);
  if (totalMins <= 0) return '';
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export default function AvailabilityGrid({
  availability,
  teachers,
  loading,
  onEdit,
  onDelete,
  onAdd,
  onBulkAdd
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

  // Group availability by teacher
  const availabilityByTeacher = {};
  availability.forEach((record) => {
    const teacherId = record.teacher_id;
    if (!availabilityByTeacher[teacherId]) {
      availabilityByTeacher[teacherId] = {};
    }
    availabilityByTeacher[teacherId][record.day] = record;
  });

  return (
    <div className={styles.container}>
      {teachers.map((teacher) => {
        const records = availabilityByTeacher[teacher.id] || {};
        const dayCount = Object.keys(records).length;
        const existingDays = Object.keys(records);
        const remainingSlots = teacher.max_teaching_days - dayCount;
        const hasEmptySlots = remainingSlots > 0;

        return (
          <div key={teacher.id} className={styles.teacherBlock}>

            {/* Teacher Header */}
            <div className={styles.teacherHeader}>
              <div className={styles.teacherAvatar}>
                {teacher?.avatar_url ? (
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
                <span className={styles.teacherName}>{teacher?.name}</span>
                <span className={styles.teacherType}>
                  {teacher?.employment_type === 'full_time' ? 'Full-time' : 'Part-time'}
                </span>
              </div>
              <div className={styles.teacherStats}>
                <span className={styles.statChip}>
                  <FiClock size={12} />
                  {dayCount} / {teacher.max_teaching_days} days set
                </span>

                {/* ⚡ Bulk Fill Button */}
                {hasEmptySlots && (
                  <button
                    className={styles.bulkFillBtn}
                    onClick={() => onBulkAdd(teacher, existingDays)}
                    title={`Fill ${remainingSlots} remaining day${remainingSlots !== 1 ? 's' : ''}`}
                  >
                    <FiZap size={13} />
                    Fill {remainingSlots} Day{remainingSlots !== 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>

            {/* Days Grid */}
            <div className={styles.daysGrid}>
              {DAYS.map((day) => {
                const record = records[day];
                const colors = DAY_COLORS[day];
                const canAdd = dayCount < teacher.max_teaching_days;

                return (
                  <div
                    key={day}
                    className={`${styles.dayCard} ${!record ? styles.dayCardEmpty : ''}`}
                    style={record ? {
                      background: colors.bg,
                      borderColor: colors.border
                    } : {}}
                  >
                    {/* Day Label */}
                    <div
                      className={styles.dayLabel}
                      style={record ? { color: colors.text } : {}}
                    >
                      <span className={styles.dayShort}>{DAY_SHORT[day]}</span>
                      <span className={styles.dayFull}>{day}</span>
                    </div>

                    {record ? (
                      <>
                        {/* Time Info */}
                        <div className={styles.timeInfo}>
                          <span className={styles.timeRange}>
                            {formatTime(record.start_time)} — {formatTime(record.end_time)}
                          </span>
                          <span
                            className={styles.duration}
                            style={{ color: colors.text }}
                          >
                            {computeDuration(record.start_time, record.end_time)}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className={styles.dayActions}>
                          <button
                            className={styles.editBtn}
                            onClick={() => onEdit(record)}
                            title="Edit availability"
                          >
                            <FiEdit2 size={13} />
                          </button>
                          <button
                            className={styles.deleteBtn}
                            onClick={() => onDelete(record)}
                            title="Remove availability"
                          >
                            <FiTrash2 size={13} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className={styles.emptyDay}>
                        {canAdd ? (
                          <button
                            className={styles.addBtn}
                            onClick={() => onAdd(teacher.id, day)}
                            title={`Add ${day} availability for ${teacher.name}`}
                          >
                            <FiPlus size={16} />
                            <span>Add</span>
                          </button>
                        ) : (
                          <span className={styles.limitReached}>
                            Limit reached
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}