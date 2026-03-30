'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSession } from '@/app/(auth)/login/services/authService';
import { supabase } from '@/lib/supabaseClient';
import AdminSidebar from '@/components/layout/AdminSidebar';
import AdminHeader from '@/components/layout/AdminHeader';
import { ToastContainer } from '@/components/ui/Toast';
import { useToast } from '@/hooks/useToast';
import styles from './layout.module.css';

export default function AdminLayout({ children }) {
  const router = useRouter();
  const { toasts, toast, dismissToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const session = await getSession();
      if (!session) {
        router.replace('/login');
      } else {
        setAuthChecked(true);
      }
    }
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          const currentSession = await getSession();
          if (!currentSession) {
            router.replace('/login');
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [router]);

  function closeSidebar() { setSidebarOpen(false); }

  if (!authChecked) {
    return (
      <div className={styles.authLoading}>
        <div className={styles.authSpinner} aria-label="Checking session..." />
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      {sidebarOpen && (
        <div
          className={styles.overlay}
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <div className={`${styles.sidebarWrapper} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <AdminSidebar onClose={closeSidebar} />
      </div>

      <div className={styles.main}>
        <AdminHeader onMenuClick={() => setSidebarOpen((p) => !p)} />
        <div className={styles.content}>
          {children}
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}