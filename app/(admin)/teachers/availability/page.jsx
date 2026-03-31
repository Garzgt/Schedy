'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import AvailabilityGrid from './components/AvailabilityGrid';
import AvailabilityForm from './components/AvailabilityForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { ToastContainer } from '@/components/ui/Toast';
import {
  getAvailability,
  createAvailability,
  updateAvailability,
  deleteAvailability
} from './services/availabilityService';
import { getTeachers } from '../list/services/teacherService';
import { FiPlus, FiFilter } from 'react-icons/fi';
import styles from './page.module.css';

export default function AvailabilityPage() {
  const [availability, setAvailability] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAvailability, setSelectedAvailability] = useState(null);
  const [availabilityToDelete, setAvailabilityToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [filterTeacherId, setFilterTeacherId] = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchTeachers = useCallback(async () => {
    const { data, error } = await getTeachers({ status: 'active' });
    if (!error) setTeachers(data || []);
  }, []);

  const fetchAvailability = useCallback(async () => {
    setLoading(true);
    const filters = {};
    if (filterTeacherId) filters.teacher_id = filterTeacherId;

    const { data, error } = await getAvailability(filters);
    if (error) {
      addToast('Failed to load availability records.', 'error');
      setAvailability([]);
    } else {
      setAvailability(data || []);
    }
    setLoading(false);
  }, [filterTeacherId, addToast]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('teacher_availability_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teacher_availability' },
        (payload) => {
          console.log('[Realtime] Availability changed:', payload);
          fetchAvailability();
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchAvailability]);

  const handleAdd = () => {
    setSelectedAvailability(null);
    setModalOpen(true);
  };

  const handleEdit = (record) => {
    setSelectedAvailability(record);
    setModalOpen(true);
  };

  const handleDelete = (record) => {
    setAvailabilityToDelete(record);
  };

  const confirmDelete = async () => {
    if (!availabilityToDelete) return;
    setDeleteLoading(true);
    const { error } = await deleteAvailability(availabilityToDelete.id);
    if (error) {
      addToast(error, 'error');
    } else {
      addToast('Availability removed successfully.', 'success');
      fetchAvailability();
    }
    setDeleteLoading(false);
    setAvailabilityToDelete(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);
    let result;

    if (selectedAvailability) {
      result = await updateAvailability(selectedAvailability.id, {
        day: formData.day,
        start_time: formData.start_time,
        end_time: formData.end_time
      });
    } else {
      result = await createAvailability(formData);
    }

    if (result.error) {
      addToast(result.error, 'error');
    } else {
      addToast(
        selectedAvailability
          ? 'Availability updated successfully.'
          : 'Availability added successfully.',
        'success'
      );
      setModalOpen(false);
      fetchAvailability();
    }
    setFormLoading(false);
  };

  // Stats
  const totalRecords = availability.length;
  const teachersWithAvailability = new Set(availability.map((a) => a.teacher_id)).size;
  const fullDayCount = availability.filter((a) => {
    const start = a.start_time?.slice(0, 5);
    const end = a.end_time?.slice(0, 5);
    return start === '07:00' && end === '17:30';
  }).length;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Teacher Availability"
        description="Set and manage available teaching days and hours per teacher"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Add Availability
          </Button>
        }
      />

      {/* Stats Bar */}
      <div className={styles.statsBar}>
        <div className={styles.stat}>
          <div className={styles.statIcon}>📅</div>
          <span className={styles.statValue}>{totalRecords}</span>
          <span className={styles.statLabel}>Total Records</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>👨‍🏫</div>
          <span className={styles.statValue}>{teachersWithAvailability}</span>
          <span className={styles.statLabel}>Teachers Set</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>⏰</div>
          <span className={styles.statValue}>{fullDayCount}</span>
          <span className={styles.statLabel}>Full Day Slots</span>
        </div>
        <div className={styles.stat}>
          <div className={styles.statIcon}>⚠️</div>
          <span className={styles.statValue}>
            {teachers.length - teachersWithAvailability}
          </span>
          <span className={styles.statLabel}>Not Yet Set</span>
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
          value={filterTeacherId}
          onChange={(e) => setFilterTeacherId(e.target.value)}
        >
          <option value="">All Teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>

        {filterTeacherId && (
          <button
            className={styles.clearBtn}
            onClick={() => setFilterTeacherId('')}
          >
            Clear Filter
          </button>
        )}

        <div className={styles.countBadge}>
          {totalRecords} record{totalRecords !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <AvailabilityGrid
          availability={availability}
          loading={loading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          selectedTeacherId={filterTeacherId}
        />
      </div>

      {/* Availability Form Modal */}
      <AvailabilityForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        availability={selectedAvailability}
        teachers={teachers}
        selectedTeacherId={filterTeacherId}
        loading={formLoading}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!availabilityToDelete}
        onClose={() => setAvailabilityToDelete(null)}
        onConfirm={confirmDelete}
        title="Remove Availability"
        message={`Are you sure you want to remove ${availabilityToDelete?.teacher?.name}'s availability on ${availabilityToDelete?.day}?`}
        confirmText="Remove"
        loading={deleteLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}