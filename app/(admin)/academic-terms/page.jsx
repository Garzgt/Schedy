'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Modal from '@/components/ui/Modal';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { ToastContainer } from '@/components/ui/Toast';
import TermList from './components/TermList';
import TermForm from './components/TermForm';
import {
  getTerms,
  createTerm,
  updateTerm,
  deleteTerm,
} from './services/termService';
import styles from './page.module.css';

function formatSemester(semester) {
  if (semester === '1st') return 'First Semester';
  if (semester === '2nd') return 'Second Semester';
  return semester;
}

export default function AcademicTermsPage() {
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [termToDelete, setTermToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // ── Toast helpers ──
  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ── Fetch terms ──
  const fetchTerms = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await getTerms();
      if (error) throw new Error(error);
      setTerms(data || []);
    } catch (err) {
      console.error('[AcademicTermsPage] fetchTerms:', err);
      addToast('Failed to load academic terms.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  // ── Initial fetch ──
  useEffect(() => {
    fetchTerms();
  }, [fetchTerms]);

  // ── Realtime subscription ──
  useEffect(() => {
    const channel = supabase
      .channel('academic_terms_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'academic_terms',
        },
        (payload) => {
          console.log('[Realtime] academic_terms change:', payload);
          fetchTerms();
        }
      )
      .subscribe((status) => {
        console.log('[Realtime] subscription status:', status);
      });

    return () => {
      console.log('[Realtime] unsubscribing');
      supabase.removeChannel(channel);
    };
  }, [fetchTerms]);

  // ── Open add modal ──
  const handleAddClick = useCallback(() => {
    setSelectedTerm(null);
    setModalOpen(true);
  }, []);

  // ── Open edit modal ──
  const handleEdit = useCallback((term) => {
    console.log('[handleEdit] term:', term);
    setSelectedTerm(term);
    setModalOpen(true);
  }, []);

  // ── Open delete dialog ──
  const handleDeleteClick = useCallback((term) => {
    console.log('[handleDeleteClick] term:', term);
    setTermToDelete(term);
  }, []);

  // ── Close modal ──
  const handleModalClose = useCallback(() => {
    if (formLoading) return;
    setModalOpen(false);
    setSelectedTerm(null);
  }, [formLoading]);

  // ── Submit form (add/edit) ──
  const handleFormSubmit = useCallback(async (formData) => {
    try {
      setFormLoading(true);

      if (selectedTerm) {
        console.log('[handleFormSubmit] updating term:', selectedTerm.id, formData);
        const { error } = await updateTerm(selectedTerm.id, formData);
        if (error) throw new Error(error);
        addToast('Academic term updated successfully.', 'success');
      } else {
        console.log('[handleFormSubmit] creating term:', formData);
        const { error } = await createTerm(formData);
        if (error) throw new Error(error);
        addToast('Academic term added successfully.', 'success');
      }

      setModalOpen(false);
      setSelectedTerm(null);
      fetchTerms();
    } catch (err) {
      console.error('[AcademicTermsPage] handleFormSubmit:', err);
      addToast(err.message || 'Something went wrong.', 'error');
    } finally {
      setFormLoading(false);
    }
  }, [selectedTerm, addToast, fetchTerms]);

  // ── Confirm delete ──
  const handleDeleteConfirm = useCallback(async () => {
    if (!termToDelete) return;

    try {
      setDeleteLoading(true);
      console.log('[handleDeleteConfirm] deleting term:', termToDelete.id);
      const { error } = await deleteTerm(termToDelete.id);
      if (error) throw new Error(error);
      addToast('Academic term deleted successfully.', 'success');
      setTermToDelete(null);
      fetchTerms();
    } catch (err) {
      console.error('[AcademicTermsPage] handleDeleteConfirm:', err);
      addToast(err.message || 'Failed to delete academic term.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  }, [termToDelete, addToast, fetchTerms]);

  // ── Cancel delete ──
  const handleDeleteCancel = useCallback(() => {
    if (deleteLoading) return;
    setTermToDelete(null);
  }, [deleteLoading]);

  return (
    <div className={styles.page}>
      {/* Page Header */}
      <PageHeader
        title="Academic Terms"
        subtitle="Manage school year and semester terms"
        actions={
          <button
            className={styles.addBtn}
            onClick={handleAddClick}
            type="button"
            aria-label="Add new academic term"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className={styles.addBtnIcon}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            <span>Add Term</span>
          </button>
        }
      />

      {/* Term List Card */}
      <div className={styles.card}>
        <TermList
          terms={terms}
          loading={loading}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleModalClose}
        title={selectedTerm ? 'Edit Academic Term' : 'Add Academic Term'}
      >
        <TermForm
          initialData={selectedTerm}
          onSubmit={handleFormSubmit}
          onCancel={handleModalClose}
          loading={formLoading}
        />
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!termToDelete}
        title="Delete Academic Term"
        message={
          termToDelete
            ? `Are you sure you want to delete A.Y. ${termToDelete.academic_year} - ${formatSemester(termToDelete.semester)}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        loading={deleteLoading}
        variant="danger"
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}