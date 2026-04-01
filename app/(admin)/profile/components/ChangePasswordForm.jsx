'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import styles from './ChangePasswordForm.module.css';

export default function ChangePasswordForm({ onChangePassword, loading }) {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (
      formData.currentPassword &&
      formData.newPassword &&
      formData.currentPassword === formData.newPassword
    ) {
      newErrors.newPassword = 'New password must be different from current password';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const success = await onChangePassword(
      formData.currentPassword,
      formData.newPassword
    );

    if (success) {
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPasswords({
        current: false,
        new: false,
        confirm: false
      });
    }
  };

  const getPasswordStrength = (password) => {
    if (!password) return null;
    if (password.length < 8) return 'weak';
    if (password.length < 12) return 'medium';
    return 'strong';
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);

  return (
    <form onSubmit={handleSubmit} className={styles.form}>

      {/* Info Box */}
      <div className={styles.infoBox}>
        <FiLock className={styles.infoIcon} />
        <p className={styles.infoText}>
          Choose a strong password with at least 8 characters.
          Include a mix of letters, numbers, and symbols.
        </p>
      </div>

      <div className={styles.fields}>

        {/* Current Password */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            Current Password
            <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              name="currentPassword"
              type={showPasswords.current ? 'text' : 'password'}
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="Enter current password"
              className={`${styles.input} ${errors.currentPassword ? styles.inputError : ''}`}
              disabled={loading}
            />
            <button
              type="button"
              className={styles.toggleBtn}
              onClick={() => togglePasswordVisibility('current')}
              tabIndex={-1}
            >
              {showPasswords.current
                ? <FiEyeOff size={18} />
                : <FiEye size={18} />
              }
            </button>
          </div>
          {errors.currentPassword && (
            <p className={styles.errorText}>{errors.currentPassword}</p>
          )}
        </div>

        {/* New Password */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            New Password
            <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              name="newPassword"
              type={showPasswords.new ? 'text' : 'password'}
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="Enter new password (min 8 characters)"
              className={`${styles.input} ${errors.newPassword ? styles.inputError : ''}`}
              disabled={loading}
            />
            <button
              type="button"
              className={styles.toggleBtn}
              onClick={() => togglePasswordVisibility('new')}
              tabIndex={-1}
            >
              {showPasswords.new
                ? <FiEyeOff size={18} />
                : <FiEye size={18} />
              }
            </button>
          </div>
          {errors.newPassword && (
            <p className={styles.errorText}>{errors.newPassword}</p>
          )}
        </div>

        {/* Password Strength */}
        {formData.newPassword && (
          <div className={styles.strengthIndicator}>
            <span className={styles.strengthLabel}>Strength:</span>
            <div className={styles.strengthBar}>
              <div className={`${styles.strengthFill} ${styles[passwordStrength]}`} />
            </div>
            <span className={`${styles.strengthText} ${styles[passwordStrength]}`}>
              {passwordStrength === 'weak' && 'Weak'}
              {passwordStrength === 'medium' && 'Medium'}
              {passwordStrength === 'strong' && 'Strong'}
            </span>
          </div>
        )}

        {/* Confirm Password */}
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            Confirm New Password
            <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              name="confirmPassword"
              type={showPasswords.confirm ? 'text' : 'password'}
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter new password"
              className={`${styles.input} ${errors.confirmPassword ? styles.inputError : ''}`}
              disabled={loading}
            />
            <button
              type="button"
              className={styles.toggleBtn}
              onClick={() => togglePasswordVisibility('confirm')}
              tabIndex={-1}
            >
              {showPasswords.confirm
                ? <FiEyeOff size={18} />
                : <FiEye size={18} />
              }
            </button>
          </div>
          {errors.confirmPassword && (
            <p className={styles.errorText}>{errors.confirmPassword}</p>
          )}
        </div>

      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <Button
          type="submit"
          disabled={loading}
          loading={loading}
        >
          {loading ? (
            <>
              <LoadingSpinner size="sm" />
              Changing Password...
            </>
          ) : (
            'Change Password'
          )}
        </Button>
      </div>

    </form>
  );
}