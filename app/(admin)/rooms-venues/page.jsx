'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import VenueList from './components/VenueList';
import VenueForm from './components/VenueForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { venueService } from './services/venueService';
import {
  FiPlus,
  FiFilter,
  FiSearch,
  FiX,
  FiMapPin
} from 'react-icons/fi';
import styles from './page.module.css';

const VENUE_TYPES = ['Lecture', 'Lab', 'Open Area', 'Off Campus'];

export default function RoomsVenuesPage() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [venueToDelete, setVenueToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchVenues = useCallback(async () => {
    setLoading(true);
    const { data, error } = await venueService.getAll();

    if (error) {
      addToast({ type: 'error', message: 'Failed to load venues' });
      setVenues([]);
    } else {
      setVenues(data || []);
    }

    setLoading(false);
  }, [addToast]);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('venues_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'venues' },
        () => fetchVenues()
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchVenues]);

  // Client-side filtering
  const filteredVenues = useMemo(() => {
    let result = [...venues];

    if (search) {
      result = result.filter((v) =>
        v.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (filterType) {
      result = result.filter((v) => v.venue_type === filterType);
    }

    if (filterStatus) {
      result = result.filter((v) => v.status === filterStatus);
    }

    return result;
  }, [venues, search, filterType, filterStatus]);

  // Stats
  const stats = useMemo(() => ({
    total: venues.length,
    lecture: venues.filter((v) => v.venue_type === 'Lecture').length,
    lab: venues.filter((v) => v.venue_type === 'Lab').length,
    openArea: venues.filter((v) => v.venue_type === 'Open Area').length,
    offCampus: venues.filter((v) => v.venue_type === 'Off Campus').length,
    active: venues.filter((v) => v.status === 'active').length,
    inactive: venues.filter((v) => v.status === 'inactive').length
  }), [venues]);

  // Pagination
  const totalItems = filteredVenues.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedVenues = useMemo(
    () => filteredVenues.slice(startIndex, endIndex),
    [filteredVenues, startIndex, endIndex]
  );

  const showingStart = totalItems === 0 ? 0 : startIndex + 1;
  const showingEnd = Math.min(endIndex, totalItems);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterType, filterStatus]);

  const handleAdd = () => {
    setSelectedVenue(null);
    setModalOpen(true);
  };

  const handleEdit = (venue) => {
    setSelectedVenue(venue);
    setModalOpen(true);
  };

  const handleDelete = (venue) => {
    setVenueToDelete(venue);
  };

  const confirmDelete = async () => {
    if (!venueToDelete) return;

    setDeleteLoading(true);
    const { error } = await venueService.delete(venueToDelete.id);

    if (error) {
      addToast({ type: 'error', message: error });
    } else {
      addToast({
        type: 'success',
        message: `"${venueToDelete.name}" deleted successfully`
      });
      fetchVenues();
    }

    setDeleteLoading(false);
    setVenueToDelete(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);

    let result;
    if (selectedVenue) {
      result = await venueService.update(selectedVenue.id, formData);
    } else {
      result = await venueService.create(formData);
    }

    if (result.error) {
      addToast({ type: 'error', message: result.error });
    } else {
      addToast({
        type: 'success',
        message: selectedVenue
          ? 'Venue updated successfully'
          : 'Venue added successfully'
      });
      setModalOpen(false);
      fetchVenues();
    }

    setFormLoading(false);
  };

  const hasFilters = search || filterType || filterStatus;

  const clearFilters = () => {
    setSearch('');
    setFilterType('');
    setFilterStatus('');
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Rooms & Venues"
        description="Manage classrooms, labs, and other venues"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Add Venue
          </Button>
        }
      />

      {/* Stats Bar */}
      {!loading && (
        <div className={styles.statsBar}>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>📍</span>
            <span className={styles.statValue}>{stats.total}</span>
            <span className={styles.statLabel}>Total Venues</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🏫</span>
            <span className={styles.statValue}>{stats.lecture}</span>
            <span className={styles.statLabel}>Lecture</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🔬</span>
            <span className={styles.statValue}>{stats.lab}</span>
            <span className={styles.statLabel}>Lab</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🏃</span>
            <span className={styles.statValue}>{stats.openArea}</span>
            <span className={styles.statLabel}>Open Area</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>🌍</span>
            <span className={styles.statValue}>{stats.offCampus}</span>
            <span className={styles.statLabel}>Off Campus</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>✅</span>
            <span className={styles.statValue}>{stats.active}</span>
            <span className={styles.statLabel}>Active</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statEmoji}>⊗</span>
            <span className={styles.statValue}>{stats.inactive}</span>
            <span className={styles.statLabel}>Inactive</span>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        {/* Search */}
        <div className={styles.searchBox}>
          <FiSearch className={styles.searchIcon} size={15} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search venues..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className={styles.searchClear}
              onClick={() => setSearch('')}
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Type Filter */}
        <div className={styles.filterIcon}>
          <FiFilter size={14} />
          <span>Filter:</span>
        </div>

        <select
          className={styles.filterSelect}
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {VENUE_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>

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

        {/* Clear Filters */}
        {hasFilters && (
          <button className={styles.clearBtn} onClick={clearFilters}>
            <FiX size={13} /> Clear
          </button>
        )}

        {/* Showing Count */}
        <div className={styles.paginationInfo}>
          Showing {showingStart}–{showingEnd} of {totalItems}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {loading ? (
          <div className={styles.skeletonGrid}>
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredVenues.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No Venues Match Your Filters' : 'No Venues Found'}
            description={
              hasFilters
                ? 'Try adjusting your search or filters.'
                : 'Add your first venue to get started.'
            }
            icon="📍"
            action={
              !hasFilters ? (
                <Button onClick={handleAdd}>
                  <FiPlus /> Add Venue
                </Button>
              ) : null
            }
          />
        ) : (
          <VenueList
            venues={paginatedVenues}
            onEdit={handleEdit}
            onDelete={handleDelete}
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </div>

      <VenueForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        venue={selectedVenue}
        loading={formLoading}
      />

      <ConfirmDialog
        isOpen={!!venueToDelete}
        onClose={() => setVenueToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Venue"
        message={`Are you sure you want to delete "${venueToDelete?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleteLoading}
      />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}