'use client';

import { FiEdit2, FiTrash2, FiUser, FiClock } from 'react-icons/fi';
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
  loading,
  onEdit,
  onDelete,
  selectedTeacherId
}) {
  if (loading) {
    return <SkeletonTable rows={6} />;
  }

  if (availability.length === 0) {
    return (
      <EmptyState
        title="No Availability Set"
        description={
          selectedTeacherId
            ? 'No availability records found for this teacher.'
            : 'Select a teacher to view their availability, or add a new record.'
        }
        icon="📅"
      />
    );
  }

  // Group by teacher
  const grouped = {};
  availability.forEach((record) => {
    const teacherId = record.teacher_id;
    if (!grouped[teacherId]) {
      grouped[teacherId] = {
        teacher: record.teacher,
        records: {}
      };
    }
    grouped[teacherId].records[record.day] = record;
  });

  return (
    <div className={styles.container}>
      {Object.entries(grouped).map(([teacherId, { teacher, records }]) => (
        <div key={teacherId} className={styles.teacherBlock}>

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
                {Object.keys(records).length} / 6 days set
              </span>
            </div>
          </div>

          {/* Days Grid */}
          <div className={styles.daysGrid}>
            {DAYS.map((day) => {
              const record = records[day];
              const colors = DAY_COLORS[day];
              const isSaturday = day === 'Saturday';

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
                    {isSaturday && (
                      <span className={styles.saturdayTag}>NSTP</span>
                    )}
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
                      <span>Not set</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}