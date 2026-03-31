'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import styles from './SectionForm.module.css';

const YEAR_LEVELS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const PROGRAM_ICONS = {
  BSIT: '💻',
  BSBA: '💼',
  BEED: '📚',
  BSHM: '🏨',
};

const DEFAULT_FORM = {
  term_id: '',
  program_id: '',
  curriculum_version_id: '',
  year_level: '',
  section_name: '',
  status: 'active',
  saturday_blocked: false // ← ADDED
};

export default function SectionForm({
  isOpen,
  onClose,
  onSubmit,
  section,
  terms,
  programs,
  versions,
  loading
}) {
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});

  // Filtered versions based on selected program
  const filteredVersions = versions.filter(
    (v) => v.program?.id === formData.program_id
  );

  useEffect(() => {
    if (section) {
      setFormData({
        term_id: section.term?.id || '',
        program_id: section.program?.id || '',
        curriculum_version_id: section.curriculum_version?.id || '',
        year_level: section.year_level || '',
        section_name: section.section_name || '',
        status: section.status || 'active',
        saturday_blocked: section.saturday_blocked || false // ← ADDED
      });
    } else {
      setFormData(DEFAULT_FORM);
    }
    setErrors({});
  }, [section, isOpen]);

  // ← ADDED: Auto-set saturday_blocked to true for Year 1 sections
  useEffect(() => {
    if (formData.year_level === '1') {
      setFormData((prev) => ({
        ...prev,
        saturday_blocked: true,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        saturday_blocked: false,
      }));
    }
  }, [formData.year_level]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.term_id) newErrors.term_id = 'Academic term is required';
    if (!formData.program_id) newErrors.program_id = 'Program is required';
    if (!formData.curriculum_version_id) newErrors.curriculum_version_id = 'Curriculum version is required';
    if (!formData.year_level) newErrors.year_level = 'Year level is required';
    if (!formData.section_name.trim()) newErrors.section_name = 'Section name is required';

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

      // Reset curriculum version when program changes
      if (name === 'program_id') {
        updated.curriculum_version_id = '';
      }

      return updated;
    });

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Build options
  const termOptions = terms.map((t) => ({
    value: t.id,
    label: `A.Y. ${t.academic_year} - ${t.semester} Semester${t.status === 'active' ? ' (Active)' : ''}`
  }));

  const programOptions = programs.map((p) => ({
    value: p.id,
    label: `${p.code} - ${p.name}`
  }));

  const versionOptions = filteredVersions.map((v) => ({
    value: v.id,
    label: v.curriculum_name
  }));

  // Auto saturday blocked info
  const isSaturdayBlocked = formData.year_level === '1';

  // Selected program info
  const selectedProgram = programs.find((p) => p.id === formData.program_id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={section ? 'Edit Section' : 'Add Section'}
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Section Preview */}
        {formData.section_name && (
          <div className={styles.preview}>
            <div className={styles.previewIcon}>
              {selectedProgram ? PROGRAM_ICONS[selectedProgram.code] || '🎓' : '🎓'}
            </div>
            <div className={styles.previewInfo}>
              <span className={styles.previewName}>
                {formData.section_name.toUpperCase()}
              </span>
              <span className={styles.previewMeta}>
                {selectedProgram?.code || 'Program'} •{' '}
                {formData.year_level ? `${formData.year_level}${['st','nd','rd','th'][formData.year_level - 1]} Year` : 'Year Level'}
              </span>
            </div>
            {isSaturdayBlocked && (
              <div className={styles.nstp}>
                <span>🚫</span> Saturday blocked (NSTP)
              </div>
            )}
          </div>
        )}

        {/* Academic Term */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📅 Academic Term</h4>
          <Select
            label="Academic Term"
            name="term_id"
            value={formData.term_id}
            onChange={handleChange}
            error={errors.term_id}
            placeholder="Select Term"
            options={termOptions}
            required
          />
        </div>

        {/* Program & Curriculum */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>🎓 Program & Curriculum</h4>

          <Select
            label="Program"
            name="program_id"
            value={formData.program_id}
            onChange={handleChange}
            error={errors.program_id}
            placeholder="Select Program"
            options={programOptions}
            required
          />

          <Select
            label="Curriculum Version"
            name="curriculum_version_id"
            value={formData.curriculum_version_id}
            onChange={handleChange}
            error={errors.curriculum_version_id}
            placeholder={
              !formData.program_id
                ? 'Select a program first'
                : filteredVersions.length === 0
                ? 'No versions for this program'
                : 'Select Curriculum Version'
            }
            options={versionOptions}
            required
          />
        </div>

        {/* Section Details */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>📋 Section Details</h4>

          <div className={styles.grid2}>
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
              label="Status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              options={STATUSES}
            />
          </div>

          <Input
            label="Section Name"
            name="section_name"
            value={formData.section_name}
            onChange={handleChange}
            error={errors.section_name}
            placeholder="e.g., BSIT 1-A"
            required
          />
        </div>

        {/* Saturday Info */}
        <div
          className={`${styles.infoBox} ${
            isSaturdayBlocked ? styles.infoBoxWarning : styles.infoBoxSuccess
          }`}
        >
          <span className={styles.infoIcon}>
            {isSaturdayBlocked ? '🚫' : '✅'}
          </span>
          <div className={styles.infoText}>
            <span className={styles.infoTitle}>
              {isSaturdayBlocked
                ? 'Saturday Blocked (NSTP)'
                : 'Saturday Available'}
            </span>
            <span className={styles.infoDesc}>
              {isSaturdayBlocked
                ? '1st year sections have Saturday reserved for NSTP. Regular classes will only be scheduled Monday to Friday.'
                : 'This section can have classes scheduled Monday to Saturday.'}
            </span>
          </div>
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
                {section ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              section ? 'Update Section' : 'Create Section'
            )}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}