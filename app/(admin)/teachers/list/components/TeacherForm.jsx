'use client';

import { useState, useEffect } from 'react';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import AvatarUpload from '@/components/ui/AvatarUpload';
import { FiSave, FiX } from 'react-icons/fi';
import styles from './TeacherForm.module.css';

const DEPARTMENTS = [
  { value: 'BSIT', label: 'BSIT - Information Technology' },
  { value: 'BSBA', label: 'BSBA - Business Administration' },
  { value: 'BEED', label: 'BEED - Elementary Education' },
  { value: 'BSHM', label: 'BSHM - Hospitality Management' }
];

export default function TeacherForm({
  isOpen,
  onClose,
  onSubmit,
  teacher,
  loading
}) {
  const [formData, setFormData] = useState({
    name: '',
    employment_type: 'full_time',
    status: 'active',
    max_teaching_days: 6,
    max_load_units: 24,
    avatar_url: '',
    departments: []
  });

  const [errors, setErrors] = useState({});

  // Populate form when editing
  useEffect(() => {
    if (teacher) {
      setFormData({
        name: teacher.name || '',
        employment_type: teacher.employment_type || 'full_time',
        status: teacher.status || 'active',
        max_teaching_days: teacher.max_teaching_days || 6,
        max_load_units: teacher.max_load_units || 24,
        avatar_url: teacher.avatar_url || '',
        departments: teacher.departments || []
      });
    } else {
      setFormData({
        name: '',
        employment_type: 'full_time',
        status: 'active',
        max_teaching_days: 6,
        max_load_units: 24,
        avatar_url: '',
        departments: []
      });
    }
    setErrors({});
  }, [teacher, isOpen]);

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Teacher name is required';
    }

    if (!formData.employment_type) {
      newErrors.employment_type = 'Employment type is required';
    }

    if (
      !formData.max_teaching_days ||
      formData.max_teaching_days < 1 ||
      formData.max_teaching_days > 6
    ) {
      newErrors.max_teaching_days = 'Must be between 1 and 6';
    }

    if (!formData.max_load_units || formData.max_load_units < 1) {
      newErrors.max_load_units = 'Must be at least 1';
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

  const handleAvatarUpload = (url) => {
    setFormData((prev) => ({ ...prev, avatar_url: url }));
  };

  const handleDepartmentToggle = (deptCode) => {
    setFormData((prev) => {
      const departments = prev.departments || [];
      if (departments.includes(deptCode)) {
        return { ...prev, departments: departments.filter(d => d !== deptCode) };
      } else {
        return { ...prev, departments: [...departments, deptCode] };
      }
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={teacher ? 'Edit Teacher' : 'Add New Teacher'}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>

        {/* Avatar Upload */}
        <div className={styles.avatarSection}>
          <label className={styles.label}>Profile Photo</label>
          <AvatarUpload
            currentUrl={formData.avatar_url}
            onUpload={handleAvatarUpload}
            bucket="teacher-avatars"
            folder="avatars"
          />
          <p className={styles.hint}>
            Recommended: Square image, max 2MB (JPG, PNG, WebP)
          </p>
        </div>

        {/* Name */}
        <div className={styles.field}>
          <Input
            label="Full Name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="e.g., Dr. Juan Dela Cruz"
            error={errors.name}
            required
            disabled={loading}
          />
        </div>

        {/* Employment Type */}
        <div className={styles.field}>
          <Select
            label="Employment Type"
            value={formData.employment_type}
            onChange={(e) => handleChange('employment_type', e.target.value)}
            error={errors.employment_type}
            required
            disabled={loading}
            options={[
              { value: 'full_time', label: 'Full-time' },
              { value: 'part_time', label: 'Part-time' }
            ]}
          />
        </div>

        {/* Status */}
        <div className={styles.field}>
          <Select
            label="Status"
            value={formData.status}
            onChange={(e) => handleChange('status', e.target.value)}
            disabled={loading}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
          />
          <p className={styles.hint}>
            Inactive teachers won&apos;t appear in scheduling
          </p>
        </div>

        {/* Departments (Multi-select) */}
        <div className={styles.field}>
          <label className={styles.label}>
            Teaching Departments
          </label>
          <div className={styles.departmentGrid}>
            {DEPARTMENTS.map((dept) => {
              const isSelected = (formData.departments || []).includes(dept.value);
              return (
                <button
                  key={dept.value}
                  type="button"
                  className={`${styles.departmentChip} ${isSelected ? styles.departmentChipSelected : ''}`}
                  onClick={() => handleDepartmentToggle(dept.value)}
                  disabled={loading}
                >
                  <span className={styles.departmentCheckbox}>
                    {isSelected && '✓'}
                  </span>
                  <span className={styles.departmentLabel}>{dept.label}</span>
                </button>
              );
            })}
          </div>
          <p className={styles.hint}>
            Select all departments where this teacher can teach (optional)
          </p>
        </div>

        {/* Max Teaching Days & Load Units */}
        <div className={styles.row}>
          <div className={styles.field}>
            <Input
              label="Max Teaching Days"
              type="number"
              min="1"
              max="6"
              value={formData.max_teaching_days}
              onChange={(e) =>
                handleChange('max_teaching_days', parseInt(e.target.value) || 1)
              }
              error={errors.max_teaching_days}
              required
              disabled={loading}
            />
            <p className={styles.hint}>Days per week (1-6)</p>
          </div>

          <div className={styles.field}>
            <Input
              label="Max Load Units"
              type="number"
              min="1"
              step="0.5"
              value={formData.max_load_units}
              onChange={(e) =>
                handleChange('max_load_units', parseFloat(e.target.value) || 1)
              }
              error={errors.max_load_units}
              required
              disabled={loading}
            />
            <p className={styles.hint}>Maximum units to teach</p>
          </div>
        </div>

        {/* Info Box */}
        <div className={styles.infoBox}>
          <p className={styles.infoTitle}>ℹ️ Teaching Load Guidelines</p>
          <ul className={styles.infoList}>
            <li>
              <strong>Full-time:</strong> Typically 6 days/week, 24 units max
            </li>
            <li>
              <strong>Part-time:</strong> Flexible days/hours, lower load limits
            </li>
            <li>Departments help filter teachers when assigning subjects</li>
          </ul>
        </div>

        {/* Footer Buttons */}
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
            <FiSave /> {teacher ? 'Update Teacher' : 'Add Teacher'}
          </Button>
        </ModalFooter>

      </form>
    </Modal>
  );
}