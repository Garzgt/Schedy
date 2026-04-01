'use client';

import { useState, useEffect } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import AvatarUpload from '@/components/ui/AvatarUpload';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import styles from './ProfileForm.module.css';

export default function ProfileForm({ profile, onUpdate, loading }) {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    avatar_url: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        email: profile.email || '',
        avatar_url: profile.avatar_url || ''
      });
    }
  }, [profile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // AvatarUpload calls this with the public URL after upload
  const handleAvatarUpload = (url) => {
    setFormData((prev) => ({ ...prev, avatar_url: url }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onUpdate(formData);
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>

      {/* Avatar Upload Section */}
      <div className={styles.avatarSection}>
        <AvatarUpload
          currentUrl={formData.avatar_url}
          onUpload={handleAvatarUpload}
          bucket="admin-avatars"
          folder="avatars"
        />
        <p className={styles.avatarHint}>
          JPG, PNG, or WEBP • Max 2MB
        </p>
      </div>

      {/* Form Fields */}
      <div className={styles.fields}>
        <Input
          label="Full Name"
          name="full_name"
          value={formData.full_name}
          onChange={handleChange}
          error={errors.full_name}
          placeholder="Enter your full name"
          required
          disabled={loading}
        />

        <Input
          label="Email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="Enter your email"
          required
          disabled={loading}
        />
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
              Saving...
            </>
          ) : (
            'Save Changes'
          )}
        </Button>
      </div>

    </form>
  );
}