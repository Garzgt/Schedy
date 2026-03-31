
'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import AssignmentList from './components/AssignmentList';
import AssignmentForm from './components/AssignmentForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { ToastContainer } from '@/components/ui/Toast';
import {
  getAssignments,
  createAssignment,
  deleteAssignment
} from './services/assignmentService';
import { getTeachers } from '../list/services/teacherService';
import { FiPlus, FiFilter } from 'react-icons/fi';
import styles from './page.module.css';

const PROGRAMS = ['BSIT', 'BSBA', 'BEED', 'BSHM'];

export default function SubjectAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers]       = useState([]);
  const [terms, setTerms]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [modalOpen, setModalOpen]     = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts]           = useState([]);

  // Filters
  const [filterTermId, setFilterTermId]         = useState('');
  const [filterTeacherId, setFilterTeacherId]   = useState('');
  const [filterProgram, setFilterProgram]       = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchTerms = useCallback(async () => {
    try {
      const res = await fetch('/api/academic-terms');
      const json = await res.json();
      if (res.ok) {
        setTerms(json.data || []);
        // Auto-select active term
        const active = (json.data || []).find((t) => t.status === 'active');
        if (active && !filterTermId) setFilterTermId(active.id);
      }
    } catch (err) {
      console.error('[SubjectAssignmentsPage] fetchTerms:', err);
    }
  }, []);

  const fetchTeachers = useCallback(async () => {
    const { data, error } = await getTeachers({ status: 'active' });
    if (!error) setTeachers(data || []);
  }, []);

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    const filters = {};
    if (filterTermId)    filters.term_id       = filterTermId;
    if (filterTeacherId) filters.teacher_id    = filterTeacherId;
    if (filterProgram)   filters.program_scope = filterProgram;

    const { data, error } = await getAssignments(filters);
    if (error) {
      addToast('Failed to load assignments.', 'error');
      setAssignments([]);
    } else {
      setAssignments(data || []);
    }
    setLoading(false);
  }, [filterTermId, filterTeacherId, filterProgram, addToast]);

  useEffect(() => {
    fetchTerms();
    fetchTeachers();
  }, [fetchTerms, fetchTeachers]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('teacher_assignments_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teacher_subject_assignments' },
        (payload) => {
          console.log('[Realtime] Assignments changed:', payload);
          fetchAssignments();
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchAssignments]);

  const handleAdd = () => setModalOpen(true);

  const handleDelete = (assignment) => setAssignmentToDelete(assignment);

  const confirmDelete = async () => {
    if (!assignmentToDelete) return;
    setDeleteLoading(true);
    const { error } = await deleteAssignment(assignmentToDelete.id);
    if (error) {
      addToast(error, 'error');
    } else {
      addToast('Assignment removed successfully.', 'success');
      fetchAssignments();
    }
    setDeleteLoading(false);
    setAssignmentToDelete(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);
    const { error } = await createAssignment(formData);
    if (error) {
      addToast(error, 'error');
    } else {
      addToast('Subject assigned successfully.', 'success');
      setModalOpen(false);
      fetchAssignments();
    }
    setFormLoading(false);
  };

  const clearFilters = () => {
    setFilterTeacherId('');
    setFilterProgram('');
    const active = terms.find((t) => t.status === 'active');
    setFilterTermId(active?.id || '');
  };

  const hasFilters = filterTeacherId || filterProgram;

  // Stats
  const uniqueTeachers = new Set(assignments.map((a) => a.teacher_id)).size;
  const uniqueSubjects = new Set(assignments.map((a) => a.subject_id)).size;
  const activeTermAssignments = assignments.filter(
    (a) => a.term?.status === 'active'
  ).length;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Subject Assignments"
        description="Assign subjects to teachers per academic term and program"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Assign Subject
          </Button>
        }
      />

      {/* Stats Bar */}
      <div className={styles.statsBar}>
        <div className={styles.stat}>
          <div className={styles.statIcon}>📋</div>
          <span className={styles.statValue}>{assignments.length}</span>
          <span className={styles.statLabel}>Total Assignments</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>👨‍🏫</div>
          <span className={styles.statValue}>{uniqueTeachers}</span>
          <span className={styles.statLabel}>Teachers Assigned</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>📚</div>
          <span className={styles.statValue}>{uniqueSubjects}</span>
          <span className={styles.statLabel}>Unique Subjects</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>✅</div>
          <span className={styles.statValue}>{activeTermAssignments}</span>
          <span className={styles.statLabel}>Active Term</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.filterIcon}>
          <FiFilter size={16} />
          <span>Filter:</span>
        </div>

        {/* Term Filter */}
        <select
          className={styles.filterSelect}
          value={filterTermId}
          onChange={(e) => setFilterTermId(e.target.value)}
        >
          <option value="">All Terms</option>
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.academic_year} - {t.semester} Sem
              {t.status === 'active' ? ' ✅' : ''}
            </option>
          ))}
        </select>

        {/* Teacher Filter */}
        <select
          className={styles.filterSelect}
          value={filterTeacherId}
          onChange={(e) => setFilterTeacherId(e.target.value)}
        >
          <option value="">All Teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>

        {/* Program Filter */}
        <select
          className={styles.filterSelect}
          value={filterProgram}
          onChange={(e) => setFilterProgram(e.target.value)}
        >
          <option value="">All Programs</option>
          {PROGRAMS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        {hasFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>
            Clear Filters
          </button>
        )}

        <div className={styles.countBadge}>
          {assignments.length} assignment{assignments.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <AssignmentList
          assignments={assignments}
          loading={loading}
          onDelete={handleDelete}
        />
      </div>

      {/* Assignment Form Modal */}
      <AssignmentForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        teachers={teachers}
        terms={terms}
        loading={formLoading}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!assignmentToDelete}
        onClose={() => setAssignmentToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove Assignment"
        message={`Are you sure you want to remove "${assignmentToDelete?.teacher?.name}" from "${assignmentToDelete?.subject?.subject_code} - ${assignmentToDelete?.subject?.title}"?`}
        confirmText="Remove"
        loading={deleteLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}