// app/(admin)/scheduling/manage/components/ScheduleEditModal.jsx
'use client';

import { useState, useEffect } from 'react';
import { FiX, FiSave } from 'react-icons/fi';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import { updateScheduleEntry } from '../services/manageService';
import styles from './ScheduleEditModal.module.css';

export default function ScheduleEditModal({ entry, onClose, onSuccess, addToast }) {
  const [formData, setFormData] = useState({
    day: entry.day || '',
    start_time: entry.start_time || '',
    end_time: entry.end_time || '',
    notes: entry.notes || '',
  });

  const [loading, setLoading] = useState(false);

  const dayOptions = [
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
  ];

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.day || !formData.start_time || !formData.end_time) {
      addToast('Please fill all required fields.', 'error');
      return;
    }

    if (formData.start_time >= formData.end_time) {
      addToast('End time must be after start time.', 'error');
      return;
    }

    try {
      setLoading(true);
      const { error } = await updateScheduleEntry(entry.id, formData);
      if (error) throw new Error(error);
      onSuccess();
    } catch (err) {
      console.error('[ScheduleEditModal] Error:', err);
      addToast(err.message || 'Failed to update entry.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Edit Schedule Entry">
      <form onSubmit={handleSubmit} className={styles.form}>
        {/* Subject Info (Read-only) */}
        <div className={styles.infoBox}>
          <div
            className={styles.colorBar}
            style={{ background: entry.subject?.color || '#64748b' }}
          />
          <div className={styles.infoContent}>
            <div className={styles.subjectCode}>
              {entry.subject?.subject_code || 'Unknown'}
            </div>
            <div className={styles.subjectTitle}>
              {entry.subject?.title || 'No Title'}
            </div>
            <div className={styles.infoGrid}>
              <span>Section: {entry.section?.section_name || 'N/A'}</span>
              <span>Teacher: {entry.teacher?.name || 'N/A'}</span>
              <span>Venue: {entry.venue?.name || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Editable Fields */}
        <div className={styles.field}>
          <label className={styles.label}>
            Day <span className={styles.required}>*</span>
          </label>
          <Select
            value={formData.day}
            onChange={(e) => handleChange('day', e.target.value)}
            options={dayOptions}
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label}>
              Start Time <span className={styles.required}>*</span>
            </label>
            <Input
              type="time"
              value={formData.start_time}
              onChange={(e) => handleChange('start_time', e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>
              End Time <span className={styles.required}>*</span>
            </label>
            <Input
              type="time"
              value={formData.end_time}
              onChange={(e) => handleChange('end_time', e.target.value)}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Notes (optional)</label>
          <Textarea
            value={formData.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder="Add any notes or comments..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            icon={<FiSave />}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}