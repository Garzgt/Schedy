'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { FiUpload, FiUser, FiX, FiCheck } from 'react-icons/fi';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import styles from './AvatarUpload.module.css';

/**
 * AvatarUpload Component
 * Handles image upload to Supabase Storage
 * 
 * Props:
 *   currentUrl - string (existing avatar URL)
 *   onUpload   - function(url) (callback when upload succeeds)
 *   bucket     - string (storage bucket name, e.g., 'teacher-avatars')
 *   folder     - string (folder path in bucket, e.g., 'avatars')
 */
export default function AvatarUpload({ currentUrl, onUpload, bucket, folder = '' }) {
  const [preview, setPreview] = useState(currentUrl || null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef(null);

  // Allowed image types
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_SIZE = 2 * 1024 * 1024; // 2MB

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess(false);

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Invalid file type. Only JPG, PNG, and WebP are allowed.');
      return;
    }

    // Validate file size
    if (file.size > MAX_SIZE) {
      setError('File too large. Maximum size is 2MB.');
      return;
    }

    // Show preview immediately
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);

    // Upload to Supabase Storage
    await uploadFile(file);
  };

  const uploadFile = async (file) => {
    try {
      setUploading(true);
      setError('');

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = folder ? `${folder}/${fileName}` : fileName;

      // Upload to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      // Call parent callback with URL
      onUpload(publicUrl);
      setSuccess(true);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('[AvatarUpload] Upload error:', err);
      setError(err.message || 'Failed to upload image.');
      setPreview(currentUrl || null); // Revert preview on error
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onUpload(''); // Clear avatar URL
    setSuccess(false);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={styles.container}>
      {/* Avatar Display */}
      <div className={styles.avatarWrapper}>
        {preview ? (
          <img src={preview} alt="Avatar preview" className={styles.avatar} />
        ) : (
          <div className={styles.placeholder}>
            <FiUser size={48} />
          </div>
        )}

        {/* Loading Overlay */}
        {uploading && (
          <div className={styles.loadingOverlay}>
            <LoadingSpinner size="sm" />
          </div>
        )}

        {/* Success Checkmark */}
        {success && !uploading && (
          <div className={styles.successOverlay}>
            <FiCheck size={32} />
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className={styles.actions}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className={styles.hiddenInput}
          disabled={uploading}
        />

        <button
          type="button"
          onClick={handleClick}
          className={styles.uploadBtn}
          disabled={uploading}
        >
          <FiUpload size={16} />
          {preview ? 'Change Photo' : 'Upload Photo'}
        </button>

        {preview && !uploading && (
          <button
            type="button"
            onClick={handleRemove}
            className={styles.removeBtn}
            disabled={uploading}
          >
            <FiX size={16} />
            Remove
          </button>
        )}
      </div>

      {/* Status Messages */}
      {error && (
        <div className={styles.error}>
          <span>⚠️ {error}</span>
        </div>
      )}

      {success && !error && (
        <div className={styles.success}>
          <FiCheck size={14} />
          <span>Upload successful!</span>
        </div>
      )}
    </div>
  );
}