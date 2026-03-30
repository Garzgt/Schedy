'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import SectionList from './components/SectionList';
import SectionForm from './components/SectionForm';
import SectionFilterBar from './components/SectionFilterBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { sectionService } from './services/sectionService';
import { programService } from '../curriculum/programs/services/programService';
import { versionService } from '../curriculum/versions/services/versionService';
import { FiPlus } from 'react-icons/fi';
import styles from './page.module.css';

const DEFAULT_FILTERS = {
  term_id: '',
  program_id: '',
  year_level: '',
  status: ''
};

export default function SectionsPage() {
  const [sections, setSections] = useState([]);
  const [terms, setTerms] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  const [sectionToDelete, setSectionToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchSections = useCallback(async () => {
    setLoading(true);

    const activeFilters = {};
    if (filters.term_id) activeFilters.term_id = filters.term_id;
    if (filters.program_id) activeFilters.program_id = filters.program_id;
    if (filters.year_level) activeFilters.year_level = filters.year_level;
    if (filters.status) activeFilters.status = filters.status;

    const { data, error } = await sectionService.getAll(activeFilters);

    if (error) {
      addToast({ type: 'error', message: 'Failed to load sections' });
      setSections([]);
    } else {
      setSections(data || []);
    }

    setLoading(false);
  }, [filters, addToast]);

  const fetchReferenceData = useCallback(async () => {
    const [termsRes, programsRes, versionsRes] = await Promise.all([
      fetch('/api/academic-terms').then((r) => r.json()),
      programService.getAll(),
      versionService.getAll()
    ]);

    setTerms(termsRes.data || []);
    setPrograms(programsRes.data || []);
    setVersions(versionsRes.data || []);
  }, []);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('sections_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sections' },
        () => fetchSections()
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchSections]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleAdd = () => {
    setSelectedSection(null);
    setModalOpen(true);
  };

  const handleEdit = (section) => {
    setSelectedSection(section);
    setModalOpen(true);
  };

  const handleDelete = (section) => {
    setSectionToDelete(section);
  };

  const confirmDelete = async () => {
    if (!sectionToDelete) return;

    setDeleteLoading(true);
    const { error } = await sectionService.delete(sectionToDelete.id);

    if (error) {
      addToast({ type: 'error', message: error });
    } else {
      addToast({ type: 'success', message: 'Section deleted successfully' });
      fetchSections();
    }

    setDeleteLoading(false);
    setSectionToDelete(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);

    let result;
    if (selectedSection) {
      result = await sectionService.update(selectedSection.id, formData);
    } else {
      result = await sectionService.create(formData);
    }

    if (result.error) {
      addToast({ type: 'error', message: result.error });
    } else {
      addToast({
        type: 'success',
        message: selectedSection
          ? 'Section updated successfully'
          : 'Section created successfully'
      });
      setModalOpen(false);
      fetchSections();
    }

    setFormLoading(false);
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className={styles.container}>
      <PageHeader
        title="Sections"
        description="Manage class sections for each academic term"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Add Section
          </Button>
        }
      />

      {/* Stats Row */}
      <div className={styles.statsRow}>
        {[
          {
            code: 'BSIT',
            icon: '💻',
            color: '#2563eb',
            bg: '#eff6ff',
            border: '#bfdbfe'
          },
          {
            code: 'BSBA',
            icon: '💼',
            color: '#d97706',
            bg: '#fefce8',
            border: '#fde68a'
          },
          {
            code: 'BEED',
            icon: '📚',
            color: '#16a34a',
            bg: '#f0fdf4',
            border: '#bbf7d0'
          },
          {
            code: 'BSHM',
            icon: '🏨',
            color: '#9333ea',
            bg: '#fdf4ff',
            border: '#e9d5ff'
          },
        ].map((program) => {
          const count = sections.filter(
            (s) => s.program?.code === program.code
          ).length;
          const activeCount = sections.filter(
            (s) => s.program?.code === program.code && s.status === 'active'
          ).length;

          return (
            <div
              key={program.code}
              className={styles.statCard}
              style={{
                borderColor: count > 0 ? program.border : '#e5e7eb',
                background: count > 0 ? program.bg : '#f9fafb'
              }}
            >
              <div className={styles.statTop}>
                <span className={styles.statIcon}>{program.icon}</span>
                <span
                  className={styles.statCount}
                  style={{ color: count > 0 ? program.color : '#9ca3af' }}
                >
                  {count}
                </span>
              </div>
              <div className={styles.statBottom}>
                <span
                  className={styles.statCode}
                  style={{ color: count > 0 ? program.color : '#9ca3af' }}
                >
                  {program.code}
                </span>
                <span className={styles.statActive}>
                  {activeCount} active
                </span>
              </div>
              {count > 0 && (
                <div
                  className={styles.statBar}
                  style={{ background: program.color }}
                />
              )}
            </div>
          );
        })}

        {/* Total Card */}
        <div className={styles.totalCard}>
          <div className={styles.totalIcon}>🏫</div>
          <div className={styles.totalInfo}>
            <span className={styles.totalCount}>{sections.length}</span>
            <span className={styles.totalLabel}>Total Sections</span>
          </div>
          <div className={styles.totalSub}>
            {sections.filter((s) => s.status === 'active').length} active
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <SectionFilterBar
        terms={terms}
        programs={programs}
        filters={filters}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
        totalCount={sections.length}
      />

      {/* Content */}
      <div className={styles.content}>
        {loading ? (
          <div className={styles.skeletonGrid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : sections.length === 0 ? (
          <EmptyState
            title="No Sections Found"
            description={
              hasFilters
                ? 'No sections match your filters. Try adjusting them.'
                : 'Add your first section to get started.'
            }
            icon="🏫"
            action={
              !hasFilters ? (
                <Button onClick={handleAdd}>
                  <FiPlus /> Add Section
                </Button>
              ) : null
            }
          />
        ) : (
          <SectionList
            sections={sections}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      <SectionForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        section={selectedSection}
        terms={terms}
        programs={programs}
        versions={versions}
        loading={formLoading}
      />

      <ConfirmDialog
        isOpen={!!sectionToDelete}
        onClose={() => setSectionToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Section"
        message={`Are you sure you want to delete "${sectionToDelete?.section_name}"? This cannot be undone.`}
        confirmText="Delete"
        loading={deleteLoading}
      />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}