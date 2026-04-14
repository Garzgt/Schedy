// app/(admin)/scheduling/manage/components/ScheduleFilterBar.jsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { FiFilter, FiX } from 'react-icons/fi';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { getFilterOptions } from '../services/manageService';
import styles from './ScheduleFilterBar.module.css';

export default function ScheduleFilterBar({
  filters,
  onFilterChange,
  entriesCount,
}) {
  const [options, setOptions] = useState({
    terms: [],
    programs: [],
    sections: [],
    teachers: [],
    venues: [],
  });

  // Load initial options (terms, programs, teachers, venues)
  useEffect(() => {
    async function loadOptions() {
      const { data } = await getFilterOptions();
      if (data) {
        setOptions(data);

        // Auto-select active term if none selected
        if (!filters.termId && data.terms?.length > 0) {
          const activeTerm = data.terms.find((t) => t.status === 'active');
          if (activeTerm) {
            onFilterChange({
              termId: activeTerm.id,
              programId: '',
              yearLevel: '',
              sectionId: '',
              teacherId: '',
              venueId: '',
              day: '',
            });
          }
        }
      }
    }
    loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch sections when term changes
  useEffect(() => {
    async function loadSections() {
      if (!filters.termId) {
        setOptions((prev) => ({ ...prev, sections: [] }));
        return;
      }

      const { data } = await getFilterOptions(filters.termId);
      if (data) {
        setOptions((prev) => ({ ...prev, sections: data.sections }));
      }
    }
    loadSections();
  }, [filters.termId]);

  // Filter sections by selected program
  const filteredSections = useMemo(() => {
    let sects = options.sections || [];

    if (filters.programId) {
      sects = sects.filter((s) => s.program_id === filters.programId);
    }

    if (filters.yearLevel) {
      sects = sects.filter((s) => String(s.year_level) === String(filters.yearLevel));
    }

    return sects.sort((a, b) => {
      const nameA = a.section_name || '';
      const nameB = b.section_name || '';
      return nameA.localeCompare(nameB);
    });
  }, [filters.programId, filters.yearLevel, options.sections]);

  const termOptions = [
    { value: '', label: '— Select Term —' },
    ...options.terms.map((t) => ({
      value: t.id,
      label: `${t.academic_year} - ${t.semester} Semester${t.status === 'active' ? ' ✓' : ''}`,
    })),
  ];

  const programOptions = [
    { value: '', label: 'All Programs' },
    ...options.programs.map((p) => ({
      value: p.id,
      label: p.code,
    })),
  ];

  const sectionOptions = [
    { value: '', label: 'All Sections' },
    ...filteredSections.map((s) => ({
      value: s.id,
      label: `${s.section_name} (Y${s.year_level})`,
    })),
  ];

  const yearLevelOptions = [
    { value: '', label: 'All Year Levels' },
    { value: '1', label: 'Year 1' },
    { value: '2', label: 'Year 2' },
    { value: '3', label: 'Year 3' },
    { value: '4', label: 'Year 4' },
  ];

  const teacherOptions = [
    { value: '', label: 'All Teachers' },
    ...options.teachers.map((t) => ({
      value: t.id,
      label: t.name,
    })),
  ];

  const venueOptions = [
    { value: '', label: 'All Venues' },
    ...options.venues.map((v) => ({
      value: v.id,
      label: v.name,
    })),
  ];

  const dayOptions = [
    { value: '', label: 'All Days' },
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
  ];

  const handleChange = (key, value) => {
    if (key === 'termId') {
      onFilterChange({
        termId: value,
        programId: '',
        yearLevel: '',
        sectionId: '',
        teacherId: '',
        venueId: '',
        day: '',
      });
    } else if (key === 'programId') {
      onFilterChange({ ...filters, programId: value, sectionId: '' });
    } else if (key === 'yearLevel') {
      onFilterChange({ ...filters, yearLevel: value, sectionId: '' });
    } else {
      onFilterChange({ ...filters, [key]: value });
    }
  };

  const clearFilters = () => {
    onFilterChange({
      termId: filters.termId,
      programId: '',
      yearLevel: '',
      sectionId: '',
      teacherId: '',
      venueId: '',
      day: '',
    });
  };

  const hasActiveFilters =
    filters.programId ||
    filters.yearLevel ||
    filters.sectionId ||
    filters.teacherId ||
    filters.venueId ||
    filters.day;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.icon}>
          <FiFilter />
        </div>
        <h3 className={styles.title}>Filters</h3>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            icon={<FiX />}
          >
            Clear
          </Button>
        )}
        {filters.termId && (
          <div className={styles.badge}>
            {entriesCount} {entriesCount === 1 ? 'entry' : 'entries'}
          </div>
        )}
      </div>

      <div className={styles.grid}>
        <div className={styles.field}>
          <label className={styles.label}>
            Term <span className={styles.required}>*</span>
          </label>
          <Select
            value={filters.termId}
            onChange={(e) => handleChange('termId', e.target.value)}
            options={termOptions}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Program</label>
          <Select
            value={filters.programId}
            onChange={(e) => handleChange('programId', e.target.value)}
            options={programOptions}
            disabled={!filters.termId}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Section</label>
          <Select
            value={filters.sectionId}
            onChange={(e) => handleChange('sectionId', e.target.value)}
            options={sectionOptions}
            disabled={!filters.termId}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Year Level</label>
          <Select
            value={filters.yearLevel || ''}
            onChange={(e) => handleChange('yearLevel', e.target.value)}
            options={yearLevelOptions}
            disabled={!filters.termId}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Teacher</label>
          <Select
            value={filters.teacherId}
            onChange={(e) => handleChange('teacherId', e.target.value)}
            options={teacherOptions}
            disabled={!filters.termId}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Venue</label>
          <Select
            value={filters.venueId}
            onChange={(e) => handleChange('venueId', e.target.value)}
            options={venueOptions}
            disabled={!filters.termId}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Day</label>
          <Select
            value={filters.day}
            onChange={(e) => handleChange('day', e.target.value)}
            options={dayOptions}
            disabled={!filters.termId}
          />
        </div>
      </div>
    </div>
  );
}