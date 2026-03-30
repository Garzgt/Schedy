'use client';

import { useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import ProgramList from './components/ProgramList';
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';
import { Toast, ToastContainer } from '@/components/ui/Toast';
import { programService } from './services/programService';
import styles from './page.module.css';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const fetchPrograms = useCallback(async () => {
    setLoading(true);
    const { data, error } = await programService.getAll();

    if (error) {
      addToast({
        type: 'error',
        message: 'Failed to load programs. Please refresh the page.'
      });
      setPrograms([]);
    } else {
      setPrograms(data || []);
    }

    setLoading(false);
  }, [addToast]);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  return (
    <div className={styles.container}>
      <PageHeader
        title="Programs"
        description="Official degree programs offered at PSU Sto. Tomas Campus"
      />

      <div className={styles.content}>
        {loading ? (
          <div className={styles.skeletonGrid}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : programs.length === 0 ? (
          <EmptyState
            title="No Programs Found"
            description="Official programs will appear here."
            icon="🎓"
          />
        ) : (
          <ProgramList programs={programs} />
        )}
      </div>

     
<ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}