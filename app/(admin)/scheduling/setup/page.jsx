// app/(admin)/scheduling/setup/page.jsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/shared/PageHeader';
import SetupForm from './components/SetupForm';
import Skeleton from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { getActiveTermWithData } from './services/setupService';
import styles from './page.module.css';

export default function ScheduleSetupPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [activeTerm, setActiveTerm] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [sections, setSections] = useState([]);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await getActiveTermWithData();
      if (error) throw new Error(error);

      setActiveTerm(data.term);
      setPrograms(data.programs);
      setSections(data.sections);
    } catch (err) {
      console.error('[ScheduleSetup] Error:', err);
      addToast('Failed to load setup data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleProceedToGenerate = (config) => {
    // Store config in sessionStorage and navigate to generate page
    sessionStorage.setItem('scheduleConfig', JSON.stringify(config));
    router.push('/scheduling/generate');
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Schedule Setup"
          subtitle="Configure generation parameters"
        />
        <div className={styles.skeletonWrapper}>
          <Skeleton height={400} />
        </div>
      </div>
    );
  }

  if (!activeTerm) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Schedule Setup"
          subtitle="Configure generation parameters"
        />
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>
            No active academic term found. Please activate a term first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Schedule Setup"
        subtitle={`Configure generation for ${activeTerm.academic_year} - ${activeTerm.semester} Semester`}
      />

      <SetupForm
        activeTerm={activeTerm}
        programs={programs}
        sections={sections}
        onProceed={handleProceedToGenerate}
        addToast={addToast}
      />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}