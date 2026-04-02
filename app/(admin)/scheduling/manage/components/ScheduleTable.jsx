// app/(admin)/scheduling/manage/components/ScheduleTable.jsx
'use client';

import { useMemo } from 'react';
import { FiEdit3, FiTrash2 } from 'react-icons/fi';
import EmptyState from '@/components/ui/EmptyState';
import styles from './ScheduleTable.module.css';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TIME_SLOTS = [
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00',
];

const TIME_LABELS = [
  '7:00 - 7:30',   '7:30 - 8:00',   '8:00 - 8:30',   '8:30 - 9:00',
  '9:00 - 9:30',   '9:30 - 10:00',  '10:00 - 10:30',  '10:30 - 11:00',
  '11:00 - 11:30',  '11:30 - 12:00',  '12:00 - 12:30',  '12:30 - 1:00',
  '1:00 - 1:30',   '1:30 - 2:00',   '2:00 - 2:30',   '2:30 - 3:00',
  '3:00 - 3:30',   '3:30 - 4:00',   '4:00 - 4:30',   '4:30 - 5:00',
  '5:00 - 5:30',
];

function timeToIndex(time) {
  const idx = TIME_SLOTS.indexOf(time);
  if (idx !== -1) return idx;

  // Handle times like "07:00:00" from DB
  const short = time?.substring(0, 5);
  return TIME_SLOTS.indexOf(short);
}

function getRowSpan(startTime, endTime) {
  const startIdx = timeToIndex(startTime);
  const endIdx = timeToIndex(endTime);
  if (startIdx === -1 || endIdx === -1) return 1;
  return endIdx - startIdx;
}

function formatSessionPart(part) {
  const labels = {
    lecture: 'Lec',
    lab: 'Lab',
    combined: 'Combined',
    ojt: 'OJT',
    practicum: 'Practicum',
    internship: 'Internship',
    field_study: 'Field Study',
  };
  return labels[part] || '';
}

function adjustBrightness(hex, percent) {
  if (!hex) return '#000000';
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
}

export default function ScheduleTable({
  entries,
  sectionName,
  showSection = false,
  extraSubjects = [],
  onEdit,
  onDelete,
}) {
  // Build a grid map: gridMap[timeIndex][dayIndex] = entry | null | 'spanned'
  const gridMap = useMemo(() => {
    const map = {};

    // Initialize all cells as null
    TIME_SLOTS.forEach((_, rowIdx) => {
      map[rowIdx] = {};
      DAYS.forEach((_, colIdx) => {
        map[rowIdx][colIdx] = null;
      });
    });

    // Place entries
    entries.forEach((entry) => {
      const dayIdx = DAYS.indexOf(entry.day);
      if (dayIdx === -1) return;

      const startIdx = timeToIndex(entry.start_time);
      const span = getRowSpan(entry.start_time, entry.end_time);

      if (startIdx === -1) return;

      // Place entry at start position
      map[startIdx][dayIdx] = { entry, span };

      // Mark spanned cells
      for (let i = 1; i < span; i++) {
        if (map[startIdx + i]) {
          map[startIdx + i][dayIdx] = 'spanned';
        }
      }
    });

    return map;
  }, [entries]);

  if (!entries || entries.length === 0) {
    return (
      <EmptyState
        title="No Schedule Entries"
        message="No schedule entries found. Try adjusting your filters or generate a new schedule."
      />
    );
  }

  return (
    <div className={styles.container}>
      {sectionName && (
        <div className={styles.sectionBanner}>
          <span className={styles.sectionLabel}>Section:</span>
          <span className={styles.sectionName}>{sectionName}</span>
        </div>
      )}

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.timeHeader}>Time</th>
              {DAYS.map((day) => (
                <th key={day} className={styles.dayHeader}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIME_SLOTS.map((time, rowIdx) => (
              <tr key={time} className={styles.row}>
                <td className={styles.timeCell}>{TIME_LABELS[rowIdx]}</td>

                {DAYS.map((day, colIdx) => {
                  const cell = gridMap[rowIdx]?.[colIdx];

                  // Skip spanned cells
                  if (cell === 'spanned') return null;

                  // Empty cell
                  if (!cell) {
                    return <td key={`${rowIdx}-${colIdx}`} className={styles.emptyCell}></td>;
                  }

                  // Entry cell
                  const { entry, span } = cell;
                  const bgColor = entry.subject?.color || '#64748b';
                  const textColor = entry.subject?.text_color || '#ffffff';
                  const borderColor = adjustBrightness(bgColor, -30);
                  const sessionLabel = formatSessionPart(entry.session_part);

                  return (
                    <td
                      key={`${rowIdx}-${colIdx}`}
                      className={styles.entryCell}
                      rowSpan={span}
                      style={{
                        backgroundColor: bgColor,
                        color: textColor,
                        borderLeft: `4px solid ${borderColor}`,
                      }}
                    >
                      <div className={styles.entryContent}>
                        <div className={styles.subjectCode}>
                          {entry.subject?.subject_code || 'Unknown'}
                          {sessionLabel && (
                            <span className={styles.sessionTag}>{sessionLabel}</span>
                          )}
                        </div>
                        {showSection && (
                          <div className={styles.entryInfo}>
                            {entry.section?.section_name || 'N/A'}
                          </div>
                        )}
                        <div className={styles.entryInfo}>
                          {entry.teacher?.name || 'N/A'}
                        </div>
                        <div className={styles.entryInfo}>
                          {entry.venue?.name || 'N/A'}
                        </div>
                      </div>

                      <div className={styles.entryActions}>
                        <button
                          className={styles.actionBtn}
                          onClick={() => onEdit(entry)}
                          title="Edit"
                        >
                          <FiEdit3 />
                        </button>
                        <button
                          className={styles.actionBtn}
                          onClick={() => onDelete(entry)}
                          title="Delete"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Subject List Table (like PSU template) */}
      <SubjectListTable entries={entries} extraSubjects={extraSubjects} />
    </div>
  );
}

function SubjectListTable({ entries, extraSubjects = [] }) {
  // Get unique subjects
  const uniqueSubjects = useMemo(() => {
    const map = new Map();
    entries.forEach((entry) => {
      if (entry.subject && !map.has(entry.subject.id)) {
        map.set(entry.subject.id, entry.subject);
      }
    });
    extraSubjects.forEach((subject) => {
      if (subject && !map.has(subject.id)) {
        map.set(subject.id, subject);
      }
    });
    return Array.from(map.values());
  }, [entries, extraSubjects]);

  if (uniqueSubjects.length === 0) return null;

  const totalUnits = uniqueSubjects.reduce(
    (sum, subject) => sum + getSubjectUnits(subject),
    0
  );

  return (
    <div className={styles.subjectListWrapper}>
      <table className={styles.subjectListTable}>
        <thead>
          <tr>
            <th
              className={styles.subjectListHeader}
              style={{ backgroundColor: '#ef4444', color: 'white' }}
            >
              Course Code
            </th>
            <th
              className={styles.subjectListHeader}
              style={{ backgroundColor: '#ef4444', color: 'white' }}
            >
              Course Title
            </th>
            <th
              className={styles.subjectListHeader}
              style={{ backgroundColor: '#ef4444', color: 'white' }}
            >
              Lec/(Lab) Units
            </th>
          </tr>
        </thead>
        <tbody>
          {uniqueSubjects.map((subject) => (
            <tr key={subject.id}>
              <td
                className={styles.subjectListCell}
                style={{
                  backgroundColor: subject.color || '#f1f5f9',
                  color: subject.text_color || '#000000',
                  fontWeight: 600,
                }}
              >
                {subject.subject_code}
              </td>
              <td className={styles.subjectListCell}>{subject.title}</td>
              <td className={styles.subjectListCellCenter}>
                {formatUnits(subject)}
              </td>
            </tr>
          ))}
          <tr className={styles.totalRow}>
            <td className={styles.subjectListCell}></td>
            <td className={styles.subjectListCell} style={{ fontWeight: 700, textAlign: 'right' }}>
              Total:
            </td>
            <td className={styles.subjectListCellCenter} style={{ fontWeight: 700 }}>
              {totalUnits}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function formatUnits(subject) {
  const lec = Number(subject.credit_units || 0);
  if (subject.subject_type === 'nstp') {
    const units = Number(subject.credit_units || 3);
    return String(units);
  }
  if (subject.subject_type === 'lecture_lab') {
    const lecU = Number(subject.lec_units || 0);
    const labU = Number(subject.lab_units || 0);
    return `${lecU} (${labU})`;
  }
  return String(lec);
}

function getSubjectUnits(subject) {
  if (subject.subject_type === 'nstp') {
    return Number(subject.credit_units || 3);
  }
  return Number(subject.credit_units || 0);
}