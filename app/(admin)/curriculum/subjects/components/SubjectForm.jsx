'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SubjectColorPicker from './SubjectColorPicker';
import PrerequisiteSelector from './PrerequisiteSelector';
import styles from './SubjectForm.module.css';

const SUBJECT_TYPES = [
  { value: 'lecture_only', label: 'Lecture Only' },
  { value: 'lecture_lab', label: 'Lecture + Lab' },
  { value: 'pe', label: 'PE' },
  { value: 'practicum', label: 'Practicum' },
  { value: 'ojt', label: 'OJT' },
  { value: 'internship', label: 'Internship' },
  { value: 'field_study', label: 'Field Study' },
  { value: 'nstp', label: 'NSTP' }, // ← ADDED
];

const DELIVERY_PATTERNS = [
  { value: 'split_lec_lab', label: 'Split Lecture + Lab' },
  { value: 'combined_lec_lab', label: 'Combined Lecture + Lab' },
  { value: 'flexible', label: 'Flexible (1 or 2 days)' },
  { value: 'single_day', label: 'Single Day' },
];

const VENUE_TYPES = [
  { value: 'Lecture', label: 'Lecture' },
  { value: 'Lab', label: 'Lab' },
  { value: 'Open Area', label: 'Open Area' },
  { value: 'Off Campus', label: 'Off Campus' },
];

const VENUE_SUBTYPES = {
  Lecture: [{ value: 'General', label: 'General' }],
  Lab: [
    { value: 'Computer Lab', label: 'Computer Lab' },
    { value: 'Kitchen', label: 'Kitchen' },
    { value: 'Function Hall', label: 'Function Hall' },
  ],
  'Open Area': [
    { value: 'PE', label: 'PE' },
    { value: 'Shared Activity', label: 'Shared Activity' },
  ],
  'Off Campus': [{ value: 'External', label: 'External' }],
};

const YEAR_LEVELS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

const SEMESTERS = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
];

const DEFAULT_FORM = {
  curriculum_version_id: '',
  subject_code: '',
  title: '',
  lec_units: 0,
  lab_units: 0,
  credit_units: 0,
  year_level: '',
  semester: '',
  subject_type: '',
  delivery_pattern: '',
  required_venue_type: '',
  required_venue_subtype: '',
  duration_override_hours: '',
  color: '#90CAF9',
  text_color: '#000000',
  notes: '',
  prerequisites: []
};

export default function SubjectForm({
  isOpen,
  onClose,
  onSubmit,
  subject,
  versions,
  allSubjects,
  loading
}) {
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (subject) {
      setFormData({
        curriculum_version_id: subject.curriculum_version?.id || '',
        subject_code: subject.subject_code || '',
        title: subject.title || '',
        lec_units: subject.lec_units || 0,
        lab_units: subject.lab_units || 0,
        credit_units: subject.credit_units || 0,
        year_level: subject.year_level || '',
        semester: subject.semester || '',
        subject_type: subject.subject_type || '',
        delivery_pattern: subject.delivery_pattern || '',
        required_venue_type: subject.required_venue_type || '',
        required_venue_subtype: subject.required_venue_subtype || '',
        duration_override_hours: subject.duration_override_hours || '',
        color: subject.color || '#90CAF9',
        text_color: subject.text_color || '#000000',
        notes: subject.notes || '',
        prerequisites: subject.prerequisites?.map((p) => p.prerequisite?.id).filter(Boolean) || []
      });
    } else {
      setFormData(DEFAULT_FORM);
    }
    setErrors({});
  }, [subject, isOpen]);

  // Auto-compute credit units (except for NSTP)
  useEffect(() => {
    // Skip auto-compute for NSTP (allows manual 3 credits with 0 lec + 0 lab)
    if (formData.subject_type === 'nstp') {
      return;
    }

    const lec = parseFloat(formData.lec_units) || 0;
    const lab = parseFloat(formData.lab_units) || 0;
    setFormData((prev) => ({ ...prev, credit_units: lec + lab }));
  }, [formData.lec_units, formData.lab_units, formData.subject_type]);

  // ← ADDED: Auto-set delivery_pattern to single_day when NSTP is selected
  useEffect(() => {
    if (formData.subject_type === 'nstp') {
      setFormData((prev) => ({
        ...prev,
        delivery_pattern: 'single_day',
      }));
    }
  }, [formData.subject_type]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.curriculum_version_id) newErrors.curriculum_version_id = 'Curriculum version is required';
    if (!formData.subject_code.trim()) newErrors.subject_code = 'Subject code is required';
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.year_level) newErrors.year_level = 'Year level is required';
    if (!formData.semester) newErrors.semester = 'Semester is required';
    if (!formData.subject_type) newErrors.subject_type = 'Subject type is required';
    if (!formData.delivery_pattern) newErrors.delivery_pattern = 'Delivery pattern is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    await onSubmit(formData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Reset subtype when venue type changes
      if (name === 'required_venue_type') {
        updated.required_venue_subtype = '';
      }

      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handlePrerequisiteChange = (ids) => {
    setFormData((prev) => ({ ...prev, prerequisites: ids }));
  };

  // Version options for select
  const versionOptions = versions.map((v) => ({
    value: v.id,
    label: `${v.program?.code} - ${v.curriculum_name}`
  }));

  // Venue subtype options based on selected venue type
  const venueSubtypeOptions = formData.required_venue_type
    ? (VENUE_SUBTYPES[formData.required_venue_type] || [])
    : [];

  // Available subjects for prerequisites
  // Filter by same curriculum version, exclude self
  const availableForPrereqs = allSubjects.filter(
    (s) =>
      s.curriculum_version?.id === formData.curriculum_version_id &&
      s.id !== subject?.id
  );

  // Preview block style
  const previewStyle = {
    background: formData.color,
    color: formData.text_color
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={subject ? 'Edit Subject' : 'Add Subject'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Subject Preview Block */}
        <div className={styles.previewSection}>
          <p className={styles.previewLabel}>Schedule Block Preview</p>
          <div className={styles.previewBlock} style={previewStyle}>
            <span className={styles.previewCode}>
              {formData.subject_code || 'SUBJECT CODE'}
            </span>
            <span className={styles.previewTitle}>
              {formData.title || 'Subject Title'}
            </span>
            <span className={styles.previewUnits}>
              {formData.credit_units} unit{formData.credit_units !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Section: Basic Info */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📋 Basic Information</h4>

          <div className={styles.grid2}>
            <Select
              label="Curriculum Version"
              name="curriculum_version_id"
              value={formData.curriculum_version_id}
              onChange={handleChange}
              error={errors.curriculum_version_id}
              placeholder="Select Version"
              options={versionOptions}
              required
            />

            <Input
              label="Subject Code"
              name="subject_code"
              value={formData.subject_code}
              onChange={handleChange}
              error={errors.subject_code}
              placeholder="e.g., CC 123(C)"
              required
            />
          </div>

          <Input
            label="Subject Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            error={errors.title}
            placeholder="e.g., Intermediate Programming"
            required
          />

          <div className={styles.grid3}>
            <Select
              label="Year Level"
              name="year_level"
              value={formData.year_level}
              onChange={handleChange}
              error={errors.year_level}
              placeholder="Year Level"
              options={YEAR_LEVELS}
              required
            />

            <Select
              label="Semester"
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              error={errors.semester}
              placeholder="Semester"
              options={SEMESTERS}
              required
            />
          </div>
        </div>

        {/* Section: Units */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📊 Units</h4>

          <div className={styles.grid3}>
            <Input
              label="Lecture Units"
              name="lec_units"
              type="number"
              value={formData.lec_units}
              onChange={handleChange}
              min="0"
              step="0.5"
            />

            <Input
              label="Lab Units"
              name="lab_units"
              type="number"
              value={formData.lab_units}
              onChange={handleChange}
              min="0"
              step="0.5"
            />

            <div className={styles.creditUnitsDisplay}>
              <label className={styles.creditLabel}>Credit Units</label>
              {formData.subject_type === 'nstp' ? (
                // Manual input for NSTP
                <Input
                  name="credit_units"
                  type="number"
                  value={formData.credit_units}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  placeholder="3"
                />
              ) : (
                // Auto-computed for other types
                <>
                  <div className={styles.creditValue}>
                    {formData.credit_units}
                  </div>
                  <p className={styles.creditHint}>Auto-computed</p>
                </>
              )}
            </div>
          </div>

          {/* NSTP Helper Text */}
          {formData.subject_type === 'nstp' && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                ℹ️ NSTP has 0 lecture units and 0 lab units, but earns 3 credit units. Enter credit units manually.
              </p>
            </div>
          )}
        </div>

        {/* Section: Schedule Info */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>🗓️ Schedule Configuration</h4>

          <div className={styles.grid2}>
            <Select
              label="Subject Type"
              name="subject_type"
              value={formData.subject_type}
              onChange={handleChange}
              error={errors.subject_type}
              placeholder="Select Type"
              options={SUBJECT_TYPES}
              required
            />

            <Select
              label="Delivery Pattern"
              name="delivery_pattern"
              value={formData.delivery_pattern}
              onChange={handleChange}
              error={errors.delivery_pattern}
              placeholder="Select Pattern"
              options={DELIVERY_PATTERNS}
              required
              disabled={formData.subject_type === 'nstp'} // ← ADDED: Disable if NSTP
            />
          </div>

          {/* ← ADDED: Show helper text for NSTP */}
          {formData.subject_type === 'nstp' && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                ℹ️ NSTP is automatically scheduled on Saturday for Year 1 sections. Time will be assigned during schedule generation. Delivery pattern is set to "Single Day".
              </p>
            </div>
          )}

          <div className={styles.grid2}>
            <Select
              label="Required Venue Type"
              name="required_venue_type"
              value={formData.required_venue_type}
              onChange={handleChange}
              placeholder="Select Venue Type"
              options={VENUE_TYPES}
            />

            <Select
              label="Required Venue Subtype"
              name="required_venue_subtype"
              value={formData.required_venue_subtype}
              onChange={handleChange}
              placeholder="Select Subtype"
              options={venueSubtypeOptions}
            />
          </div>

          <Input
            label="Duration Override (hours)"
            name="duration_override_hours"
            type="number"
            value={formData.duration_override_hours}
            onChange={handleChange}
            placeholder="e.g., 5 (for BSHM combined subjects)"
            min="0"
            step="0.5"
            hint="Leave blank to use default duration based on units"
          />
        </div>

        {/* Section: Colors */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>🎨 Schedule Block Color</h4>

          <div className={styles.grid2}>
            <SubjectColorPicker
              label="Block Color"
              name="color"
              value={formData.color}
              onChange={handleChange}
            />

            <SubjectColorPicker
              label="Text Color"
              name="text_color"
              value={formData.text_color}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Section: Prerequisites */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>🔗 Prerequisites</h4>

          <PrerequisiteSelector
            availableSubjects={availableForPrereqs}
            selectedIds={formData.prerequisites}
            onChange={handlePrerequisiteChange}
            currentSubjectId={subject?.id}
          />
        </div>

        {/* Section: Notes */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📝 Notes</h4>

          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            placeholder="Optional notes about this subject..."
            className={styles.textarea}
            rows={3}
          />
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
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <LoadingSpinner size="sm" />
                {subject ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              subject ? 'Update Subject' : 'Create Subject'
            )}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}