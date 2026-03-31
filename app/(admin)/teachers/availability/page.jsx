'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import AvailabilityGrid from './components/AvailabilityGrid';
import AvailabilityForm from './components/AvailabilityForm';
import BulkAvailabilityForm from './components/BulkAvailabilityForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { ToastContainer } from '@/components/ui/Toast';
import {
  getAvailability,
  createAvailability,
  updateAvailability,
  deleteAvailability,
  bulkCreateAvailability
} from './services/availabilityService';
import { getTeachers } from '../list/services/teacherService';
import { FiFilter, FiSearch } from 'react-icons/fi';
import styles from './page.module.css';

export default function AvailabilityPage() {
  const [availability, setAvailability] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [selectedAvailability, setSelectedAvailability] = useState(null);
  const [availabilityToDelete, setAvailabilityToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [bulkFormLoading, setBulkFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Bulk fill state
  const [bulkTeacher, setBulkTeacher] = useState(null);
  const [bulkExistingDays, setBulkExistingDays] = useState([]);

  // Pre-selected teacher and day for add from grid
  const [preSelectedTeacher, setPreSelectedTeacher] = useState(null);
  const [preSelectedDay, setPreSelectedDay] = useState(null);

  // Filter states
  const [filterTeacherId, setFilterTeacherId] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce search input (500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchTeachers = useCallback(async () => {
    const { data, error } = await getTeachers({ status: 'active' });
    if (!error) setTeachers(data || []);
  }, []);

  const fetchAvailability = useCallback(async () => {
    setLoading(true);
    const filters = {};
    if (filterTeacherId) filters.teacher_id = filterTeacherId;
    if (debouncedSearch) filters.search = debouncedSearch;
    if (filterDepartment && filterDepartment !== 'all') {
      filters.department = filterDepartment;
    }

    const { data, error } = await getAvailability(filters);
    if (error) {
      addToast('Failed to load availability records.', 'error');
      setAvailability([]);
    } else {
      setAvailability(data || []);
    }
    setLoading(false);
  }, [filterTeacherId, debouncedSearch, filterDepartment, addToast]);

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

  // Handle add from grid (clicking empty day card)
  const handleAddFromGrid = (teacherId, day) => {
    setPreSelectedTeacher(teacherId);
    setPreSelectedDay(day);
    setSelectedAvailability(null);
    setModalOpen(true);
  };

  // Handle bulk fill from teacher header
  const handleBulkAdd = (teacher, existingDays) => {
    setBulkTeacher(teacher);
    setBulkExistingDays(existingDays);
    setBulkModalOpen(true);
  };

  const handleEdit = (record) => {
    setPreSelectedTeacher(null);
    setPreSelectedDay(null);
    setSelectedAvailability(record);
    setModalOpen(true);
  };

  const handleDelete = (record) => {
    setAvailabilityToDelete(record);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setPreSelectedTeacher(null);
    setPreSelectedDay(null);
    setSelectedAvailability(null);
  };

  const handleCloseBulkModal = () => {
    setBulkModalOpen(false);
    setBulkTeacher(null);
    setBulkExistingDays([]);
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
      handleCloseModal();
      fetchAvailability();
    }
    setFormLoading(false);
  };

  const handleBulkSubmit = async (bulkData) => {
    setBulkFormLoading(true);
    const result = await bulkCreateAvailability(bulkData);

    if (result.error) {
      addToast(result.error, 'error');
    } else {
      addToast(
        result.message || `Availability added for ${result.count} days!`,
        'success'
      );
      handleCloseBulkModal();
      fetchAvailability();
    }
    setBulkFormLoading(false);
  };

  const clearFilters = () => {
    setFilterTeacherId('');
    setFilterDepartment('all');
    setSearchQuery('');
    setDebouncedSearch('');
  };

  const hasActiveFilters =
    filterTeacherId || filterDepartment !== 'all' || debouncedSearch;

  // Filter teachers based on search and department
  const filteredTeachers = teachers.filter((teacher) => {
    if (debouncedSearch) {
      const searchLower = debouncedSearch.toLowerCase();
      if (!teacher.name?.toLowerCase().includes(searchLower)) return false;
    }
    if (filterDepartment && filterDepartment !== 'all') {
      if (!teacher.departments?.includes(filterDepartment)) return false;
    }
    return true;
  });

  // Stats
  const totalRecords = availability.length;
  const teachersWithAvailability = new Set(
    availability.map((a) => a.teacher_id)
  ).size;
  const fullDayCount = availability.filter((a) => {
    const start = a.start_time?.slice(0, 5);
    const end = a.end_time?.slice(0, 5);
    return start === '07:00' && end === '17:30';
  }).length;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Teacher Availability"
        description="Set and manage available teaching days and hours per teacher. Click on empty day slots to add availability."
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
        <AvailabilityGrid
          availability={availability}
          teachers={filteredTeachers}
          loading={loading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onAdd={handleAddFromGrid}
          onBulkAdd={handleBulkAdd}
        />
      </div>

      {/* Single Availability Form Modal */}
      <AvailabilityForm
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        availability={selectedAvailability}
        teachers={teachers}
        preSelectedTeacher={preSelectedTeacher}
        preSelectedDay={preSelectedDay}
        loading={formLoading}
      />

      {/* Bulk Availability Form Modal */}
      <BulkAvailabilityForm
        isOpen={bulkModalOpen}
        onClose={handleCloseBulkModal}
        onSubmit={handleBulkSubmit}
        teacher={bulkTeacher}
        existingDays={bulkExistingDays}
        loading={bulkFormLoading}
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