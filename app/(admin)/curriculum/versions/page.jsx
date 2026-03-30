'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import VersionList from './components/VersionList';
import VersionForm from './components/VersionForm';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton';
import { Toast, ToastContainer } from '@/components/ui/Toast';
import { versionService } from './services/versionService';
import { programService } from '../programs/services/programService';
import { FiPlus } from 'react-icons/fi';
import styles from './page.module.css';

export default function CurriculumVersionsPage() {
  const [versions, setVersions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [versionToDelete, setVersionToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    const { data, error } = await versionService.getAll();

    if (error) {
      addToast({
        type: 'error',
        message: 'Failed to load curriculum versions'
      });
      setVersions([]);
    } else {
      setVersions(data || []);
    }

    setLoading(false);
  }, [addToast]);

const fetchPrograms = useCallback(async () => {
  console.log('🔍 Starting to fetch programs...'); // SPY MESSAGE 1
  
  const { data, error } = await programService.getAll();

  console.log('📦 Programs data received:', data); // SPY MESSAGE 2
  console.log('❌ Error (if any):', error); // SPY MESSAGE 3

  if (error) {
    addToast({
      type: 'error',
      message: 'Failed to load programs'
    });
    setPrograms([]);
  } else {
    console.log('✅ Setting programs to state:', data); // SPY MESSAGE 4
    setPrograms(data || []);
  }
}, [addToast]);







  

  useEffect(() => {
    fetchVersions();
    fetchPrograms();
  }, [fetchVersions, fetchPrograms]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('curriculum_versions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'curriculum_versions'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            fetchVersions();
          } else if (payload.eventType === 'UPDATE') {
            fetchVersions();
          } else if (payload.eventType === 'DELETE') {
            setVersions((prev) => prev.filter((v) => v.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchVersions]);

  const handleAdd = () => {
    setSelectedVersion(null);
    setModalOpen(true);
  };

  const handleEdit = (version) => {
    setSelectedVersion(version);
    setModalOpen(true);
  };

  const handleDelete = (version) => {
    setVersionToDelete(version);
  };

  const confirmDelete = async () => {
    if (!versionToDelete) return;

    setDeleteLoading(true);
    const { error } = await versionService.delete(versionToDelete.id);

    if (error) {
      addToast({
        type: 'error',
        message: error
      });
    } else {
      addToast({
        type: 'success',
        message: 'Curriculum version deleted successfully'
      });
      fetchVersions();
    }

    setDeleteLoading(false);
    setVersionToDelete(null);
  };

  const handleSubmit = async (formData) => {
    setFormLoading(true);

    let result;
    if (selectedVersion) {
      result = await versionService.update(selectedVersion.id, formData);
    } else {
      result = await versionService.create(formData);
    }

    if (result.error) {
      addToast({
        type: 'error',
        message: result.error
      });
    } else {
      addToast({
        type: 'success',
        message: selectedVersion
          ? 'Curriculum version updated successfully'
          : 'Curriculum version created successfully'
      });
      setModalOpen(false);
      fetchVersions();
    }

    setFormLoading(false);
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Curriculum Versions"
        description="Manage curriculum versions for each program"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Add Version
          </Button>
        }
      />

      <div className={styles.content}>
        {loading ? (
          <div className={styles.skeletonGrid}>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : versions.length === 0 ? (
          <EmptyState
            title="No Curriculum Versions Yet"
            description="Create your first curriculum version to get started"
            action={
              <Button onClick={handleAdd}>
                <FiPlus /> Add Version
              </Button>
            }
            icon="📋"
          />
        ) : (
          <VersionList
            versions={versions}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      <VersionForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        version={selectedVersion}
        programs={programs}
        loading={formLoading}
      />

      <ConfirmDialog
        isOpen={!!versionToDelete}
        onClose={() => setVersionToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Curriculum Version"
        message={`Are you sure you want to delete "${versionToDelete?.curriculum_name}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleteLoading}
      />

<ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}