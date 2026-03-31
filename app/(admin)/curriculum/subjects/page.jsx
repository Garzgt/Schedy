'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import PageHeader from '@/components/shared/PageHeader';
import Button from '@/components/ui/Button';
import SubjectList from './components/SubjectList';
import SubjectForm from './components/SubjectForm';
import DeleteSubjectDialog from './components/DeleteSubjectDialog';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonTable } from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import { subjectService } from './services/subjectService';
import { versionService } from '../versions/services/versionService';
import { FiPlus, FiFilter } from 'react-icons/fi';
import styles from './page.module.css';

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [allSubjectsUnfiltered, setAllSubjectsUnfiltered] = useState([]); // ← ADDED
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [subjectToDelete, setSubjectToDelete] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteAssignments, setDeleteAssignments] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Filters
  const [filterVersion, setFilterVersion] = useState('');
  const [filterYearLevel, setFilterYearLevel] = useState('');
  const [filterSemester, setFilterSemester] = useState('');

  const addToast = useCallback((toast) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ← ADDED: Fetch ALL subjects without filters (for prerequisites)
  const fetchAllSubjectsUnfiltered = useCallback(async () => {
    const { data, error } = await subjectService.getAll({});
    if (!error) setAllSubjectsUnfiltered(data || []);
  }, []);

  const fetchSubjects = useCallback(async () => {
    setLoading(true);

    const filters = {};
    if (filterVersion) filters.curriculum_version_id = filterVersion;
    if (filterYearLevel) filters.year_level = filterYearLevel;
    if (filterSemester) filters.semester = filterSemester;

    const { data, error } = await subjectService.getAll(filters);

    if (error) {
      addToast({ type: 'error', message: 'Failed to load subjects' });
      setSubjects([]);
    } else {
      setSubjects(data || []);
    }

    setLoading(false);
  }, [filterVersion, filterYearLevel, filterSemester, addToast]);

  const fetchVersions = useCallback(async () => {
    const { data, error } = await versionService.getAll();
    if (!error) setVersions(data || []);
  }, []);

  useEffect(() => {
    fetchSubjects();
    fetchVersions();
    fetchAllSubjectsUnfiltered(); // ← ADDED
  }, [fetchSubjects, fetchVersions, fetchAllSubjectsUnfiltered]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('subjects_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subjects' },
        () => {
          fetchSubjects();
          fetchAllSubjectsUnfiltered(); // ← ADDED: also refresh unfiltered list
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [fetchSubjects, fetchAllSubjectsUnfiltered]);

  const handleAdd = () => {
    setSelectedSubject(null);
    setModalOpen(true);
  };

  const handleEdit = (subject) => {
    setSelectedSubject(subject);
    setModalOpen(true);
  };

  const handleDelete = (subject) => {
    setSubjectToDelete(subject);
  };

const confirmDelete = async () => {
  if (!subjectToDelete) return;

  setDeleteLoading(true);
  
  // First attempt: check for assignments
  if (!deleteAssignments) {
    const { error, assignments } = await subjectService.delete(subjectToDelete.id, false);

    if (error && assignments) {
      // Show warning with assignments
      setDeleteAssignments(assignments);
      setDeleteLoading(false);
      return;
    }

    if (error) {
      addToast({ type: 'error', message: error });
      setDeleteLoading(false);
      setSubjectToDelete(null);
      return;
    }

    // Success (no assignments)
    addToast({ type: 'success', message: 'Subject deleted successfully' });
    fetchSubjects();
    fetchAllSubjectsUnfiltered();
    setDeleteLoading(false);
    setSubjectToDelete(null);
    return;
  }

  // Force delete with assignments
  const { error } = await subjectService.delete(subjectToDelete.id, true);

  if (error) {
    addToast({ type: 'error', message: error });
  } else {
    addToast({ 
      type: 'success', 
      message: `Subject deleted and ${deleteAssignments.count} assignment(s) removed` 
    });
    fetchSubjects();
    fetchAllSubjectsUnfiltered();
  }

  setDeleteLoading(false);
  setSubjectToDelete(null);
  setDeleteAssignments(null);
};

  const handleSubmit = async (formData) => {
    setFormLoading(true);

    let result;
    if (selectedSubject) {
      result = await subjectService.update(selectedSubject.id, formData);
    } else {
      result = await subjectService.create(formData);
    }

    if (result.error) {
      addToast({ type: 'error', message: result.error });
    } else {
      addToast({
        type: 'success',
        message: selectedSubject
          ? 'Subject updated successfully'
          : 'Subject created successfully'
      });
      setModalOpen(false);
      fetchSubjects();
      fetchAllSubjectsUnfiltered(); // ← ADDED
    }

    setFormLoading(false);
  };

  // Version filter options
  const versionOptions = versions.map((v) => ({
    value: v.id,
    label: `${v.program?.code} - ${v.curriculum_name}`
  }));

  return (
    <div className={styles.container}>
      <PageHeader
        title="Subjects"
        description="Manage subjects under curriculum versions"
        actions={
          <Button onClick={handleAdd}>
            <FiPlus /> Add Subject
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className={styles.filterBar}>
        <div className={styles.filterIcon}>
          <FiFilter size={15} />
          <span>Filter:</span>
        </div>

        <select
          className={styles.filterSelect}
          value={filterVersion}
          onChange={(e) => setFilterVersion(e.target.value)}
        >
          <option value="">All Curriculum Versions</option>
          {versionOptions.map((v) => (
            <option key={v.value} value={v.value}>{v.label}</option>
          ))}
        </select>

        <select
          className={styles.filterSelect}
          value={filterYearLevel}
          onChange={(e) => setFilterYearLevel(e.target.value)}
        >
          <option value="">All Year Levels</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        <select
          className={styles.filterSelect}
          value={filterSemester}
          onChange={(e) => setFilterSemester(e.target.value)}
        >
          <option value="">All Semesters</option>
          <option value="1st">1st Semester</option>
          <option value="2nd">2nd Semester</option>
        </select>

        {(filterVersion || filterYearLevel || filterSemester) && (
          <button
            className={styles.clearBtn}
            onClick={() => {
              setFilterVersion('');
              setFilterYearLevel('');
              setFilterSemester('');
            }}
          >
            Clear Filters
          </button>
        )}

        <div className={styles.countBadge}>
          {subjects.length} subject{subjects.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {loading ? (
          <SkeletonTable rows={6} />
        ) : subjects.length === 0 ? (
          <EmptyState
            title="No Subjects Found"
            description={
              filterVersion || filterYearLevel || filterSemester
                ? 'No subjects match your filters. Try adjusting them.'
                : 'Add your first subject to get started.'
            }
            icon="📚"
            action={
              !filterVersion && !filterYearLevel && !filterSemester ? (
                <Button onClick={handleAdd}>
                  <FiPlus /> Add Subject
                </Button>
              ) : null
            }
          />
        ) : (
          <SubjectList
            subjects={subjects}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        )}
      </div>

      <SubjectForm
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        subject={selectedSubject}
        versions={versions}
        allSubjects={allSubjectsUnfiltered} // ← CHANGED: use unfiltered list
        loading={formLoading}
      />

  <DeleteSubjectDialog
  isOpen={!!subjectToDelete}
  onClose={() => {
    setSubjectToDelete(null);
    setDeleteAssignments(null);
  }}
  onConfirm={confirmDelete}
  subject={subjectToDelete}
  assignments={deleteAssignments}
  loading={deleteLoading}
/>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}