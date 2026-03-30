'use client';

import { useState, useEffect } from 'react';
import { getUser } from '@/app/(auth)/login/services/authService';
import { supabase } from '@/lib/supabaseClient';
import { getInitials } from '@/utils/helpers';
import styles from './AdminHeader.module.css';

/**
 * props:
 *   onMenuClick - fn to toggle mobile sidebar
 */
export default function AdminHeader({ onMenuClick }) {
  const [adminName, setAdminName] = useState('Admin');
  const [avatar, setAvatar]       = useState(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const user = await getUser();
        if (!user) return;

        // fetch admin_profile for display name + avatar
        const { data } = await supabase
          .from('admin_profile')
          .select('full_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle();

        if (data) {
          setAdminName(data.full_name || 'Admin');
          setAvatar(data.avatar_url || null);
        }
      } catch (err) {
        console.error('[AdminHeader] profile fetch:', err);
      }
    }
    fetchProfile();
  }, []);

  return (
    <header className={styles.header}>
      {/* mobile hamburger */}
      <button
        className={styles.menuBtn}
        onClick={onMenuClick}
        aria-label="Toggle navigation"
      >
        <span className={styles.hamburger} aria-hidden="true" />
        <span className={styles.hamburger} aria-hidden="true" />
        <span className={styles.hamburger} aria-hidden="true" />
      </button>

      {/* spacer */}
      <div className="flex-1" />

      {/* right side: admin info */}
      <div className={styles.right}>
        <div className={styles.adminInfo}>
          <span className={styles.adminName}>{adminName}</span>
          <span className={styles.adminRole}>Administrator</span>
        </div>
        {/* avatar */}
        <div className={styles.avatar} aria-hidden="true">
          {avatar
            ? <img src={avatar} alt={adminName} className={styles.avatarImg} />
            : <span>{getInitials(adminName)}</span>
          }
        </div>
      </div>
    </header>
  );
}