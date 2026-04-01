'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import styles from './VenueForm.module.css';

const VENUE_TYPES = ['Lecture', 'Lab', 'Open Area', 'Off Campus'];

const VENUE_SUBTYPE_MAP = {
  'Lecture': ['General'],
  'Lab': ['Computer Lab', 'Kitchen', 'Function Hall'],
  'Open Area': ['PE', 'Shared Activity'],
  'Off Campus': ['External']
};

const INITIAL_FORM = {
  name: '',
  venue_type: '',
  venue_subtype: '',
  status: 'active',
  notes: ''
};

export default function VenueForm({
  isOpen,
  onClose,
  onSubmit,
  venue,
  loading = false
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const isEditing = !!venue;

  // Populate form when editing
  useEffect(() => {
    if (venue) {
      setForm({
        name: venue.name || '',
        venue_type: venue.venue_type || '',
        venue_subtype: venue.venue_subtype || '',
        status: venue.status || 'active',
        notes: venue.notes || ''
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [venue, isOpen]);

  // Auto-set subtype when type changes
  const handleTypeChange = (newType) => {
    const subtypes = VENUE_SUBTYPE_MAP[newType] || [];
    setForm((prev) => ({
      ...prev,
      venue_type: newType,
      venue_subtype: subtypes.length === 1 ? subtypes[0] : ''
    }));
    setErrors((prev) => ({ ...prev, venue_type: '', venue_subtype: '' }));
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = 'Venue name is required';
    }

    if (!form.venue_type) {
      newErrors.venue_type = 'Venue type is required';
    }

    if (!form.venue_subtype) {
      newErrors.venue_subtype = 'Venue subtype is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  };

  const availableSubtypes = VENUE_SUBTYPE_MAP[form.venue_type] || [];

  const getTypeColor = (type) => {
    switch (type) {
      case 'Lecture': return '#3b82f6';
      case 'Lab': return '#a855f7';
      case 'Open Area': return '#22c55e';
      case 'Off Campus': return '#f97316';
      default: return '#6b7280';
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Venue' : 'Add New Venue'}
      maxWidth="520px"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Venue Name */}
        <div className={styles.field}>
          <label className={styles.label}>
            Venue Name <span className={styles.required}>*</span>
          </label>
          <input
            type="text"
            className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
            value={form.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="e.g. RM 1, CL 1, KITCHEN"
            disabled={loading}
          />
          {errors.name && (
            <p className={styles.errorText}>{errors.name}</p>
          )}
        </div>

        {/* Venue Type */}
        <div className={styles.field}>
          <label className={styles.label}>
            Venue Type <span className={styles.required}>*</span>
          </label>
          <div className={styles.typeGrid}>
            {VENUE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`${styles.typeBtn} ${form.venue_type === type ? styles.typeBtnActive : ''}`}
                style={form.venue_type === type ? {
                  background: getTypeColor(type),
                  borderColor: getTypeColor(type),
                  color: 'white'
                } : {
                  borderColor: getTypeColor(type),
                  color: getTypeColor(type)
                }}
                onClick={() => handleTypeChange(type)}
                disabled={loading}
              >
                {type === 'Lecture' && '🏫'}
                {type === 'Lab' && '🔬'}
                {type === 'Open Area' && '🏃'}
                {type === 'Off Campus' && '🌍'}
                {' '}{type}
              </button>
            ))}
          </div>
          {errors.venue_type && (
            <p className={styles.errorText}>{errors.venue_type}</p>
          )}
        </div>

        {/* Venue Subtype */}
        {form.venue_type && (
          <div className={styles.field}>
            <label className={styles.label}>
              Venue Subtype <span className={styles.required}>*</span>
            </label>
            <div className={styles.subtypeGrid}>
              {availableSubtypes.map((subtype) => (
                <button
                  key={subtype}
                  type="button"
                  className={`${styles.subtypeBtn} ${form.venue_subtype === subtype ? styles.subtypeBtnActive : ''}`}
                  onClick={() => handleChange('venue_subtype', subtype)}
                  disabled={loading}
                >
                  {subtype}
                </button>
              ))}
            </div>
            {errors.venue_subtype && (
              <p className={styles.errorText}>{errors.venue_subtype}</p>
            )}
          </div>
        )}

        {/* Status */}
        <div className={styles.field}>
          <label className={styles.label}>Status</label>
          <div className={styles.statusGrid}>
            <button
              type="button"
              className={`${styles.statusBtn} ${form.status === 'active' ? styles.statusActive : ''}`}
              onClick={() => handleChange('status', 'active')}
              disabled={loading}
            >
              ✓ Active
            </button>
            <button
              type="button"
              className={`${styles.statusBtn} ${form.status === 'inactive' ? styles.statusInactive : ''}`}
              onClick={() => handleChange('status', 'inactive')}
              disabled={loading}
            >
              ⊗ Inactive
            </button>
          </div>
        </div>

        {/* Notes */}
        <div className={styles.field}>
          <label className={styles.label}>Notes</label>
          <textarea
            className={styles.textarea}
            value={form.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder="Optional notes about this venue..."
            rows={3}
            disabled={loading}
          />
        </div>

        {/* Info box for SCI LAB reminder */}
        <div className={styles.infoBox}>
          <span className={styles.infoIcon}>💡</span>
          <p className={styles.infoText}>
            <strong>Note:</strong> SCI LAB is classified as{' '}
            <strong>Lecture / General</strong> type, not Lab type.
            OLD CANTEEN is an active lecture venue.
          </p>
        </div>

        <ModalFooter>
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
            loading={loading}
            disabled={loading}
          >
            {isEditing ? 'Save Changes' : 'Add Venue'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}