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
  { value: 'pe', label: 'PE / PATHFit' },
  { value: 'practicum', label: 'Practicum' },
  { value: 'ojt', label: 'OJT' },
  { value: 'internship', label: 'Internship' },
  { value: 'field_study', label: 'Field Study' },
  { value: 'nstp', label: 'NSTP' },
];

const DELIVERY_PATTERNS = [
  { value: 'split_lec_lab', label: 'Split Lecture + Lab' },
  { value: 'combined_lec_lab', label: 'Combined Lecture + Lab' },
  { value: 'split_lecture_only', label: 'Split Lecture (1.5h x 2 days)' },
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

  // Auto-compute credit units (except for NSTP and PE)
  useEffect(() => {
    // Skip auto-compute for NSTP and PE (manual input)
    if (formData.subject_type === 'nstp' || formData.subject_type === 'pe') {
      return;
    }

    const lec = parseFloat(formData.lec_units) || 0;
    const lab = parseFloat(formData.lab_units) || 0;
    setFormData((prev) => ({ ...prev, credit_units: lec + lab }));
  }, [formData.lec_units, formData.lab_units, formData.subject_type]);

 // Auto-set delivery_pattern, venue, and units for NSTP and PE
useEffect(() => {
  if (formData.subject_type === 'nstp') {
    setFormData((prev) => ({
      ...prev,
      lec_units: 0,           // ← ADDED
      lab_units: 0,           // ← ADDED
      credit_units: 3,        // ← ADDED (auto-set to 3 for NSTP)
      delivery_pattern: 'single_day',
      required_venue_type: '',
      required_venue_subtype: ''
    }));
  }

  if (formData.subject_type === 'pe') {
    setFormData((prev) => ({
      ...prev,
      lec_units: 0,           // ← ADDED
      lab_units: 0,           // ← ADDED
      credit_units: 2,        // ← ADDED (auto-set to 2 for PE)
      delivery_pattern: 'single_day',
      required_venue_type: 'Open Area',
      required_venue_subtype: 'PE'
    }));
  }
}, [formData.subject_type]);

  useEffect(() => {
    if (!formData.subject_type || !formData.delivery_pattern) return;

    const allowedByType = {
      lecture_only: ['single_day', 'flexible', 'split_lecture_only'],
      lecture_lab: ['split_lec_lab', 'combined_lec_lab'],
      pe: ['single_day'],
      practicum: ['single_day'],
      ojt: ['single_day'],
      internship: ['single_day'],
      field_study: ['single_day'],
      nstp: ['single_day'],
    };

    const allowed = allowedByType[formData.subject_type] || [];
    if (!allowed.includes(formData.delivery_pattern)) {
      setFormData((prev) => ({ ...prev, delivery_pattern: '' }));
    }
  }, [formData.subject_type, formData.delivery_pattern]);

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

  // Check if special type (NSTP or PE)
  const isNSTP = formData.subject_type === 'nstp';
  const isPE = formData.subject_type === 'pe';
  const isSpecialType = isNSTP || isPE;
  const isSplitLectureOnly = formData.delivery_pattern === 'split_lecture_only';

  const getDeliveryPatternOptions = (subjectType) => {
    if (!subjectType) return DELIVERY_PATTERNS;

    if (subjectType === 'lecture_only') {
      return DELIVERY_PATTERNS.filter((pattern) =>
        ['single_day', 'flexible', 'split_lecture_only'].includes(pattern.value)
      );
    }

    if (subjectType === 'lecture_lab') {
      return DELIVERY_PATTERNS.filter((pattern) =>
        ['split_lec_lab', 'combined_lec_lab'].includes(pattern.value)
      );
    }

    return DELIVERY_PATTERNS.filter((pattern) => pattern.value === 'single_day');
  };

  const deliveryPatternOptions = getDeliveryPatternOptions(formData.subject_type);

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
              placeholder={isPE ? 'e.g., PATHFit 122' : isNSTP ? 'e.g., NSTP 1' : 'e.g., CC 123(C)'}
              required
            />
          </div>

          <Input
            label="Subject Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            error={errors.title}
            placeholder={
              isPE
                ? 'e.g., Physical Activity Towards Health and Fitness'
                : isNSTP
                ? 'e.g., National Service Training Program 1'
                : 'e.g., Intermediate Programming'
            }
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
              disabled={isSpecialType}
            />

            <Input
              label="Lab Units"
              name="lab_units"
              type="number"
              value={formData.lab_units}
              onChange={handleChange}
              min="0"
              step="0.5"
              disabled={isSpecialType}
            />

            <div className={styles.creditUnitsDisplay}>
              <label className={styles.creditLabel}>Credit Units</label>
              {isSpecialType ? (
                <Input
                  name="credit_units"
                  type="number"
                  value={formData.credit_units}
                  onChange={handleChange}
                  min="0"
                  step="0.5"
                  placeholder={isNSTP ? '3' : isPE ? '2' : '0'}
                />
              ) : (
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
          {isNSTP && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                ℹ️ <strong>NSTP:</strong> 0 lecture + 0 lab = 3 credit units (manual input required)
              </p>
            </div>
          )}

          {/* PE Helper Text */}
          {isPE && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                ℹ️ <strong>PE / PATHFit:</strong> 0 lecture + 0 lab = 2 credit units (manual input required)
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
              options={deliveryPatternOptions}
              required
              disabled={isSpecialType}
            />
          </div>

          {formData.subject_type === 'lecture_only' && isSplitLectureOnly && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                📘 <strong>Split Lecture:</strong> Schedules this subject as <strong>1.5 hours</strong> per day for <strong>2 different days</strong> per week (total 3 hours). Uses the <strong>same teacher</strong> for both meetings.
              </p>
            </div>
          )}

          {/* NSTP Info */}
          {isNSTP && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                📅 <strong>NSTP Scheduling:</strong> Automatically scheduled on <strong>Saturday only</strong> for Year 1 sections. Time will be assigned during schedule generation. Delivery pattern is locked to &quot;Single Day&quot;.
              </p>
            </div>
          )}

          {/* PE Info */}
          {isPE && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                🏃 <strong>PE Scheduling:</strong> 2 hours per session, once per week. Primary venue: <strong>PE AREA</strong>. Fallback venue: <strong>CONFERENCE HALL</strong>. Time will be assigned during schedule generation. Delivery pattern is locked to &quot;Single Day&quot;.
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
              disabled={isPE || isNSTP}
            />

            <Select
              label="Required Venue Subtype"
              name="required_venue_subtype"
              value={formData.required_venue_subtype}
              onChange={handleChange}
              placeholder="Select Subtype"
              options={venueSubtypeOptions}
              disabled={isPE || isNSTP}
            />
          </div>

          {isPE && (
            <div className={styles.infoBox}>
              <p className={styles.infoText}>
                ℹ️ Venue is auto-set to <strong>Open Area / PE</strong> for PE subjects.
              </p>
            </div>
          )}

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