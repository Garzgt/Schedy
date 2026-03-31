'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { FiSave, FiX, FiClock } from 'react-icons/fi';
import styles from './AvailabilityForm.module.css';

const DAYS = [
  { value: 'Monday',    label: 'Monday'    },
  { value: 'Tuesday',   label: 'Tuesday'   },
  { value: 'Wednesday', label: 'Wednesday' },
  { value: 'Thursday',  label: 'Thursday'  },
  { value: 'Friday',    label: 'Friday'    },
  { value: 'Saturday',  label: 'Saturday'  },
];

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

export default function AvailabilityForm({
  isOpen,
  onClose,
  onSubmit,
  availability,
  teachers,
  preSelectedTeacher,
  preSelectedDay,
  loading
}) {
  const [formData, setFormData] = useState({
    teacher_id: '',
    day: '',
    start_time: '07:00',
    end_time: '17:30'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (availability) {
      // Editing existing availability
      setFormData({
        teacher_id: availability.teacher_id || '',
        day: availability.day || '',
        start_time: availability.start_time?.slice(0, 5) || '07:00',
        end_time: availability.end_time?.slice(0, 5) || '17:30'
      });
    } else if (preSelectedTeacher && preSelectedDay) {
      // Adding from grid (teacher and day pre-selected)
      setFormData({
        teacher_id: preSelectedTeacher,
        day: preSelectedDay,
        start_time: '07:00',
        end_time: '17:30'
      });
    } else {
      // Adding manually (empty form)
      setFormData({
        teacher_id: '',
        day: '',
        start_time: '07:00',
        end_time: '17:30'
      });
    }
    setErrors({});
  }, [availability, preSelectedTeacher, preSelectedDay, isOpen]);

  const validate = () => {
    const newErrors = {};

    if (!formData.teacher_id) {
      newErrors.teacher_id = 'Please select a teacher';
    }

    if (!formData.day) {
      newErrors.day = 'Please select a day';
    }

    if (!formData.start_time) {
      newErrors.start_time = 'Start time is required';
    }

    if (!formData.end_time) {
      newErrors.end_time = 'End time is required';
    }

    if (formData.start_time && formData.end_time &&
        formData.start_time >= formData.end_time) {
      newErrors.end_time = 'End time must be after start time';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  // Format time for display preview
  const formatTimePreview = (time) => {
    if (!time) return '--';
    const found = TIME_OPTIONS.find((t) => t.value === time);
    return found ? found.label : time;
  };

  const teacherOptions = (teachers || []).map((t) => ({
    value: t.id,
    label: t.name
  }));

  // Get teacher name for display
  const selectedTeacherName = teachers?.find(t => t.id === formData.teacher_id)?.name || 'Teacher';

  // Determine if fields should be disabled
  const isTeacherLocked = !!availability || !!preSelectedTeacher;
  const isDayLocked = !!preSelectedDay;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        availability 
          ? 'Edit Availability' 
          : preSelectedTeacher && preSelectedDay
            ? `Add Availability - ${selectedTeacherName}`
            : 'Add Availability'
      }
      size="sm"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Teacher Selector */}
        <div className={styles.field}>
          <Select
            label="Teacher"
            value={formData.teacher_id}
            onChange={(e) => handleChange('teacher_id', e.target.value)}
            error={errors.teacher_id}
            required
            disabled={loading || isTeacherLocked}
            placeholder="Select teacher..."
            options={teacherOptions}
          />
          {isTeacherLocked && (
            <p className={styles.hint}>
              {availability 
                ? 'Teacher cannot be changed when editing'
                : 'Teacher is pre-selected from the grid'
              }
            </p>
          )}
        </div>

        {/* Day Selector */}
        <div className={styles.field}>
          <Select
            label="Day"
            value={formData.day}
            onChange={(e) => handleChange('day', e.target.value)}
            error={errors.day}
            required
            disabled={loading || isDayLocked}
            placeholder="Select day..."
            options={DAYS}
          />
          {isDayLocked && (
            <p className={styles.hint}>
              Day is pre-selected from the grid
            </p>
          )}
        </div>

        {/* Time Range */}
        <div className={styles.timeRow}>
          <div className={styles.field}>
            <Select
              label="Start Time"
              value={formData.start_time}
              onChange={(e) => handleChange('start_time', e.target.value)}
              error={errors.start_time}
              required
              disabled={loading}
              options={TIME_OPTIONS}
            />
          </div>
          <div className={styles.timeSeparator}>
            <FiClock size={18} />
            <span>to</span>
          </div>
          <div className={styles.field}>
            <Select
              label="End Time"
              value={formData.end_time}
              onChange={(e) => handleChange('end_time', e.target.value)}
              error={errors.end_time}
              required
              disabled={loading}
              options={TIME_OPTIONS}
            />
          </div>
        </div>

        {/* Preview */}
        {formData.day && formData.start_time && formData.end_time && (
          <div className={styles.preview}>
            <p className={styles.previewTitle}>📅 Schedule Preview</p>
            <p className={styles.previewText}>
              <strong>{selectedTeacherName}</strong>
              {' · '}
              <strong>{formData.day}</strong>
              {' · '}
              {formatTimePreview(formData.start_time)}
              {' — '}
              {formatTimePreview(formData.end_time)}
            </p>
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
            disabled={loading}
          >
            <FiSave />
            {availability ? 'Update' : 'Add Availability'}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}