'use client';

import { useState, useEffect, useMemo } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { FiSave, FiX, FiClock, FiZap } from 'react-icons/fi';
import styles from './BulkAvailabilityForm.module.css';

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Time options from 7:00 AM to 5:30 PM in 30-min intervals
function generateTimeOptions() {
  const times = [];
  for (let hour = 7; hour <= 17; hour++) {
    for (let min = 0; min < 60; min += 30) {
      if (hour === 17 && min > 30) break;
      const h24 = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      const h12Hour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const label = `${String(h12Hour).padStart(2, '0')}:${String(min).padStart(2, '0')} ${ampm}`;
      times.push({ value: h24, label });
    }
  }
  return times;
}

const TIME_OPTIONS = generateTimeOptions();

const DAY_COLORS = {
  Monday:    '#1d4ed8',
  Tuesday:   '#15803d',
  Wednesday: '#b45309',
  Thursday:  '#7e22ce',
  Friday:    '#c2410c',
  Saturday:  '#dc2626'
};

export default function BulkAvailabilityForm({
  isOpen,
  onClose,
  onSubmit,
  teacher,
  existingDays = [],
  loading
}) {
  const [selectedDays, setSelectedDays] = useState([]);
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('17:30');
  const [errors, setErrors] = useState({});

  // Available days = all days minus already set days
  const availableDays = useMemo(
    () => ALL_DAYS.filter((d) => !existingDays.includes(d)),
    [existingDays]
  );

  // Remaining calendar days that can still be configured
  const remainingAvailableDays = availableDays.length;

  useEffect(() => {
    if (!isOpen) return undefined;

    // Reset form values when the modal opens for the current teacher context.
    const preChecked = [...availableDays];
    const rafId = requestAnimationFrame(() => {
      setSelectedDays(preChecked);
      setStartTime('07:00');
      setEndTime('17:30');
      setErrors({});
    });

    return () => cancelAnimationFrame(rafId);
  }, [isOpen, availableDays]);

  const toggleDay = (day) => {
    setSelectedDays((prev) => {
      if (prev.includes(day)) {
        return prev.filter((d) => d !== day);
      }
      if (prev.length >= remainingAvailableDays) return prev;
      return [...prev, day];
    });
    if (errors.days) setErrors((prev) => ({ ...prev, days: '' }));
  };

  const applyPreset = (preset) => {
    if (preset === 'weekdays') {
      const weekdays = availableDays.filter((d) => d !== 'Saturday');
      setSelectedDays(weekdays);
    } else if (preset === 'fullweek') {
      const allAvail = [...availableDays];
      setSelectedDays(allAvail);
    }
    if (errors.days) setErrors((prev) => ({ ...prev, days: '' }));
  };

  const validate = () => {
    const newErrors = {};

    if (selectedDays.length === 0) {
      newErrors.days = 'Please select at least one day';
    }

    if (selectedDays.length > remainingAvailableDays) {
      newErrors.days = `You can only add ${remainingAvailableDays} more day${remainingAvailableDays !== 1 ? 's' : ''}`;
    }

    if (!startTime || !endTime) {
      newErrors.time = 'Start and end time are required';
    }

    if (startTime >= endTime) {
      newErrors.time = 'End time must be after start time';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      teacher_id: teacher?.id,
      days: selectedDays,
      start_time: startTime,
      end_time: endTime
    });
  };

  // Format time for display
  const formatTimePreview = (time) => {
    const found = TIME_OPTIONS.find((t) => t.value === time);
    return found ? found.label : time;
  };

  if (!teacher) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Fill Availability — ${teacher.name}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Info Banner */}
        <div className={styles.infoBanner}>
          <FiZap size={16} />
          <span>
            Select days and set one time range. Availability will be
            created for all selected days at once.
          </span>
        </div>

        {/* Max Teaching Days Info */}
        <div className={styles.limitInfo}>
          <span className={styles.limitLabel}>Days Not Yet Set:</span>
          <span className={styles.limitValue}>
            {remainingAvailableDays} of {ALL_DAYS.length} remaining
          </span>
          {existingDays.length > 0 && (
            <span className={styles.existingNote}>
              ({existingDays.length} already set)
            </span>
          )}
        </div>

        {/* Preset Buttons */}
        <div className={styles.presets}>
          <span className={styles.presetsLabel}>Quick Select:</span>
          <button
            type="button"
            className={styles.presetBtn}
            onClick={() => applyPreset('weekdays')}
          >
            📅 Weekdays Only
          </button>
          <button
            type="button"
            className={styles.presetBtn}
            onClick={() => applyPreset('fullweek')}
          >
            🗓️ Full Week
          </button>
          <button
            type="button"
            className={styles.presetBtn}
            onClick={() => setSelectedDays([])}
          >
            ✕ Clear
          </button>
        </div>

        {/* Day Checkboxes */}
        <div className={styles.daysSection}>
          <label className={styles.sectionLabel}>
            Select Days
            <span className={styles.required}>*</span>
          </label>
          <div className={styles.daysGrid}>
            {ALL_DAYS.map((day) => {
              const isAlreadySet = existingDays.includes(day);
              const isSelected = selectedDays.includes(day);
              const isDisabled = isAlreadySet ||
                (!isSelected && selectedDays.length >= remainingAvailableDays);

              return (
                <button
                  key={day}
                  type="button"
                  disabled={isAlreadySet}
                  onClick={() => !isDisabled && toggleDay(day)}
                  className={`
                    ${styles.dayChip}
                    ${isAlreadySet ? styles.dayChipSet : ''}
                    ${isSelected ? styles.dayChipSelected : ''}
                    ${isDisabled && !isAlreadySet ? styles.dayChipDisabled : ''}
                  `}
                  style={isSelected ? {
                    backgroundColor: DAY_COLORS[day],
                    borderColor: DAY_COLORS[day],
                    color: 'white'
                  } : {}}
                  title={isAlreadySet ? `${day} already has availability set` : day}
                >
                  {isAlreadySet ? '✓' : isSelected ? '✓' : ''} {day.slice(0, 3)}
                  {isAlreadySet && (
                    <span className={styles.alreadySetBadge}>Set</span>
                  )}
                </button>
              );
            })}
          </div>
          {errors.days && (
            <p className={styles.errorText}>{errors.days}</p>
          )}
          <p className={styles.selectedCount}>
            {selectedDays.length} day{selectedDays.length !== 1 ? 's' : ''} selected
          </p>
        </div>

        {/* Time Range */}
        <div className={styles.timeSection}>
          <label className={styles.sectionLabel}>
            Time Range (applies to all selected days)
            <span className={styles.required}>*</span>
          </label>
          <div className={styles.timeRow}>
            <div className={styles.timeField}>
              <Select
                label="Start Time"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  if (errors.time) setErrors((p) => ({ ...p, time: '' }));
                }}
                options={TIME_OPTIONS}
                disabled={loading}
              />
            </div>
            <div className={styles.timeSeparator}>
              <FiClock size={18} />
              <span>to</span>
            </div>
            <div className={styles.timeField}>
              <Select
                label="End Time"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  if (errors.time) setErrors((p) => ({ ...p, time: '' }));
                }}
                options={TIME_OPTIONS}
                disabled={loading}
              />
            </div>
          </div>
          {errors.time && (
            <p className={styles.errorText}>{errors.time}</p>
          )}
        </div>

        {/* Preview */}
        {selectedDays.length > 0 && (
          <div className={styles.preview}>
            <p className={styles.previewTitle}>
              ⚡ Quick Fill Preview
            </p>
            <div className={styles.previewDays}>
              {selectedDays.map((day) => (
                <div key={day} className={styles.previewDay}>
                  <span
                    className={styles.previewDayDot}
                    style={{ background: DAY_COLORS[day] }}
                  />
                  <span className={styles.previewDayName}>{day}</span>
                  <span className={styles.previewDayTime}>
                    {formatTimePreview(startTime)} — {formatTimePreview(endTime)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <ModalFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            <FiX /> Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={loading || selectedDays.length === 0}
          >
            <FiZap />
            Fill {selectedDays.length} Day{selectedDays.length !== 1 ? 's' : ''}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}