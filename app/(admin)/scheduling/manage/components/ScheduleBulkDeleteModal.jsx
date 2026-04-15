'use client';

import { useEffect, useMemo, useState } from 'react';
import { FiAlertTriangle, FiTrash2 } from 'react-icons/fi';
import Modal from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { deleteScheduleEntriesByScope, getFilterOptions } from '../services/manageService';
import styles from './ScheduleBulkDeleteModal.module.css';

const SCOPE_OPTIONS = [
  { value: 'whole_term', label: 'Whole Term (Delete All)' },
  { value: 'program', label: 'By Program' },
  { value: 'section', label: 'By Section' },
  { value: 'year_level', label: 'By Year Level' },
];

const YEAR_LEVEL_OPTIONS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

export default function ScheduleBulkDeleteModal({
  isOpen,
  onClose,
  termId,
  filters,
  addToast,
  onSuccess,
}) {
  const [options, setOptions] = useState({
    programs: [],
    sections: [],
  });
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    scope: 'program',
    program_id: '',
    section_id: '',
    year_level: '',
    confirm_text: '',
  });

  useEffect(() => {
    if (!isOpen) return;

    const defaultScope = filters?.sectionId
      ? 'section'
      : filters?.programId
      ? 'program'
      : 'year_level';

    setFormData({
      scope: defaultScope,
      program_id: filters?.programId || '',
      section_id: filters?.sectionId || '',
      year_level: '',
      confirm_text: '',
    });
  }, [isOpen, filters]);

  useEffect(() => {
    if (!isOpen) return;

    const loadOptions = async () => {
      const { data } = await getFilterOptions(termId);
      if (data) {
        setOptions({
          programs: data.programs || [],
          sections: data.sections || [],
        });
      }
    };

    loadOptions();
  }, [isOpen, termId]);

  const filteredSections = useMemo(() => {
    let sections = options.sections || [];
    if (formData.program_id) {
      sections = sections.filter((s) => s.program_id === formData.program_id);
    }
    return sections;
  }, [options.sections, formData.program_id]);

  const programOptions = useMemo(() => {
    return (options.programs || []).map((program) => ({
      value: program.id,
      label: `${program.code} - ${program.name}`,
    }));
  }, [options.programs]);

  const sectionOptions = useMemo(() => {
    return (filteredSections || []).map((section) => ({
      value: section.id,
      label: section.section_name,
    }));
  }, [filteredSections]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleScopeChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      scope: value,
      program_id: value === 'program' ? prev.program_id : '',
      section_id: value === 'section' ? prev.section_id : '',
      year_level: value === 'year_level' ? prev.year_level : '',
      confirm_text: '',
    }));
  };

  const isWholeTermScope = formData.scope === 'whole_term';
  const requiredConfirmText = isWholeTermScope ? 'DELETE ALL' : 'DELETE';
  const canConfirm =
    formData.confirm_text.trim().toUpperCase() === requiredConfirmText;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!termId) {
      addToast('Please select a term first.', 'error');
      return;
    }

    if (formData.scope === 'program' && !formData.program_id) {
      addToast('Please select a program.', 'error');
      return;
    }

    if (formData.scope === 'section' && !formData.section_id) {
      addToast('Please select a section.', 'error');
      return;
    }

    if (formData.scope === 'year_level' && !formData.year_level) {
      addToast('Please select a year level.', 'error');
      return;
    }

    if (!canConfirm) {
      addToast('Type DELETE to confirm.', 'error');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await deleteScheduleEntriesByScope({
        term_id: termId,
        scope: formData.scope,
        program_id: formData.program_id,
        section_id: formData.section_id,
        year_level: formData.year_level,
      });

      if (error) {
        addToast(error, 'error');
        return;
      }

      const deletedCount = data?.deletedCount || 0;
      const deletionScopeLabel = isWholeTermScope
        ? 'for the whole term'
        : 'for the selected scope';

      addToast(
        `Deleted ${deletedCount} schedule entr${deletedCount === 1 ? 'y' : 'ies'} ${deletionScopeLabel}.`,
        'success'
      );
      onSuccess();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delete Schedule Entries">
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.warningBox}>
          <FiAlertTriangle className={styles.warningIcon} />
          <div>
            <div className={styles.warningTitle}>This action is permanent</div>
            <div className={styles.warningText}>
              Choose a scope and confirm to remove schedule entries.
              {isWholeTermScope && (
                <>
                  {' '}This will remove <strong>all schedules in the selected term</strong>.
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Delete Scope</label>
          <Select
            value={formData.scope}
            onChange={(e) => handleScopeChange(e.target.value)}
            options={SCOPE_OPTIONS}
          />
        </div>

        {formData.scope === 'program' && (
          <div className={styles.field}>
            <label className={styles.label}>Program</label>
            <Select
              value={formData.program_id}
              onChange={(e) => handleChange('program_id', e.target.value)}
              options={[{ value: '', label: 'Select Program' }, ...programOptions]}
              disabled={!termId}
            />
          </div>
        )}

        {formData.scope === 'section' && (
          <div className={styles.field}>
            <label className={styles.label}>Section</label>
            <Select
              value={formData.section_id}
              onChange={(e) => handleChange('section_id', e.target.value)}
              options={[{ value: '', label: 'Select Section' }, ...sectionOptions]}
              disabled={!termId}
            />
          </div>
        )}

        {formData.scope === 'year_level' && (
          <div className={styles.field}>
            <label className={styles.label}>Year Level</label>
            <Select
              value={formData.year_level}
              onChange={(e) => handleChange('year_level', e.target.value)}
              options={[{ value: '', label: 'Select Year Level' }, ...YEAR_LEVEL_OPTIONS]}
              disabled={!termId}
            />
          </div>
        )}

        <div className={styles.field}>
          <label className={styles.label}>
            Type <strong>{requiredConfirmText}</strong> to confirm
          </label>
          <Input
            value={formData.confirm_text}
            onChange={(e) => handleChange('confirm_text', e.target.value)}
            placeholder={`Type ${requiredConfirmText}`}
            autoComplete="off"
          />
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="danger"
            icon={<FiTrash2 />}
            loading={loading}
            disabled={!canConfirm || loading}
          >
            {isWholeTermScope ? 'Delete Whole Term Schedules' : 'Delete Entries'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
