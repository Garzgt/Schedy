'use client';

import { useState, useEffect, useCallback } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { FiSave, FiX, FiInfo, FiCheck } from 'react-icons/fi';
import styles from './AssignmentForm.module.css';

const PROGRAMS = [
  { value: 'BSIT', label: 'BSIT - Bachelor of Science in Information Technology' },
  { value: 'BSBA', label: 'BSBA - Bachelor of Science in Business Administration' },
  { value: 'BEED', label: 'BEED - Bachelor in Elementary Education' },
  { value: 'BSHM', label: 'BSHM - Bachelor of Science in Hospitality Management' },
];

const YEAR_OPTIONS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

const SEMESTER_OPTIONS = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
];

const SUBJECT_TYPE_LABELS = {
  lecture_only: 'Lecture',
  lecture_lab:  'Lec+Lab',
  pe:           'PE',
  practicum:    'Practicum',
  ojt:          'OJT',
  internship:   'Internship',
  field_study:  'Field Study',
  nstp:         'NSTP',
};

const YEAR_LABELS = {
  '1': '1st Year',
  '2': '2nd Year',
  '3': '3rd Year',
  '4': '4th Year',
};

export default function AssignmentForm({
  isOpen,
  onClose,
  onSubmit,
  teachers,
  terms,
  preSelectedTeacher,
  loading
}) {
  const [formData, setFormData] = useState({
    term_id:       '',
    teacher_id:    '',
    program_scope: '',
    year_level:    '',
    semester:      '',
  });

  // ✅ All selected subjects across ALL filter combinations
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  // Current visible subjects from current filter
  const [subjects, setSubjects]                 = useState([]);
  const [subjectsLoading, setSubjectsLoading]   = useState(false);
  const [errors, setErrors]                     = useState({});

  const activeTerm = terms.find((t) => t.status === 'active');

  // Reset EVERYTHING only when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setFormData({
        term_id:       activeTerm?.id || '',
        teacher_id:    preSelectedTeacher?.id || '',
        program_scope: '',
        year_level:    '',
        semester:      '',
      });
      setSelectedSubjects([]); // ✅ Only reset here
      setSubjects([]);
      setErrors({});
    }
  }, [isOpen, activeTerm?.id, preSelectedTeacher]);

  // Fetch subjects when program + year_level + semester all selected
  const fetchSubjects = useCallback(async (programCode, yearLevel, semester) => {
    if (!programCode || !yearLevel || !semester) {
      setSubjects([]);
      return;
    }
    setSubjectsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('program_code', programCode);
      params.append('year_level', yearLevel);
      params.append('semester', semester);

      const res  = await fetch(`/api/subjects?${params.toString()}`, {
        headers: { 'Content-Type': 'application/json' }
      });
      const json = await res.json();
      if (res.ok) setSubjects(json.data || []);
    } catch (err) {
      console.error('[AssignmentForm] Failed to fetch subjects:', err);
    } finally {
      setSubjectsLoading(false);
    }
  }, []);

  // ✅ Re-fetch subjects when filters change BUT don't clear selection
  useEffect(() => {
    fetchSubjects(
      formData.program_scope,
      formData.year_level,
      formData.semester
    );
    // NO setSelectedSubjects([]) here!
  }, [formData.program_scope, formData.year_level, formData.semester, fetchSubjects]);

  const validate = () => {
    const newErrors = {};
    if (!formData.term_id)       newErrors.term_id       = 'Academic term is required';
    if (!formData.teacher_id)    newErrors.teacher_id    = 'Teacher is required';
    if (!formData.program_scope) newErrors.program_scope = 'Program is required';
    if (!formData.year_level)    newErrors.year_level    = 'Year level is required';
    if (!formData.semester)      newErrors.semester      = 'Semester is required';
    if (selectedSubjects.length === 0) {
      newErrors.subjects = 'Please select at least one subject';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  // ✅ Toggle subject - keeps full subject object for display
  const toggleSubject = (subject) => {
    setSelectedSubjects((prev) => {
      const exists = prev.find((s) => s.id === subject.id);
      if (exists) return prev.filter((s) => s.id !== subject.id);
      return [...prev, subject];
    });
    if (errors.subjects) setErrors((prev) => ({ ...prev, subjects: '' }));
  };

  // ✅ Remove from selected list directly
  const removeSelected = (subjectId) => {
    setSelectedSubjects((prev) => prev.filter((s) => s.id !== subjectId));
  };

  // ✅ Select all visible subjects (merge, no duplicates)
  const toggleSelectAll = () => {
    const currentIds = subjects.map((s) => s.id);
    const allCurrentSelected = currentIds.every((id) =>
      selectedSubjects.find((s) => s.id === id)
    );

    if (allCurrentSelected) {
      // Deselect only current visible subjects
      setSelectedSubjects((prev) =>
        prev.filter((s) => !currentIds.includes(s.id))
      );
    } else {
      // Add all current visible that aren't already selected
      setSelectedSubjects((prev) => {
        const existingIds = prev.map((s) => s.id);
        const toAdd = subjects.filter((s) => !existingIds.includes(s.id));
        return [...prev, ...toAdd];
      });
    }
    if (errors.subjects) setErrors((prev) => ({ ...prev, subjects: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...formData,
      subject_ids: selectedSubjects.map((s) => s.id)
    });
  };

  const termOptions = terms.map((t) => ({
    value: t.id,
    label: `${t.academic_year} - ${t.semester} Semester${t.status === 'active' ? ' (Active)' : ''}`
  }));

  const isTeacherLocked  = !!preSelectedTeacher;
  const filtersReady     = formData.program_scope &&
    formData.year_level && formData.semester;

  // Check if all current visible subjects are selected
  const allCurrentSelected = subjects.length > 0 &&
    subjects.every((s) => selectedSubjects.find((sel) => sel.id === s.id));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        preSelectedTeacher
          ? `Assign Subjects — ${preSelectedTeacher.name}`
          : 'Assign Subjects to Teacher'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Academic Term */}
        <div className={styles.field}>
          <Select
            label="Academic Term"
            value={formData.term_id}
            onChange={(e) => handleChange('term_id', e.target.value)}
            error={errors.term_id}
            required
            disabled={loading}
            placeholder="Select term..."
            options={termOptions}
          />
          {activeTerm && formData.term_id === activeTerm.id && (
            <p className={styles.activeTermHint}>
              ✅ Currently active term selected
            </p>
          )}
        </div>

        {/* Teacher selector (if not pre-selected) */}
        {!isTeacherLocked && (
          <div className={styles.field}>
            <Select
              label="Teacher"
              value={formData.teacher_id}
              onChange={(e) => handleChange('teacher_id', e.target.value)}
              error={errors.teacher_id}
              required
              disabled={loading}
              placeholder="Select teacher..."
              options={teachers.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.employment_type === 'full_time' ? 'Full-time' : 'Part-time'})`
              }))}
            />
          </div>
        )}

        {/* Teacher Preview */}
        {preSelectedTeacher && (
          <div className={styles.teacherPreview}>
            <div className={styles.teacherPreviewAvatar}>
              {preSelectedTeacher.avatar_url ? (
                <img
                  src={preSelectedTeacher.avatar_url}
                  alt={preSelectedTeacher.name}
                  className={styles.previewAvatarImg}
                />
              ) : (
                <div className={styles.previewAvatarPlaceholder}>
                  {preSelectedTeacher.name.charAt(0)}
                </div>
              )}
            </div>
            <div className={styles.teacherPreviewInfo}>
              <span className={styles.teacherPreviewName}>
                {preSelectedTeacher.name}
              </span>
              <span className={styles.teacherPreviewMeta}>
                {preSelectedTeacher.employment_type === 'full_time'
                  ? '💼 Full-time' : '🕐 Part-time'}
                {' · '}Max {preSelectedTeacher.max_load_units} units
                {' · '}{preSelectedTeacher.max_teaching_days} days/week
              </span>
              {preSelectedTeacher.departments?.length > 0 && (
                <div className={styles.deptChips}>
                  {preSelectedTeacher.departments.map((d) => (
                    <span key={d} className={styles.deptChip}>{d}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ✅ Selected Subjects Summary (persists across filter changes) */}
        {selectedSubjects.length > 0 && (
          <div className={styles.selectedSummary}>
            <div className={styles.selectedSummaryHeader}>
              <span className={styles.selectedSummaryTitle}>
                ✅ Selected ({selectedSubjects.length})
              </span>
              <button
                type="button"
                className={styles.clearAllBtn}
                onClick={() => setSelectedSubjects([])}
              >
                Clear All
              </button>
            </div>
            <div className={styles.selectedChips}>
              {selectedSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className={styles.selectedChip}
                  style={{
                    background: subject.color || '#90CAF9',
                    borderColor: subject.color || '#90CAF9'
                  }}
                >
                  <span className={styles.selectedChipCode}>
                    {subject.subject_code}
                  </span>
                  <button
                    type="button"
                    className={styles.selectedChipRemove}
                    onClick={() => removeSelected(subject.id)}
                    title="Remove"
                  >
                    <FiX size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Program */}
        <div className={styles.field}>
          <Select
            label="Program"
            value={formData.program_scope}
            onChange={(e) => handleChange('program_scope', e.target.value)}
            error={errors.program_scope}
            required
            disabled={loading}
            placeholder="Select program..."
            options={PROGRAMS}
          />
          <p className={styles.hint}>
            <FiInfo size={12} />
            You can switch filters to add subjects from different programs/years
          </p>
        </div>

        {/* Year Level + Semester */}
        <div className={styles.twoCol}>
          <div className={styles.field}>
            <Select
              label="Year Level"
              value={formData.year_level}
              onChange={(e) => handleChange('year_level', e.target.value)}
              error={errors.year_level}
              required
              disabled={loading || !formData.program_scope}
              placeholder="Select year..."
              options={YEAR_OPTIONS}
            />
          </div>
          <div className={styles.field}>
            <Select
              label="Semester"
              value={formData.semester}
              onChange={(e) => handleChange('semester', e.target.value)}
              error={errors.semester}
              required
              disabled={loading || !formData.program_scope}
              placeholder="Select sem..."
              options={SEMESTER_OPTIONS}
            />
          </div>
        </div>

        {/* Subject List */}
        <div className={styles.subjectsSection}>
          <div className={styles.subjectsHeader}>
            <label className={styles.sectionLabel}>
              Add Subjects
              <span className={styles.required}>*</span>
            </label>
            {filtersReady && subjects.length > 0 && (
              <button
                type="button"
                className={styles.selectAllBtn}
                onClick={toggleSelectAll}
              >
                {allCurrentSelected ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          {/* Loading */}
          {subjectsLoading && (
            <div className={styles.subjectsLoading}>
              Loading subjects...
            </div>
          )}

          {/* Not ready */}
          {!filtersReady && !subjectsLoading && (
            <div className={styles.subjectsEmpty}>
              <FiInfo size={16} />
              <span>Select program, year level, and semester to load subjects</span>
            </div>
          )}

          {/* No subjects */}
          {filtersReady && !subjectsLoading && subjects.length === 0 && (
            <div className={styles.subjectsEmpty}>
              <span>No subjects found for the selected filters</span>
            </div>
          )}

          {/* Subject List */}
          {filtersReady && !subjectsLoading && subjects.length > 0 && (
            <>
              <div className={styles.subjectsList}>
                {subjects.map((subject) => {
                  const isSelected = !!selectedSubjects.find(
                    (s) => s.id === subject.id
                  );
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      className={`${styles.subjectItem} ${isSelected ? styles.subjectItemSelected : ''}`}
                      onClick={() => toggleSubject(subject)}
                      style={isSelected ? {
                        borderColor: subject.color || '#ef4444',
                        background: `${subject.color}18` || '#fef2f2'
                      } : {}}
                    >
                      {/* Color dot */}
                      <div
                        className={styles.subjectDot}
                        style={{ background: subject.color || '#90CAF9' }}
                      />

                      {/* Subject Info */}
                      <div className={styles.subjectItemInfo}>
                        <span className={styles.subjectItemCode}>
                          {subject.subject_code}
                        </span>
                        <span className={styles.subjectItemTitle}>
                          {subject.title}
                        </span>
                        <div className={styles.subjectItemMeta}>
                          <span className={styles.subjectItemBadge}>
                            {SUBJECT_TYPE_LABELS[subject.subject_type]}
                          </span>
                          <span className={styles.subjectItemBadge}>
                            {subject.credit_units} units
                          </span>
                        </div>
                      </div>

                      {/* Checkmark */}
                      <div
                        className={`${styles.checkBox} ${isSelected ? styles.checkBoxSelected : ''}`}
                        style={isSelected ? {
                          background: subject.color || '#ef4444',
                          borderColor: subject.color || '#ef4444'
                        } : {}}
                      >
                        {isSelected && <FiCheck size={12} color="white" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className={styles.selectionCount}>
                {subjects.filter((s) =>
                  selectedSubjects.find((sel) => sel.id === s.id)
                ).length} of {subjects.length} visible subject{subjects.length !== 1 ? 's' : ''} selected
              </p>
            </>
          )}

          {errors.subjects && (
            <p className={styles.errorText}>{errors.subjects}</p>
          )}
        </div>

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
            disabled={loading || selectedSubjects.length === 0}
          >
            <FiSave />
            Assign {selectedSubjects.length > 0
              ? `${selectedSubjects.length} Subject${selectedSubjects.length !== 1 ? 's' : ''}`
              : 'Subjects'
            }
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}