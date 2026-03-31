'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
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
import { FiFilter, FiSearch } from 'react-icons/fi';
import styles from './page.module.css';

export default function SubjectAssignmentsPage() {
  const [assignments, setAssignments]               = useState([]);
  const [teachers, setTeachers]                     = useState([]);
  const [terms, setTerms]                           = useState([]);
  const [loading, setLoading]                       = useState(true);
  const [modalOpen, setModalOpen]                   = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState(null);
  const [formLoading, setFormLoading]               = useState(false);
  const [deleteLoading, setDeleteLoading]           = useState(false);
  const [toasts, setToasts]                         = useState([]);

  // Pre-selected teacher for adding from card
  const [preSelectedTeacher, setPreSelectedTeacher] = useState(null);

  // Filters
  const [filterTermId, setFilterTermId]         = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [searchQuery, setSearchQuery]           = useState('');
  const [debouncedSearch, setDebouncedSearch]   = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce search (500ms)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchTerms = useCallback(async () => {
    try {
      const res  = await fetch('/api/academic-terms');
      const json = await res.json();
      if (res.ok) {
        setTerms(json.data || []);
        const active = (json.data || []).find((t) => t.status === 'active');
        if (active) setFilterTermId(active.id);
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
    if (filterTermId) filters.term_id = filterTermId;
    if (debouncedSearch) filters.search = debouncedSearch;
    if (filterDepartment && filterDepartment !== 'all') {
      filters.department = filterDepartment;
    }

    const { data, error } = await getAssignments(filters);
    if (error) {
      addToast('Failed to load assignments.', 'error');
      setAssignments([]);
    } else {
      setAssignments(data || []);
    }
    setLoading(false);
  }, [filterTermId, debouncedSearch, filterDepartment, addToast]);

  useEffect(() => {
    fetchTerms();
    fetchTeachers();
  }, [fetchTerms, fetchTeachers]);

  useEffect(() => { fetchAssignments(); }, [fetchAssignments]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('teacher_assignments_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teacher_subject_assignments' },
        () => fetchAssignments()
      )
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [fetchAssignments]);

  const handleAddFromCard = (teacher) => {
    setPreSelectedTeacher(teacher);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setPreSelectedTeacher(null);
  };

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

  // ✅ Handle multi-subject assignment
  const handleSubmit = async (formData) => {
    setFormLoading(true);
    const result = await createAssignment(formData);

    if (result.error) {
      addToast(result.error, 'error');
    } else {
      // Show success with details
      addToast(
        result.message ||
        `Successfully assigned ${result.count} subject${result.count !== 1 ? 's' : ''}.`,
        'success'
      );
      // Warn if some were skipped
      if (result.skipped > 0) {
        addToast(
          `${result.skipped} subject${result.skipped !== 1 ? 's were' : ' was'} already assigned and skipped.`,
          'warning'
        );
      }
      handleCloseModal();
      fetchAssignments();
    }
    setFormLoading(false);
  };

  const clearFilters = () => {
    setFilterDepartment('all');
    setSearchQuery('');
    setDebouncedSearch('');
    const active = terms.find((t) => t.status === 'active');
    setFilterTermId(active?.id || '');
  };

  const hasActiveFilters = filterDepartment !== 'all' || debouncedSearch;

  // Filter teachers client-side
  const filteredTeachers = teachers.filter((teacher) => {
    if (debouncedSearch) {
      if (!teacher.name?.toLowerCase().includes(
        debouncedSearch.toLowerCase()
      )) return false;
    }
    if (filterDepartment && filterDepartment !== 'all') {
      if (!teacher.departments?.includes(filterDepartment)) return false;
    }
    return true;
  });

  // Stats
  const uniqueTeachers  = new Set(assignments.map((a) => a.teacher_id)).size;
  const uniqueSubjects  = new Set(assignments.map((a) => a.subject_id)).size;
  const activeTermCount = assignments.filter(
    (a) => a.term?.status === 'active'
  ).length;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Subject Assignments"
        description="Assign subjects to teachers per academic term. Click on a teacher card to add subjects."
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
          <span className={styles.statValue}>{activeTermCount}</span>
          <span className={styles.statLabel}>Active Term</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.searchBox}>
          <FiSearch className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search teachers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterIcon}>
          <FiFilter size={16} />
          <span>Filter:</span>
        </div>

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

        <select
          className={styles.filterSelect}
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
        >
          <option value="all">All Departments</option>
          <option value="BSIT">BSIT</option>
          <option value="BSBA">BSBA</option>
          <option value="BEED">BEED</option>
          <option value="BSHM">BSHM</option>
        </select>

        {hasActiveFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>
            Clear Filters
          </button>
        )}

        <div className={styles.countBadge}>
          {filteredTeachers.length} teacher{filteredTeachers.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <AssignmentList
          assignments={assignments}
          teachers={filteredTeachers}
          loading={loading}
          onDelete={handleDelete}
          onAdd={handleAddFromCard}
        />
      </div>

      {/* Assignment Form Modal */}
      <AssignmentForm
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        teachers={teachers}
        terms={terms}
        preSelectedTeacher={preSelectedTeacher}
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

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}