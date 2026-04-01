'use client';

import { useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import Card from '@/components/ui/Card';
import ProfileForm from './components/ProfileForm';
import ChangePasswordForm from './components/ChangePasswordForm';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { profileService } from './services/profileService';
import styles from './page.module.css';

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    const { data, error } = await profileService.getProfile();

    if (error) {
      addToast({
        type: 'error',
        message: 'Failed to load profile'
      });
      setProfile(null);
    } else {
      setProfile(data);
    }

    setLoading(false);
  }, [addToast]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleUpdateProfile = async (formData) => {
    setUpdateLoading(true);
    const { data, error } = await profileService.updateProfile(formData);

    if (error) {
      addToast({
        type: 'error',
        message: error
      });
    } else {
      setProfile(data);
      addToast({
        type: 'success',
        message: 'Profile updated successfully'
      });
    }

    setUpdateLoading(false);
  };

  const handleChangePassword = async (currentPassword, newPassword) => {
    setPasswordLoading(true);
    const { error } = await profileService.changePassword(currentPassword, newPassword);

    if (error) {
      addToast({
        type: 'error',
        message: error
      });
      setPasswordLoading(false);
      return false;
    } else {
      addToast({
        type: 'success',
        message: 'Password changed successfully'
      });
      setPasswordLoading(false);
      return true;
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Profile"
        description="Manage your account settings and password"
      />

      <div className={styles.content}>
        {loading ? (
          <div className={styles.skeletonGrid}>
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className={styles.grid}>
            {/* Profile Information Card */}
            <Card className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>👤 Profile Information</h3>
                <p className={styles.cardSubtitle}>
                  Update your personal details and avatar
                </p>
              </div>
              <div className={styles.cardBody}>
                <ProfileForm
                  profile={profile}
                  onUpdate={handleUpdateProfile}
                  loading={updateLoading}
                />
              </div>
            </Card>

            {/* Change Password Card */}
            <Card className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>🔐 Change Password</h3>
                <p className={styles.cardSubtitle}>
                  Update your password to keep your account secure
                </p>
              </div>
              <div className={styles.cardBody}>
                <ChangePasswordForm
                  onChangePassword={handleChangePassword}
                  loading={passwordLoading}
                />
              </div>
            </Card>
          </div>
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}