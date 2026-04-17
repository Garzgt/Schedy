// app/(admin)/scheduling/manage/components/ScheduleTable.jsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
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

function normalizeTimeShort(time) {
  return String(time || '').substring(0, 5);
}

function timeToMinutesValue(time) {
  const short = normalizeTimeShort(time);
  const [hours, minutes] = short.split(':').map(Number);
  return (Number(hours) || 0) * 60 + (Number(minutes) || 0);
}

function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function timeToIndex(time) {
  const idx = TIME_SLOTS.indexOf(time);
  if (idx !== -1) return idx;

  // Handle times like "07:00:00" from DB
  const short = normalizeTimeShort(time);
  return TIME_SLOTS.indexOf(short);
}

function getRowSpan(startTime, endTime) {
  const startMins = timeToMinutesValue(startTime);
  const endMins = timeToMinutesValue(endTime);
  const diff = endMins - startMins;
  if (diff <= 0) return 1;
  return Math.max(1, Math.round(diff / 30));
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

function formatDurationLabel(startTime, endTime) {
  const minutes = timeToMinutesValue(endTime) - timeToMinutesValue(startTime);
  if (minutes <= 0) return '';
  const hours = minutes / 60;
  if (Number.isInteger(hours)) {
    return `${hours}h`;
  }
  return `${hours.toFixed(1)}h`;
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
  bannerLabel = 'Section',
  showSection = false,
  showTeacher = true,
  showVenue = true,
  showEntryActions = true,
  extraSubjects = [],
  onDelete,
  onMoveEntry,
  manualMode = false,
  manualTemplates = [],
  externalDragTemplate = null,
  clickPlacementMode = false,
  onCreateEntryFromTemplate,
}) {
  const [dragState, setDragState] = useState({
    kind: null,
    entryId: null,
    templateId: null,
    overKey: null,
    isValid: true,
    reason: '',
  });
  const [dropWarning, setDropWarning] = useState('');
  const [isMoving, setIsMoving] = useState(false);

  // Build render and occupancy maps:
  // renderMap[row][col] = null | 'spanned' | { entry, span }
  // occupancyMap[row][col] = entryId | null
  const gridData = useMemo(() => {
    const map = {};
    const occupancyMap = {};

    // Initialize all cells as null
    TIME_SLOTS.forEach((_, rowIdx) => {
      map[rowIdx] = {};
      occupancyMap[rowIdx] = {};
      DAYS.forEach((_, colIdx) => {
        map[rowIdx][colIdx] = null;
        occupancyMap[rowIdx][colIdx] = null;
      });
    });

    // Place entries
    entries.forEach((entry) => {
      const dayIdx = DAYS.indexOf(entry.day);
      if (dayIdx === -1) return;

      const startIdx = timeToIndex(entry.start_time);
      const span = getRowSpan(entry.start_time, entry.end_time);

      if (startIdx === -1) return;

      const boundedSpan = Math.min(span, TIME_SLOTS.length - startIdx);
      if (boundedSpan <= 0) return;

      // Place entry at start position
      map[startIdx][dayIdx] = { entry, span: boundedSpan };

      // Mark occupied and spanned cells
      for (let i = 0; i < boundedSpan; i++) {
        occupancyMap[startIdx + i][dayIdx] = entry.id;

        if (i === 0) continue;
        if (map[startIdx + i]) {
          map[startIdx + i][dayIdx] = 'spanned';
        }
      }
    });

    return { renderMap: map, occupancyMap };
  }, [entries]);

  const entriesById = useMemo(() => {
    const map = new Map();
    entries.forEach((entry) => map.set(entry.id, entry));
    return map;
  }, [entries]);

  const templatesById = useMemo(() => {
    const map = new Map();
    (manualTemplates || []).forEach((template) => map.set(template.id, template));
    return map;
  }, [manualTemplates]);

  const draggingEntry = dragState.entryId
    ? entriesById.get(dragState.entryId)
    : null;

  const draggingTemplate = dragState.templateId
    ? templatesById.get(dragState.templateId)
    : externalDragTemplate;

  const hasActiveDrag = Boolean(
    dragState.entryId ||
    dragState.templateId ||
    externalDragTemplate
  );

  const isClickTemplateMode = Boolean(
    clickPlacementMode &&
    externalDragTemplate &&
    !dragState.entryId
  );

  const canPlaceSpanAt = useCallback((span, rowIdx, colIdx, ignoreEntryId = null) => {
    if (rowIdx + span > TIME_SLOTS.length) {
      return {
        valid: false,
        reason: 'Block exceeds schedule end time.',
      };
    }

    for (let i = 0; i < span; i++) {
      const occupiedId = gridData.occupancyMap[rowIdx + i]?.[colIdx];
      if (occupiedId && occupiedId !== ignoreEntryId) {
        return {
          valid: false,
          reason: 'Target slot is already occupied.',
        };
      }
    }

    return { valid: true, reason: '' };
  }, [gridData.occupancyMap]);

  const canPlaceEntryAt = useCallback((entry, rowIdx, colIdx) => {
    if (!entry) {
      return {
        valid: false,
        reason: 'Selected schedule block could not be found.',
      };
    }

    const span = getRowSpan(entry.start_time, entry.end_time);
    return canPlaceSpanAt(span, rowIdx, colIdx, entry.id);
  }, [canPlaceSpanAt]);

  const canPlaceTemplateAt = useCallback((template, rowIdx, colIdx) => {
    if (!template) {
      return {
        valid: false,
        reason: 'Selected subject block is not available.',
      };
    }

    const durationHours = Number(template.duration_hours || 0);
    if (!Number.isFinite(durationHours) || durationHours <= 0) {
      return {
        valid: false,
        reason: 'Subject block duration is invalid.',
      };
    }

    const span = Math.max(1, Math.round(durationHours * 2));
    return canPlaceSpanAt(span, rowIdx, colIdx);
  }, [canPlaceSpanAt]);

  const resetDragState = useCallback(() => {
    setDragState({
      kind: null,
      entryId: null,
      templateId: null,
      overKey: null,
      isValid: true,
      reason: '',
    });
  }, []);

  useEffect(() => {
    if (!externalDragTemplate && dragState.kind === 'template' && !isMoving) {
      resetDragState();
    }
  }, [dragState.kind, externalDragTemplate, isMoving, resetDragState]);

  const handleDragStart = useCallback((event, entry) => {
    if (isMoving) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(entry.id));
    setDropWarning('');
    setDragState({
      kind: 'entry',
      entryId: entry.id,
      templateId: null,
      overKey: null,
      isValid: true,
      reason: '',
    });
  }, [isMoving]);

  const handleCellDragOver = useCallback((event, rowIdx, colIdx) => {
    const activeTemplate = externalDragTemplate;
    const activeEntryId = dragState.entryId;

    if (!activeEntryId && !activeTemplate) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    const overKey = `${rowIdx}-${colIdx}`;

    if (activeEntryId) {
      const movingEntry = entriesById.get(activeEntryId);
      if (!movingEntry) return;

      const validation = canPlaceEntryAt(movingEntry, rowIdx, colIdx);

      setDragState((prev) => {
        if (
          prev.overKey === overKey &&
          prev.isValid === validation.valid &&
          prev.reason === validation.reason &&
          prev.kind === 'entry'
        ) {
          return prev;
        }

        return {
          ...prev,
          kind: 'entry',
          overKey,
          isValid: validation.valid,
          reason: validation.reason,
        };
      });
      return;
    }

    const validation = canPlaceTemplateAt(activeTemplate, rowIdx, colIdx);

    setDragState((prev) => {
      if (
        prev.overKey === overKey &&
        prev.isValid === validation.valid &&
        prev.reason === validation.reason &&
        prev.kind === 'template' &&
        prev.templateId === activeTemplate?.id
      ) {
        return prev;
      }

      return {
        ...prev,
        kind: 'template',
        templateId: activeTemplate?.id || null,
        overKey,
        isValid: validation.valid,
        reason: validation.reason,
      };
    });
  }, [
    canPlaceEntryAt,
    canPlaceTemplateAt,
    dragState.entryId,
    entriesById,
    externalDragTemplate,
  ]);

  const handleCellDragLeave = useCallback((rowIdx, colIdx) => {
    const overKey = `${rowIdx}-${colIdx}`;
    setDragState((prev) => {
      if (prev.overKey !== overKey) return prev;
      return { ...prev, overKey: null };
    });
  }, []);

  const placeTemplateAt = useCallback(async (template, rowIdx, colIdx) => {
    if (!template) {
      setDropWarning('Selected subject block is not available.');
      resetDragState();
      return;
    }

    const validation = canPlaceTemplateAt(template, rowIdx, colIdx);

    if (!validation.valid) {
      setDropWarning(
        `Cannot place ${template.subject_code || 'subject'}: ${validation.reason}`
      );
      setDragState((prev) => ({
        ...prev,
        kind: 'template',
        templateId: template.id,
        overKey: `${rowIdx}-${colIdx}`,
        isValid: false,
        reason: validation.reason,
      }));
      return;
    }

    if (!onCreateEntryFromTemplate) {
      setDropWarning('Manual subject creation is not available right now.');
      resetDragState();
      return;
    }

    const newDay = DAYS[colIdx];
    const newStart = TIME_SLOTS[rowIdx];
    const durationMins = Math.round(Number(template.duration_hours || 0) * 60);
    const newEnd = minutesToTime(timeToMinutesValue(newStart) + durationMins);

    setIsMoving(true);
    setDropWarning('');

    try {
      const result = await onCreateEntryFromTemplate({
        template,
        day: newDay,
        start_time: newStart,
        end_time: newEnd,
      });

      if (result?.ok === false) {
        setDropWarning(result.message || 'Creation blocked due to schedule conflict.');
      }
    } finally {
      setIsMoving(false);
      resetDragState();
    }
  }, [
    canPlaceTemplateAt,
    onCreateEntryFromTemplate,
    resetDragState,
  ]);

  const handleCellDrop = useCallback(async (event, rowIdx, colIdx) => {
    event.preventDefault();

    if (isMoving) {
      resetDragState();
      return;
    }

    const activeKind = dragState.kind || (externalDragTemplate ? 'template' : null);

    if (activeKind === 'entry' && dragState.entryId) {
      const movingEntry = entriesById.get(dragState.entryId);
      if (!movingEntry) {
        resetDragState();
        setDropWarning('Unable to move schedule block. Please try again.');
        return;
      }

      const validation = canPlaceEntryAt(movingEntry, rowIdx, colIdx);
      if (!validation.valid) {
        setDropWarning(
          `Cannot move ${movingEntry.subject?.subject_code || 'subject'}: ` +
          `${validation.reason}`
        );
        setDragState((prev) => ({
          ...prev,
          overKey: `${rowIdx}-${colIdx}`,
          isValid: false,
          reason: validation.reason,
        }));
        return;
      }

      const newDay = DAYS[colIdx];
      const newStart = TIME_SLOTS[rowIdx];
      const span = getRowSpan(movingEntry.start_time, movingEntry.end_time);
      const durationMins = span * 30;
      const newEnd = minutesToTime(timeToMinutesValue(newStart) + durationMins);

      const samePlacement =
        movingEntry.day === newDay &&
        normalizeTimeShort(movingEntry.start_time) === newStart &&
        normalizeTimeShort(movingEntry.end_time) === newEnd;

      if (samePlacement) {
        resetDragState();
        return;
      }

      if (!onMoveEntry) {
        setDropWarning('Moving schedule blocks is not available right now.');
        resetDragState();
        return;
      }

      setIsMoving(true);
      setDropWarning('');

      try {
        const result = await onMoveEntry({
          entry: movingEntry,
          day: newDay,
          start_time: newStart,
          end_time: newEnd,
        });

        if (result?.ok === false) {
          setDropWarning(result.message || 'Move blocked due to schedule conflict.');
        }
      } finally {
        setIsMoving(false);
        resetDragState();
      }

      return;
    }

    if (activeKind === 'template' && externalDragTemplate) {
      await placeTemplateAt(externalDragTemplate, rowIdx, colIdx);

      return;
    }

    resetDragState();
  }, [
    canPlaceEntryAt,
    dragState.entryId,
    dragState.kind,
    entriesById,
    externalDragTemplate,
    isMoving,
    onMoveEntry,
    placeTemplateAt,
    resetDragState,
  ]);

  const handleCellMouseEnter = useCallback((rowIdx, colIdx) => {
    if (!isClickTemplateMode || isMoving || !externalDragTemplate) return;

    const validation = canPlaceTemplateAt(externalDragTemplate, rowIdx, colIdx);
    const overKey = `${rowIdx}-${colIdx}`;

    setDragState((prev) => {
      if (
        prev.overKey === overKey &&
        prev.isValid === validation.valid &&
        prev.reason === validation.reason &&
        prev.kind === 'template' &&
        prev.templateId === externalDragTemplate.id
      ) {
        return prev;
      }

      return {
        ...prev,
        kind: 'template',
        templateId: externalDragTemplate.id,
        overKey,
        isValid: validation.valid,
        reason: validation.reason,
      };
    });
  }, [
    canPlaceTemplateAt,
    externalDragTemplate,
    isClickTemplateMode,
    isMoving,
  ]);

  const handleCellMouseLeave = useCallback((rowIdx, colIdx) => {
    if (!isClickTemplateMode) return;

    const overKey = `${rowIdx}-${colIdx}`;
    setDragState((prev) => {
      if (prev.overKey !== overKey) return prev;
      return { ...prev, overKey: null };
    });
  }, [isClickTemplateMode]);

  const handleCellClick = useCallback(async (rowIdx, colIdx) => {
    if (!isClickTemplateMode || isMoving || !externalDragTemplate) return;
    await placeTemplateAt(externalDragTemplate, rowIdx, colIdx);
  }, [
    externalDragTemplate,
    isClickTemplateMode,
    isMoving,
    placeTemplateAt,
  ]);

  const hasEntries = Array.isArray(entries) && entries.length > 0;
  const hasExtraSubjects = Array.isArray(extraSubjects) && extraSubjects.length > 0;

  if (!hasEntries && !manualMode && !hasExtraSubjects) {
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
          <span className={styles.sectionLabel}>{bannerLabel}:</span>
          <span className={styles.sectionName}>{sectionName}</span>
        </div>
      )}

      {onMoveEntry && (
        <p className={styles.dragHint}>
          Drag a subject block into an empty slot to move it. Conflicting drops are blocked automatically.
        </p>
      )}

      {manualMode && onCreateEntryFromTemplate && (
        <p className={styles.dragHint}>
          Manual mode is active. Drag a subject card from the panel above into an empty slot to create a schedule entry.
        </p>
      )}

      {draggingEntry && (
        <div className={styles.dragStatus}>
          Moving {draggingEntry.subject?.subject_code || 'subject'} ({formatDurationLabel(draggingEntry.start_time, draggingEntry.end_time)})
          {dragState.overKey && dragState.isValid ? ' - Drop to apply move.' : ''}
          {dragState.overKey && !dragState.isValid ? ` - ${dragState.reason}` : ''}
        </div>
      )}

      {!draggingEntry && draggingTemplate && (
        <div className={styles.dragStatus}>
          {isClickTemplateMode ? 'Selected' : 'Creating'} {draggingTemplate.subject_code || 'subject'} ({Number(draggingTemplate.duration_hours || 0)}h)
          {isClickTemplateMode && !dragState.overKey ? ' - Hover an empty slot, then click to place. Press Esc to cancel.' : ''}
          {isClickTemplateMode && dragState.overKey && dragState.isValid ? ' - Click this slot to place the session.' : ''}
          {!isClickTemplateMode && dragState.overKey && dragState.isValid ? ' - Drop to add this session.' : ''}
          {dragState.overKey && !dragState.isValid ? ` - ${dragState.reason}` : ''}
        </div>
      )}

      {dropWarning && (
        <div className={styles.dropWarning}>
          {dropWarning}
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
                  const cell = gridData.renderMap[rowIdx]?.[colIdx];
                  const cellKey = `${rowIdx}-${colIdx}`;

                  // Skip spanned cells
                  if (cell === 'spanned') return null;

                  // Empty cell
                  if (!cell) {
                    const emptyClasses = [styles.emptyCell];

                    if (hasActiveDrag) {
                      emptyClasses.push(styles.dropTargetIdle);

                       if (isClickTemplateMode) {
                        emptyClasses.push(styles.dropTargetSelectable);
                      }

                      if (dragState.overKey === cellKey) {
                        emptyClasses.push(
                          dragState.isValid
                            ? styles.dropTargetValid
                            : styles.dropTargetInvalid
                        );
                      }
                    }

                    return (
                      <td
                        key={cellKey}
                        className={emptyClasses.join(' ')}
                        onMouseEnter={() => handleCellMouseEnter(rowIdx, colIdx)}
                        onMouseLeave={() => handleCellMouseLeave(rowIdx, colIdx)}
                        onClick={() => handleCellClick(rowIdx, colIdx)}
                        onDragOver={(event) => handleCellDragOver(event, rowIdx, colIdx)}
                        onDragLeave={() => handleCellDragLeave(rowIdx, colIdx)}
                        onDrop={(event) => handleCellDrop(event, rowIdx, colIdx)}
                      />
                    );
                  }

                  // Entry cell
                  const { entry, span } = cell;
                  const bgColor = entry.subject?.color || '#64748b';
                  const textColor = entry.subject?.text_color || '#ffffff';
                  const borderColor = adjustBrightness(bgColor, -30);
                  const sessionLabel = formatSessionPart(entry.session_part);
                  const entryClasses = [styles.entryCell];

                  if (onMoveEntry) {
                    entryClasses.push(styles.entryCellDraggable);
                  }

                  if (dragState.entryId === entry.id) {
                    entryClasses.push(styles.draggingEntry);
                  }

                  return (
                    <td
                      key={cellKey}
                      className={entryClasses.join(' ')}
                      rowSpan={span}
                      draggable={Boolean(onMoveEntry) && !isMoving}
                      onDragStart={(event) => handleDragStart(event, entry)}
                      onDragEnd={resetDragState}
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
                        {showTeacher && (
                          <div className={styles.entryInfo}>
                            {entry.teacher?.name || 'N/A'}
                          </div>
                        )}
                        {showVenue && (
                          <div className={styles.entryInfo}>
                            {entry.venue?.name || 'N/A'}
                          </div>
                        )}
                      </div>

                      {showEntryActions && typeof onDelete === 'function' && (
                        <div className={styles.entryActions}>
                          <button
                            className={styles.actionBtn}
                            onClick={() => onDelete(entry)}
                            title="Delete"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      )}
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