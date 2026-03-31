'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import TeacherList from './components/TeacherList';
import TeacherForm from './components/TeacherForm';
import DeleteTeacherDialog from './components/DeleteTeacherDialog';
import EmptyState from '@/components/ui/EmptyState';
import { ToastContainer } from '@/components/ui/Toast';
import {
  getTeachers,
  createTeacher,
  updateTeacher,
  checkTeacherDelete,
  forceDeleteTeacher
} from './services/teacherService';
import { FiFilter, FiUserPlus, FiSearch } from 'react-icons/fi';
import styles from './page.module.css';

export default function TeacherListPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Delete state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [teacherToDelete, setTeacherToDelete] = useState(null);
  const [deleteReferences, setDeleteReferences] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmploymentType, setFilterEmploymentType] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    const filters = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterEmploymentType) filters.employment_type = filterEmploymentType;
    if (filterDepartment) filters.department = filterDepartment;
    if (debouncedSearch.trim()) filters.search = debouncedSearch.trim();

    const { data, error } = await getTeachers(filters);
    if (error) {
      addToast('Failed to load teachers.', 'error');
      setTeachers([]);
    } else {
      setTeachers(data || []);
    }
    setLoading(false);
  }, [filterStatus, filterEmploymentType, filterDepartment, debouncedSearch, addToast]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('teachers_list_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teachers' },
        (payload) => {
          console.log('[Realtime] Teachers changed:', payload);
          fetchTeachers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTeachers]);

  const handleAdd = () => {
    setSelectedTeacher(null);
    setModalOpen(true);
  };

  const handleEdit = (teacher) => {
    setSelectedTeacher(teacher);
    setModalOpen(true);
  };

  // Handle delete click - check references first
  const handleDelete = async (teacher) => {
    setTeacherToDelete(teacher);
    setDeleteLoading(true);
    setDeleteDialogOpen(true);

    const result = await checkTeacherDelete(teacher.id);

    if (result.error) {
      addToast(result.error, 'error');
      setDeleteDialogOpen(false);
      setTeacherToDelete(null);
    } else if (result.canDelete) {
      // Teacher was already deleted (no references)
      addToast('Teacher deleted successfully.', 'success');
      setDeleteDialogOpen(false);
      setTeacherToDelete(null);
      fetchTeachers();
    } else {
      // Has references - show dialog with details
      setDeleteReferences(result.references);
    }

    setDeleteLoading(false);
  };

  // Handle confirm delete (force or normal)
  const handleConfirmDelete = async (isForce) => {
    if (!teacherToDelete) return;
    setDeleteLoading(true);

    if (isForce) {
      const { error } = await forceDeleteTeacher(teacherToDelete.id);
      if (error) {
        addToast(error, 'error');
      } else {
        addToast(
          `Teacher "${teacherToDelete.name}" and all related records deleted successfully.`,
          'success'
        );
        fetchTeachers();
      }
    }

    setDeleteLoading(false);
    setDeleteDialogOpen(false);
    setTeacherToDelete(null);
    setDeleteReferences(null);
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setTeacherToDelete(null);
    setDeleteReferences(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);
    let result;
    if (selectedTeacher) {
      result = await updateTeacher(selectedTeacher.id, formData);
    } else {
      result = await createTeacher(formData);
    }

    if (result.error) {
      addToast(result.error, 'error');
    } else {
      addToast(
        selectedTeacher
          ? 'Teacher updated successfully.'
          : 'Teacher added successfully.',
        'success'
      );
      setModalOpen(false);
      fetchTeachers();
    }
    setFormLoading(false);
  };

  const clearFilters = () => {
    setFilterStatus('');
    setFilterEmploymentType('');
    setFilterDepartment('');
    setSearchQuery('');
    setDebouncedSearch('');
  };

  const hasFilters = filterStatus || filterEmploymentType || filterDepartment || searchQuery;
  const activeCount = teachers.filter((t) => t.status === 'active').length;
  const fullTimeCount = teachers.filter((t) => t.employment_type === 'full_time').length;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Teachers"
        description="Manage teacher profiles, employment details, and load limits"
        actions={
          <Button onClick={handleAdd}>
            <FiUserPlus /> Add Teacher
          </Button>
        }
      />

      {/* Stats Bar */}
      <div className={styles.statsBar}>
        <div className={styles.stat}>
          <div className={styles.statIcon}>👨‍🏫</div>
          <span className={styles.statValue}>{teachers.length}</span>
          <span className={styles.statLabel}>Total Teachers</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>✅</div>
          <span className={styles.statValue}>{activeCount}</span>
          <span className={styles.statLabel}>Active</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>💼</div>
          <span className={styles.statValue}>{fullTimeCount}</span>
          <span className={styles.statLabel}>Full-time</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>🕐</div>
          <span className={styles.statValue}>{teachers.length - fullTimeCount}</span>
          <span className={styles.statLabel}>Part-time</span>
        </div>
      </div>

      {/* Filter Bar (with Search Inside) */}
      <div className={styles.filterBar}>
        {/* Search Input */}
        <div className={styles.searchInputWrapper}>
          <FiSearch className={styles.searchIcon} size={16} />
          <input
            type="text"
            placeholder="Search teachers..."
            className={styles.searchInput}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className={styles.searchClear}
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Icon */}
        <div className={styles.filterIcon}>
          <FiFilter size={16} />
          <span>Filter:</span>
        </div>

        {/* Status Filter */}
        <select
          className={styles.filterSelect}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {/* Employment Type Filter */}
        <select
          className={styles.filterSelect}
          value={filterEmploymentType}
          onChange={(e) => setFilterEmploymentType(e.target.value)}
        >
          <option value="">All Employment Types</option>
          <option value="full_time">Full-time</option>
          <option value="part_time">Part-time</option>
        </select>

        {/* Department Filter */}
        <select
          className={styles.filterSelect}
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
        >
          <option value="">All Departments</option>
          <option value="BSIT">BSIT</option>
          <option value="BSBA">BSBA</option>
          <option value="BEED">BEED</option>
          <option value="BSHM">BSHM</option>
        </select>

        {/* Clear Button */}
        {hasFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>
            Clear All
          </button>
        )}

        {/* Count Badge */}
        <div className={styles.countBadge}>
          {teachers.length} teacher{teachers.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {!loading && teachers.length === 0 ? (
          <EmptyState
            title="No Teachers Found"
            description={
              hasFilters
                ? 'No teachers match your search or filters. Try adjusting them.'
                : 'Add your first teacher to get started.'
            }
            icon="👨‍🏫"
            action={
              !hasFilters ? (
                <Button onClick={handleAdd}>
                  <FiUserPlus /> Add Teacher
                </Button>
              ) : null
            }
          />
        ) : (
          <TeacherList
            teachers={teachers}
            onEdit={handleEdit}
            onDelete={handleDelete}
            loading={loading}
          />
        )}
      </div>

      {/* Teacher Form Modal */}
      <TeacherForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        teacher={selectedTeacher}
        loading={formLoading}
      />

      {/* Delete Teacher Dialog (Advanced) */}
      <DeleteTeacherDialog
        isOpen={deleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDelete}
        teacher={teacherToDelete}
        references={deleteReferences}
        loading={deleteLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}