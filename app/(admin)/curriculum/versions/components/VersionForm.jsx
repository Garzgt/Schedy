'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { FiBookOpen, FiCode, FiCalendar, FiTag } from 'react-icons/fi';
import styles from './VersionForm.module.css';

const programColors = {
  BSIT: { bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8' },
  BSBA: { bg: '#fefce8', border: '#fde68a', text: '#92400e' },
  BEED: { bg: '#f0fdf4', border: '#bbf7d0', text: '#14532d' },
  BSHM: { bg: '#fdf4ff', border: '#e9d5ff', text: '#581c87' },
};

const programIcons = {
  BSIT: '💻',
  BSBA: '💼',
  BEED: '📚',
  BSHM: '🏨',
};

export default function VersionForm({
  isOpen,
  onClose,
  onSubmit,
  version,
  programs,
  loading
}) {
  const [formData, setFormData] = useState({
    program_id: '',
    curriculum_name: '',
    version_code: '',
    effective_year: new Date().getFullYear(),
    is_active: true
  });
  const [errors, setErrors] = useState({});
  const [selectedProgram, setSelectedProgram] = useState(null);

  useEffect(() => {
    if (version) {
      setFormData({
        program_id: version.program?.id || '',
        curriculum_name: version.curriculum_name || '',
        version_code: version.version_code || '',
        effective_year: version.effective_year || new Date().getFullYear(),
        is_active: version.is_active !== undefined ? version.is_active : true
      });
      setSelectedProgram(version.program || null);
    } else {
      setFormData({
        program_id: '',
        curriculum_name: '',
        version_code: '',
        effective_year: new Date().getFullYear(),
        is_active: true
      });
      setSelectedProgram(null);
    }
    setErrors({});
  }, [version, isOpen]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.program_id) newErrors.program_id = 'Program is required';
    if (!formData.curriculum_name.trim()) newErrors.curriculum_name = 'Curriculum name is required';
    if (!formData.version_code.trim()) newErrors.version_code = 'Version code is required';
    if (!formData.effective_year || formData.effective_year < 1900) {
      newErrors.effective_year = 'Valid effective year is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    await onSubmit(formData);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Update selected program preview
    if (name === 'program_id') {
      const found = programs.find((p) => p.id === value);
      setSelectedProgram(found || null);
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const programOptions = programs.map((program) => ({
    value: program.id,
    label: `${program.code} - ${program.name}`
  }));

  const colors = selectedProgram
    ? programColors[selectedProgram.code] || programColors.BSIT
    : null;

  const icon = selectedProgram
    ? programIcons[selectedProgram.code] || '🎓'
    : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={version ? 'Edit Curriculum Version' : 'Add Curriculum Version'}
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Program Preview Banner */}
        {selectedProgram && colors && (
          <div
            className={styles.programPreview}
            style={{
              background: colors.bg,
              border: `1px solid ${colors.border}`
            }}
          >
            <span className={styles.previewIcon}>{icon}</span>
            <div className={styles.previewInfo}>
              <span
                className={styles.previewCode}
                style={{ color: colors.text }}
              >
                {selectedProgram.code}
              </span>
              <span className={styles.previewName}>{selectedProgram.name}</span>
            </div>
          </div>
        )}

        {/* Program Select */}
        <div className={styles.fieldGroup}>
          <div className={styles.fieldIcon}>
            <FiTag size={15} />
          </div>
          <div className={styles.fieldContent}>
            <Select
              label="Program"
              name="program_id"
              value={formData.program_id}
              onChange={handleChange}
              error={errors.program_id}
              placeholder={
                programs.length === 0 ? 'Loading programs...' : 'Select Program'
              }
              options={programOptions}
              required
            />
          </div>
        </div>

        {/* Curriculum Name */}
        <div className={styles.fieldGroup}>
          <div className={styles.fieldIcon}>
            <FiBookOpen size={15} />
          </div>
          <div className={styles.fieldContent}>
            <Input
              label="Curriculum Name"
              name="curriculum_name"
              value={formData.curriculum_name}
              onChange={handleChange}
              error={errors.curriculum_name}
              placeholder="e.g., BSIT Curriculum 2019"
              required
            />
          </div>
        </div>

        {/* Version Code + Effective Year side by side */}
        <div className={styles.row}>
          <div className={styles.fieldGroup}>
            <div className={styles.fieldIcon}>
              <FiCode size={15} />
            </div>
            <div className={styles.fieldContent}>
              <Input
                label="Version Code"
                name="version_code"
                value={formData.version_code}
                onChange={handleChange}
                error={errors.version_code}
                placeholder="e.g., STC-BSInfoTech 2019"
                required
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <div className={styles.fieldIcon}>
              <FiCalendar size={15} />
            </div>
            <div className={styles.fieldContent}>
              <Input
                label="Effective Year"
                name="effective_year"
                type="number"
                value={formData.effective_year}
                onChange={handleChange}
                error={errors.effective_year}
                min="1900"
                max="2100"
                required
              />
            </div>
          </div>
        </div>

        {/* Active Toggle */}
        <div className={styles.toggleGroup}>
          <div className={styles.toggleLeft}>
            <span className={styles.toggleTitle}>Active Curriculum</span>
            <span className={styles.toggleDesc}>
              Active curriculums can be used when adding sections
            </span>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className={styles.toggleInput}
            />
            <span className={styles.toggleSlider} />
          </label>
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
            disabled={loading || programs.length === 0}
          >
            {loading ? (
              <>
                <LoadingSpinner size="sm" />
                {version ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              version ? 'Update Version' : 'Create Version'
            )}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}