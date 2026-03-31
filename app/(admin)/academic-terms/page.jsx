'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Modal from '@/components/ui/Modal';
import { ToastContainer } from '@/components/ui/Toast';
import TermList from './components/TermList';
import TermForm from './components/TermForm';
import DeleteTermDialog from './components/DeleteTermDialog';
import {
  getTerms,
  getTermWithReferences,
  createTerm,
  updateTerm,
  deleteTerm,
  forceDeleteTerm,
} from './services/termService';
import styles from './page.module.css';

export default function AcademicTermsPage() {
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState(null);
  
  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [termToDelete, setTermToDelete] = useState(null);
  const [termReferences, setTermReferences] = useState(null);
  const [refsLoading, setRefsLoading] = useState(false);
  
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
        { event: '*', schema: 'public', table: 'academic_terms' },
        (payload) => {
          console.log('[Realtime] academic_terms change:', payload);
          fetchTerms();
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchTerms]);

  // ── Open add modal ──
  const handleAddClick = useCallback(() => {
    setSelectedTerm(null);
    setModalOpen(true);
  }, []);

  // ── Open edit modal ──
  const handleEdit = useCallback((term) => {
    setSelectedTerm(term);
    setModalOpen(true);
  }, []);

  // ── Open delete dialog with reference check ──
  const handleDeleteClick = useCallback(async (term) => {
    setTermToDelete(term);
    setDeleteDialogOpen(true);
    setRefsLoading(true);
    setTermReferences(null);

    try {
      const { references, error } = await getTermWithReferences(term.id);
      if (error) throw new Error(error);
      setTermReferences(references);
    } catch (err) {
      console.error('[AcademicTermsPage] fetchReferences:', err);
      addToast('Failed to check term references.', 'error');
      setTermReferences({ sections: 0, schedules: 0, assignments: 0, conflicts: 0, logs: 0, total: 0 });
    } finally {
      setRefsLoading(false);
    }
  }, [addToast]);

  // ── Close modal ──
  const handleModalClose = useCallback(() => {
    if (formLoading) return;
    setModalOpen(false);
    setSelectedTerm(null);
  }, [formLoading]);

  // ── Close delete dialog ──
  const handleDeleteDialogClose = useCallback(() => {
    if (deleteLoading) return;
    setDeleteDialogOpen(false);
    setTermToDelete(null);
    setTermReferences(null);
  }, [deleteLoading]);

  // ── Submit form (add/edit) ──
  const handleFormSubmit = useCallback(async (formData) => {
    try {
      setFormLoading(true);

      if (selectedTerm) {
        const { error } = await updateTerm(selectedTerm.id, formData);
        if (error) throw new Error(error);
        addToast('Academic term updated successfully.', 'success');
      } else {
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

  // ── Handle delete confirm ──
  const handleDeleteConfirm = useCallback(async (force, password) => {
    if (!termToDelete) return;

    try {
      setDeleteLoading(true);

      if (force) {
        // Force delete with password
        const { error } = await forceDeleteTerm(termToDelete.id, password);
        if (error) throw new Error(error);
        addToast('Academic term and all related records deleted successfully.', 'success');
      } else {
        // Normal delete
        const { error } = await deleteTerm(termToDelete.id);
        if (error) throw new Error(error);
        addToast('Academic term deleted successfully.', 'success');
      }

      setDeleteDialogOpen(false);
      setTermToDelete(null);
      setTermReferences(null);
      fetchTerms();
    } catch (err) {
      console.error('[AcademicTermsPage] handleDeleteConfirm:', err);
      addToast(err.message || 'Failed to delete academic term.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  }, [termToDelete, addToast, fetchTerms]);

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

      {/* Delete Confirm Dialog with Security */}
      <DeleteTermDialog
        isOpen={deleteDialogOpen}
        onClose={handleDeleteDialogClose}
        onConfirm={handleDeleteConfirm}
        term={termToDelete}
        references={termReferences}
        loading={deleteLoading}
        refsLoading={refsLoading}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}