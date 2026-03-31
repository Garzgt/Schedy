'use client';

import { useState, useEffect, useCallback } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { FiSave, FiX, FiInfo } from 'react-icons/fi';
import styles from './AssignmentForm.module.css';

const PROGRAMS = [
  { value: 'BSIT', label: 'BSIT - Bachelor of Science in Information Technology' },
  { value: 'BSBA', label: 'BSBA - Bachelor of Science in Business Administration' },
  { value: 'BEED', label: 'BEED - Bachelor in Elementary Education' },
  { value: 'BSHM', label: 'BSHM - Bachelor of Science in Hospitality Management' },
];

const SUBJECT_TYPE_LABELS = {
  lecture_only: 'Lecture Only',
  lecture_lab:  'Lecture + Lab',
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
  loading
}) {
  const [formData, setFormData] = useState({
    term_id: '',
    teacher_id: '',
    program_scope: '',
    subject_id: ''
  });

  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Get active term
  const activeTerm = terms.find((t) => t.status === 'active');

  // Reset form on open
  useEffect(() => {
    if (isOpen) {
      setFormData({
        term_id: activeTerm?.id || '',
        teacher_id: '',
        program_scope: '',
        subject_id: ''
      });
      setSubjects([]);
      setSelectedSubject(null);
      setSelectedTeacher(null);
      setErrors({});
    }
  }, [isOpen, activeTerm?.id]);

  // Fetch subjects when program changes
  const fetchSubjectsByProgram = useCallback(async (programCode) => {
    if (!programCode) {
      setSubjects([]);
      return;
    }
    setSubjectsLoading(true);
    try {
      const res = await fetch(
        `/api/subjects?program_code=${programCode}`,
        { headers: { 'Content-Type': 'application/json' } }
      );
      const json = await res.json();
      if (res.ok) {
        setSubjects(json.data || []);
      }
    } catch (err) {
      console.error('[AssignmentForm] Failed to fetch subjects:', err);
    } finally {
      setSubjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (formData.program_scope) {
      fetchSubjectsByProgram(formData.program_scope);
      setFormData((prev) => ({ ...prev, subject_id: '' }));
      setSelectedSubject(null);
    }
  }, [formData.program_scope, fetchSubjectsByProgram]);

  // Update selected subject info
  useEffect(() => {
    if (formData.subject_id) {
      const found = subjects.find((s) => s.id === formData.subject_id);
      setSelectedSubject(found || null);
    } else {
      setSelectedSubject(null);
    }
  }, [formData.subject_id, subjects]);

  // Update selected teacher info
  useEffect(() => {
    if (formData.teacher_id) {
      const found = teachers.find((t) => t.id === formData.teacher_id);
      setSelectedTeacher(found || null);
    } else {
      setSelectedTeacher(null);
    }
  }, [formData.teacher_id, teachers]);

  const validate = () => {
    const newErrors = {};
    if (!formData.term_id) newErrors.term_id = 'Academic term is required';
    if (!formData.teacher_id) newErrors.teacher_id = 'Teacher is required';
    if (!formData.program_scope) newErrors.program_scope = 'Program is required';
    if (!formData.subject_id) newErrors.subject_id = 'Subject is required';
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
    if (validate()) onSubmit(formData);
  };

  const termOptions = terms.map((t) => ({
    value: t.id,
    label: `${t.academic_year} - ${t.semester} Semester${t.status === 'active' ? ' (Active)' : ''}`
  }));

  const teacherOptions = teachers.map((t) => ({
    value: t.id,
    label: `${t.name} (${t.employment_type === 'full_time' ? 'Full-time' : 'Part-time'})`
  }));

  const subjectOptions = subjects.map((s) => ({
    value: s.id,
    label: `${s.subject_code} - ${s.title} (${YEAR_LABELS[s.year_level]}, ${s.semester} Sem)`
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Subject to Teacher"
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

        {/* Teacher */}
        <div className={styles.field}>
          <Select
            label="Teacher"
            value={formData.teacher_id}
            onChange={(e) => handleChange('teacher_id', e.target.value)}
            error={errors.teacher_id}
            required
            disabled={loading}
            placeholder="Select teacher..."
            options={teacherOptions}
          />
        </div>

        {/* Teacher Info Preview */}
        {selectedTeacher && (
          <div className={styles.teacherPreview}>
            <div className={styles.teacherPreviewAvatar}>
              {selectedTeacher.avatar_url ? (
                <img
                  src={selectedTeacher.avatar_url}
                  alt={selectedTeacher.name}
                  className={styles.previewAvatarImg}
                />
              ) : (
                <div className={styles.previewAvatarPlaceholder}>
                  {selectedTeacher.name.charAt(0)}
                </div>
              )}
            </div>
            <div className={styles.teacherPreviewInfo}>
              <span className={styles.teacherPreviewName}>
                {selectedTeacher.name}
              </span>
              <span className={styles.teacherPreviewMeta}>
                {selectedTeacher.employment_type === 'full_time'
                  ? '💼 Full-time'
                  : '🕐 Part-time'}
                {' · '}
                Max {selectedTeacher.max_load_units} units
                {' · '}
                {selectedTeacher.max_teaching_days} days/week
              </span>
            </div>
          </div>
        )}

        {/* Program Scope */}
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
            Subjects will load based on selected program
          </p>
        </div>

        {/* Subject */}
        <div className={styles.field}>
          <Select
            label="Subject"
            value={formData.subject_id}
            onChange={(e) => handleChange('subject_id', e.target.value)}
            error={errors.subject_id}
            required
            disabled={loading || !formData.program_scope || subjectsLoading}
            placeholder={
              !formData.program_scope
                ? 'Select a program first...'
                : subjectsLoading
                ? 'Loading subjects...'
                : subjects.length === 0
                ? 'No subjects found for this program'
                : 'Select subject...'
            }
            options={subjectOptions}
          />
        </div>

        {/* Subject Info Preview */}
        {selectedSubject && (
          <div className={styles.subjectPreview}>
            <div
              className={styles.subjectColorDot}
              style={{ background: selectedSubject.color || '#90CAF9' }}
            />
            <div className={styles.subjectPreviewInfo}>
              <div className={styles.subjectPreviewHeader}>
                <span className={styles.subjectCode}>
                  {selectedSubject.subject_code}
                </span>
                <span className={styles.subjectTypeBadge}>
                  {SUBJECT_TYPE_LABELS[selectedSubject.subject_type] || selectedSubject.subject_type}
                </span>
              </div>
              <span className={styles.subjectTitle}>
                {selectedSubject.title}
              </span>
              <div className={styles.subjectMeta}>
                <span>📚 {YEAR_LABELS[selectedSubject.year_level]}</span>
                <span>📅 {selectedSubject.semester} Semester</span>
                <span>⭐ {selectedSubject.credit_units} units</span>
              </div>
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
            disabled={loading}
          >
            <FiSave /> Assign Subject
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}