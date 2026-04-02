// app/(admin)/scheduling/manage/page.jsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import ScheduleFilterBar from './components/ScheduleFilterBar';
import ScheduleTable from './components/ScheduleTable';
import ScheduleEditModal from './components/ScheduleEditModal';
import ScheduleBulkDeleteModal from './components/ScheduleBulkDeleteModal';
import Skeleton from '@/components/ui/Skeleton';
import Button from '@/components/ui/Button';
import { ToastContainer } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabaseClient';
import {
  getScheduleEntries,
  deleteScheduleEntry,
} from './services/manageService';
import styles from './page.module.css';

export default function ManageSchedulesPage() {
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState([]);
  const [extraSubjects, setExtraSubjects] = useState([]);
  const [filters, setFilters] = useState({
    termId: '',
    programId: '',
    sectionId: '',
    teacherId: '',
    venueId: '',
    day: '',
  });

  const [editEntry, setEditEntry] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchEntries = useCallback(async () => {
    if (!filters.termId) {
      setEntries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await getScheduleEntries(filters);
      if (error) throw new Error(error);
      setEntries(data || []);
    } catch (err) {
      console.error('[ManageSchedules] Error:', err);
      addToast('Failed to load schedule entries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  const fetchNstpSubjects = useCallback(async () => {
    if (!filters.termId || !filters.sectionId) {
      setExtraSubjects([]);
      return;
    }

    try {
      const [sectionRes, termRes] = await Promise.all([
        fetch(`/api/sections/${filters.sectionId}`),
        fetch(`/api/academic-terms/${filters.termId}`),
      ]);

      const [sectionJson, termJson] = await Promise.all([
        sectionRes.json(),
        termRes.json(),
      ]);

      if (!sectionRes.ok) throw new Error(sectionJson.error || 'Failed to fetch section.');
      if (!termRes.ok) throw new Error(termJson.error || 'Failed to fetch term.');

      const section = sectionJson.data;
      const term = termJson.data;

      if (!section || String(section.year_level) !== '1') {
        setExtraSubjects([]);
        return;
      }

      const subjectUrl = new URL('/api/subjects', window.location.origin);
      subjectUrl.searchParams.set('curriculum_version_id', section.curriculum_version_id);
      subjectUrl.searchParams.set('year_level', '1');
      subjectUrl.searchParams.set('semester', term.semester);

      const subjectsRes = await fetch(subjectUrl.toString());
      const subjectsJson = await subjectsRes.json();

      if (!subjectsRes.ok) {
        throw new Error(subjectsJson.error || 'Failed to fetch subjects.');
      }

      const nstpSubjects = (subjectsJson.data || []).filter(
        (subject) => subject.subject_type === 'nstp'
      );

      setExtraSubjects(nstpSubjects);
    } catch (err) {
      console.error('[ManageSchedules] NSTP fetch error:', err);
      setExtraSubjects([]);
      addToast('Failed to load NSTP subject list.', 'error');
    }
  }, [filters.sectionId, filters.termId, addToast]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    fetchNstpSubjects();
  }, [fetchNstpSubjects]);

  // Realtime subscription
  useEffect(() => {
    if (!filters.termId) return;

    const channel = supabase
      .channel('manage_schedule_entries')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'schedule_entries',
          filter: `term_id=eq.${filters.termId}`,
        },
        () => {
          console.log('[Realtime] schedule_entries changed');
          fetchEntries();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filters.termId, fetchEntries]);

  const handleEdit = (entry) => {
    setEditEntry(entry);
  };

  const handleDelete = async (entry) => {
    setDeleteConfirm(entry);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;

    try {
      const { error } = await deleteScheduleEntry(deleteConfirm.id);
      if (error) throw new Error(error);
      addToast('Schedule entry deleted successfully.', 'success');
      setDeleteConfirm(null);
      fetchEntries();
    } catch (err) {
      console.error('[ManageSchedules] Delete error:', err);
      addToast('Failed to delete entry.', 'error');
    }
  };

  const handleUpdateSuccess = () => {
    addToast('Schedule entry updated successfully.', 'success');
    setEditEntry(null);
    fetchEntries();
  };


  // Get selected section name for table header
  const getSelectedSectionName = () => {
    if (!filters.sectionId) return null;
    const firstEntry = entries.find((e) => e.section?.section_name);
    return firstEntry?.section?.section_name || null;
  };



  return (
    <div className={styles.page}>
      <PageHeader
        title="Manage Schedules"
        subtitle="View, edit, and delete generated schedule entries"
      />

      <ScheduleFilterBar
        filters={filters}
        onFilterChange={setFilters}
        entriesCount={entries.length}
      />

      <div className={styles.actionsRow}>
        <Button
          variant="danger"
          onClick={() => setBulkDeleteOpen(true)}
          disabled={!filters.termId}
        >
          Delete Schedules
        </Button>
      </div>

      {loading ? (
        <div className={styles.skeletonWrapper}>
          <Skeleton height={600} />
        </div>
      ) : (
        <ScheduleTable
          entries={entries}
          sectionName={getSelectedSectionName()}
          showSection={!!filters.teacherId}
          extraSubjects={extraSubjects}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {/* Edit Modal */}
      {editEntry && (
        <ScheduleEditModal
          entry={editEntry}
          onClose={() => setEditEntry(null)}
          onSuccess={handleUpdateSuccess}
          addToast={addToast}
        />
      )}

      {bulkDeleteOpen && (
        <ScheduleBulkDeleteModal
          isOpen={bulkDeleteOpen}
          onClose={() => setBulkDeleteOpen(false)}
          termId={filters.termId}
          filters={filters}
          addToast={addToast}
          onSuccess={fetchEntries}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className={styles.overlay} onClick={() => setDeleteConfirm(null)}>
          <div
            className={styles.confirmDialog}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={styles.confirmTitle}>Delete Schedule Entry?</h3>
            <p className={styles.confirmText}>
              Are you sure you want to delete this entry? This action cannot be
              undone.
            </p>
            <div className={styles.confirmActions}>
              <button
                className={styles.cancelButton}
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button className={styles.deleteButton} onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}