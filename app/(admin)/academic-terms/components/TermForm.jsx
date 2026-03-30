'use client';

import { useState, useEffect } from 'react';
import styles from './TermForm.module.css';

const SEMESTER_OPTIONS = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
];

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const defaultForm = {
  academic_year: '',
  semester: '',
  status: 'inactive',
};

export default function TermForm({ initialData, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setForm({
        academic_year: initialData.academic_year || '',
        semester: initialData.semester || '',
        status: initialData.status || 'inactive',
      });
    } else {
      setForm(defaultForm);
    }
    setErrors({});
  }, [initialData]);

  function validate() {
    const newErrors = {};
    const yearPattern = /^\d{4}-\d{4}$/;

    if (!form.academic_year.trim()) {
      newErrors.academic_year = 'Academic year is required.';
    } else if (!yearPattern.test(form.academic_year.trim())) {
      newErrors.academic_year = 'Format must be like 2025-2026.';
    } else {
      const parts = form.academic_year.trim().split('-');
      const startYear = parseInt(parts[0], 10);
      const endYear = parseInt(parts[1], 10);
      if (endYear !== startYear + 1) {
        newErrors.academic_year = 'End year must be exactly one year after start year.';
      }
    }

    if (!form.semester) {
      newErrors.semester = 'Semester is required.';
    }

    if (!form.status) {
      newErrors.status = 'Status is required.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  }

  const showActiveWarning = form.status === 'active';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={styles.form}
      aria-label={initialData ? 'Edit Academic Term Form' : 'Add Academic Term Form'}
    >
      <div className={styles.fields}>
        {/* Academic Year */}
        <div className={styles.fieldGroup}>
          <label htmlFor="academic_year" className={styles.label}>
            Academic Year
            <span className={styles.required} aria-hidden="true"> *</span>
          </label>
          <div className={styles.inputWrapper}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className={styles.inputIcon}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
              />
            </svg>
            <input
              id="academic_year"
              name="academic_year"
              type="text"
              className={`${styles.input} ${styles.inputWithIcon} ${errors.academic_year ? styles.inputError : ''}`}
              placeholder="e.g. 2025-2026"
              value={form.academic_year}
              onChange={handleChange}
              disabled={loading}
              aria-required="true"
              aria-invalid={!!errors.academic_year}
              aria-describedby={errors.academic_year ? 'academic_year_error' : 'academic_year_hint'}
              autoComplete="off"
            />
          </div>
          {errors.academic_year ? (
            <p id="academic_year_error" className={styles.errorMsg} role="alert">
              {errors.academic_year}
            </p>
          ) : (
            <p id="academic_year_hint" className={styles.hintMsg}>
              Enter the school year range (e.g. 2025-2026)
            </p>
          )}
        </div>

        {/* Semester */}
        <div className={styles.fieldGroup}>
          <label htmlFor="semester" className={styles.label}>
            Semester
            <span className={styles.required} aria-hidden="true"> *</span>
          </label>
          <select
            id="semester"
            name="semester"
            className={`${styles.select} ${errors.semester ? styles.inputError : ''}`}
            value={form.semester}
            onChange={handleChange}
            disabled={loading}
            aria-required="true"
            aria-invalid={!!errors.semester}
            aria-describedby={errors.semester ? 'semester_error' : undefined}
          >
            <option value="">Select Semester</option>
            {SEMESTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.semester && (
            <p id="semester_error" className={styles.errorMsg} role="alert">
              {errors.semester}
            </p>
          )}
        </div>

        {/* Status */}
        <div className={styles.fieldGroup}>
          <label htmlFor="status" className={styles.label}>
            Status
            <span className={styles.required} aria-hidden="true"> *</span>
          </label>
          <select
            id="status"
            name="status"
            className={`${styles.select} ${errors.status ? styles.inputError : ''}`}
            value={form.status}
            onChange={handleChange}
            disabled={loading}
            aria-required="true"
            aria-invalid={!!errors.status}
            aria-describedby={
              errors.status
                ? 'status_error'
                : showActiveWarning
                ? 'status_warning'
                : undefined
            }
          >
            <option value="">Select Status</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {errors.status && (
            <p id="status_error" className={styles.errorMsg} role="alert">
              {errors.status}
            </p>
          )}
          {showActiveWarning && !errors.status && (
            <div id="status_warning" className={styles.warningMsg} role="note" aria-live="polite">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className={styles.warningIcon}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
              <span>
                Setting this term as active will automatically deactivate all
                other terms.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className={styles.formFooter}>
        <button
          type="button"
          className={styles.cancelBtn}
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? (
            <span className={styles.btnLoading}>
              <span className={styles.spinner} aria-hidden="true" />
              Saving...
            </span>
          ) : initialData ? (
            'Save Changes'
          ) : (
            'Add Term'
          )}
        </button>
      </div>
    </form>
  );
}