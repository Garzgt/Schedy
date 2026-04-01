// app/(admin)/scheduling/conflicts/page.jsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import ConflictList from './components/ConflictList';
import Select from '@/components/ui/Select';
import Skeleton from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabaseClient';
import { getConflicts, getActiveTerms } from './services/conflictService';
import { FiFilter, FiAlertTriangle } from 'react-icons/fi';
import styles from './page.module.css';

export default function ConflictsPage() {
  const [loading, setLoading] = useState(true);
  const [conflicts, setConflicts] = useState([]);
  const [terms, setTerms] = useState([]);
  const [filters, setFilters] = useState({
    termId: '',
    isResolved: '',
    conflictType: '',
  });
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchTerms = useCallback(async () => {
    const { data } = await getActiveTerms();
    setTerms(data || []);
    if (data && data.length > 0) {
      setFilters((prev) => ({ ...prev, termId: data[0].id }));
    }
  }, []);

  const fetchConflicts = useCallback(async () => {
    if (!filters.termId) return;

    try {
      setLoading(true);
      const { data, error } = await getConflicts(filters);
      if (error) throw new Error(error);
      setConflicts(data || []);
    } catch (err) {
      console.error('[Conflicts] Error:', err);
      addToast('Failed to load conflicts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  useEffect(() => {
    fetchTerms();
  }, [fetchTerms]);

  useEffect(() => {
    fetchConflicts();
  }, [fetchConflicts]);

  // Realtime subscription
  useEffect(() => {
    if (!filters.termId) return;

    const channel = supabase
      .channel('conflicts_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'schedule_conflicts',
          filter: `term_id=eq.${filters.termId}`,
        },
        () => {
          console.log('[Realtime] schedule_conflicts changed');
          fetchConflicts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filters.termId, fetchConflicts]);

  const termOptions = [
    { value: '', label: '— Select Term —' },
    ...terms.map((t) => ({
      value: t.id,
      label: `${t.academic_year} - ${t.semester} Semester`,
    })),
  ];

  const resolvedOptions = [
    { value: '', label: 'All Conflicts' },
    { value: 'false', label: 'Unresolved Only' },
    { value: 'true', label: 'Resolved Only' },
  ];

  const typeOptions = [
    { value: '', label: 'All Types' },
    { value: 'teacher_conflict', label: 'Teacher Conflict' },
    { value: 'room_conflict', label: 'Room Conflict' },
    { value: 'section_conflict', label: 'Section Conflict' },
    { value: 'venue_mismatch', label: 'Venue Mismatch' },
    { value: 'invalid_assignment', label: 'Invalid Assignment' },
    { value: 'saturday_restriction', label: 'Saturday Restriction' },
  ];

  const unresolvedCount = conflicts.filter((c) => !c.is_resolved).length;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Schedule Conflicts"
        subtitle="Review and resolve scheduling conflicts"
      />

      {/* Filters */}
      <div className={styles.filterBar}>
        <div className={styles.filterHeader}>
          <FiFilter className={styles.filterIcon} />
          <h3 className={styles.filterTitle}>Filters</h3>
        </div>

        <div className={styles.filterGrid}>
          <div className={styles.filterField}>
            <label className={styles.filterLabel}>
              Academic Term <span className={styles.required}>*</span>
            </label>
            <Select
              value={filters.termId}
              onChange={(e) =>
                setFilters({ ...filters, termId: e.target.value })
              }
              options={termOptions}
            />
          </div>

          <div className={styles.filterField}>
            <label className={styles.filterLabel}>Status</label>
            <Select
              value={filters.isResolved}
              onChange={(e) =>
                setFilters({ ...filters, isResolved: e.target.value })
              }
              options={resolvedOptions}
              disabled={!filters.termId}
            />
          </div>

          <div className={styles.filterField}>
            <label className={styles.filterLabel}>Conflict Type</label>
            <Select
              value={filters.conflictType}
              onChange={(e) =>
                setFilters({ ...filters, conflictType: e.target.value })
              }
              options={typeOptions}
              disabled={!filters.termId}
            />
          </div>
        </div>

        {filters.termId && (
          <div className={styles.statsBar}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{conflicts.length}</span>
              <span className={styles.statLabel}>Total Conflicts</span>
            </div>
            <div className={styles.stat}>
              <span
                className={styles.statValue}
                style={{ color: '#ef4444' }}
              >
                {unresolvedCount}
              </span>
              <span className={styles.statLabel}>Unresolved</span>
            </div>
            <div className={styles.stat}>
              <span
                className={styles.statValue}
                style={{ color: '#22c55e' }}
              >
                {conflicts.length - unresolvedCount}
              </span>
              <span className={styles.statLabel}>Resolved</span>
            </div>
          </div>
        )}
      </div>

      {/* Conflicts List */}
      {loading ? (
        <div className={styles.skeletonWrapper}>
          <Skeleton height={400} />
        </div>
      ) : (
        <ConflictList
          conflicts={conflicts}
          onRefresh={fetchConflicts}
          addToast={addToast}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}