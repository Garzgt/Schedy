'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import TeacherList from './components/TeacherList';
import TeacherForm from './components/TeacherForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import { ToastContainer } from '@/components/ui/Toast';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher } from './services/teacherService';
import { FiPlus, FiFilter, FiUserPlus } from 'react-icons/fi';
import styles from './page.module.css';

export default function TeacherListPage() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherToDelete, setTeacherToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmploymentType, setFilterEmploymentType] = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    const filters = {};
    if (filterStatus) filters.status = filterStatus;
    if (filterEmploymentType) filters.employment_type = filterEmploymentType;

    const { data, error } = await getTeachers(filters);
    if (error) {
      addToast('Failed to load teachers.', 'error');
      setTeachers([]);
    } else {
      setTeachers(data || []);
    }
    setLoading(false);
  }, [filterStatus, filterEmploymentType, addToast]);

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

  const handleDelete = (teacher) => {
    setTeacherToDelete(teacher);
  };

  const confirmDelete = async () => {
    if (!teacherToDelete) return;
    setDeleteLoading(true);
    const { error } = await deleteTeacher(teacherToDelete.id);
    if (error) {
      addToast(error, 'error');
    } else {
      addToast('Teacher deleted successfully.', 'success');
      fetchTeachers();
    }
    setDeleteLoading(false);
    setTeacherToDelete(null);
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
  };

  const hasFilters = filterStatus || filterEmploymentType;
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
    <span className={styles.statValue}>{teachers.length}</span>
    <span className={styles.statLabel}>Total Teachers</span>
  </div>
  <div className={styles.stat}>
    <span className={styles.statValue}>{activeCount}</span>
    <span className={styles.statLabel}>Active</span>
  </div>
  <div className={styles.stat}>
    <span className={styles.statValue}>{fullTimeCount}</span>
    <span className={styles.statLabel}>Full-time</span>
  </div>
  <div className={styles.stat}>
    <span className={styles.statValue}>{teachers.length - fullTimeCount}</span>
    <span className={styles.statLabel}>Part-time</span>
  </div>
</div>

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.filterIcon}>
          <FiFilter size={16} />
          <span>Filter:</span>
        </div>

        <select
          className={styles.filterSelect}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <select
          className={styles.filterSelect}
          value={filterEmploymentType}
          onChange={(e) => setFilterEmploymentType(e.target.value)}
        >
          <option value="">All Employment Types</option>
          <option value="full_time">Full-time</option>
          <option value="part_time">Part-time</option>
        </select>

        {hasFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>
            Clear Filters
          </button>
        )}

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
                ? 'No teachers match your filters. Try adjusting them.'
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!teacherToDelete}
        onClose={() => setTeacherToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Teacher"
        message={`Are you sure you want to delete "${teacherToDelete?.name}"? This action cannot be undone.`}
        confirmText="Delete Teacher"
        loading={deleteLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}