// app/(admin)/scheduling/manage/components/ScheduleFilterBar.jsx
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { FiAlertCircle, FiFilter, FiSliders, FiTarget, FiX } from 'react-icons/fi';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import { getFilterOptions } from '../services/manageService';
import styles from './ScheduleFilterBar.module.css';

const YEAR_LEVEL_LABEL = {
  '1': 'Year 1',
  '2': 'Year 2',
  '3': 'Year 3',
  '4': 'Year 4',
};

function formatVenueTypeLabel(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function ScheduleFilterBar({
  filters,
  onFilterChange,
  entriesCount,
}) {
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [teacherDepartment, setTeacherDepartment] = useState('all');
  const [venueTypeFilter, setVenueTypeFilter] = useState('all');
  const [options, setOptions] = useState({
    terms: [],
    programs: [],
    sections: [],
    teachers: [],
    venues: [],
  });

  // Load initial options (terms, programs, teachers, venues)
  useEffect(() => {
    let isActive = true;

    async function loadOptions() {
      setOptionsLoading(true);
      setLoadError('');

      const { data, error } = await getFilterOptions();
      if (!isActive) return;

      if (error) {
        setLoadError(error);
        setOptionsLoading(false);
        return;
      }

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

      setOptionsLoading(false);
    }

    loadOptions();

    return () => {
      isActive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch sections when term changes
  useEffect(() => {
    let isActive = true;

    async function loadSections() {
      if (!filters.termId) {
        setOptions((prev) => ({ ...prev, sections: [] }));
        setSectionLoading(false);
        return;
      }

      setLoadError('');
      setSectionLoading(true);
      const { data, error } = await getFilterOptions(filters.termId);
      if (!isActive) return;

      if (error) {
        setLoadError(error);
        setSectionLoading(false);
        return;
      }

      if (data) {
        setOptions((prev) => ({ ...prev, sections: data.sections }));
      }

      setSectionLoading(false);
    }

    loadSections();

    return () => {
      isActive = false;
    };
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

  const selectedProgram = useMemo(
    () => options.programs.find((program) => program.id === filters.programId) || null,
    [filters.programId, options.programs]
  );

  const selectedTeacher = useMemo(
    () => options.teachers.find((teacher) => teacher.id === filters.teacherId) || null,
    [filters.teacherId, options.teachers]
  );

  const selectedVenue = useMemo(
    () => options.venues.find((venue) => venue.id === filters.venueId) || null,
    [filters.venueId, options.venues]
  );

  const selectedSection = useMemo(
    () => options.sections.find((section) => section.id === filters.sectionId) || null,
    [filters.sectionId, options.sections]
  );

  const termOptions = options.terms.map((term) => ({
    value: term.id,
    label:
      `${term.academic_year} - ${term.semester} Semester` +
      `${term.status === 'active' ? ' (Active)' : ''}`,
  }));

  const programOptions = options.programs.map((program) => ({
    value: program.id,
    label: program.name ? `${program.code} - ${program.name}` : program.code,
  }));

  const sectionOptions = filteredSections.map((section) => ({
    value: section.id,
    label: `${section.section_name} - Y${section.year_level}` +
      `${section.program?.code ? ` (${section.program.code})` : ''}`,
  }));

  const yearLevelOptions = [
    { value: '1', label: 'Year 1' },
    { value: '2', label: 'Year 2' },
    { value: '3', label: 'Year 3' },
    { value: '4', label: 'Year 4' },
  ];

  const departmentOptions = useMemo(() => {
    const departments = new Set();

    (options.teachers || []).forEach((teacher) => {
      (Array.isArray(teacher.departments) ? teacher.departments : []).forEach((department) => {
        if (department) {
          departments.add(String(department).trim());
        }
      });
    });

    return [
      { value: 'all', label: 'All Departments' },
      ...Array.from(departments)
        .filter(Boolean)
        .sort((left, right) => left.localeCompare(right))
        .map((department) => ({ value: department, label: department })),
    ];
  }, [options.teachers]);

  const filteredTeachers = useMemo(() => {
    if (teacherDepartment === 'all') {
      return options.teachers || [];
    }

    return (options.teachers || []).filter((teacher) =>
      Array.isArray(teacher.departments) && teacher.departments.includes(teacherDepartment)
    );
  }, [options.teachers, teacherDepartment]);

  const teacherOptions = useMemo(() =>
    filteredTeachers.map((teacher) => ({
      value: teacher.id,
      label: teacher.name,
    })),
  [filteredTeachers]);

  const venueTypeOptions = useMemo(() => {
    const types = new Set();
    (options.venues || []).forEach((venue) => {
      if (venue.venue_type) {
        types.add(String(venue.venue_type));
      }
    });

    return [
      { value: 'all', label: 'All Venue Types' },
      ...Array.from(types)
        .sort((left, right) => left.localeCompare(right))
        .map((type) => ({ value: type, label: formatVenueTypeLabel(type) })),
    ];
  }, [options.venues]);

  const filteredVenues = useMemo(() => {
    if (venueTypeFilter === 'all') {
      return options.venues || [];
    }

    return (options.venues || []).filter((venue) => venue.venue_type === venueTypeFilter);
  }, [options.venues, venueTypeFilter]);

  const venueOptions = useMemo(() =>
    filteredVenues.map((venue) => ({
      value: venue.id,
      label: venue.name,
    })),
  [filteredVenues]);

  const dayOptions = [
    { value: 'Monday', label: 'Monday' },
    { value: 'Tuesday', label: 'Tuesday' },
    { value: 'Wednesday', label: 'Wednesday' },
    { value: 'Thursday', label: 'Thursday' },
    { value: 'Friday', label: 'Friday' },
    { value: 'Saturday', label: 'Saturday' },
  ];

  useEffect(() => {
    if (!filters.teacherId) return;

    const stillVisible = filteredTeachers.some((teacher) => teacher.id === filters.teacherId);
    if (!stillVisible) {
      onFilterChange({ ...filters, teacherId: '' });
    }
  }, [filteredTeachers, filters, onFilterChange]);

  useEffect(() => {
    if (!filters.venueId) return;

    const stillVisible = filteredVenues.some((venue) => venue.id === filters.venueId);
    if (!stillVisible) {
      onFilterChange({ ...filters, venueId: '' });
    }
  }, [filteredVenues, filters, onFilterChange]);

  const sectionHint = useMemo(() => {
    if (!filters.termId) {
      return 'Select a term first to load matching sections.';
    }

    if (sectionLoading) {
      return 'Loading sections...';
    }

    if (filteredSections.length === 0) {
      if (filters.programId || filters.yearLevel) {
        return 'No section matches the selected Program and Year Level.';
      }

      return 'No sections are available for this term yet.';
    }

    if (filteredSections.length === 1 && !filters.sectionId) {
      return '1 section available. Select it to lock your schedule target.';
    }

    return `${filteredSections.length} matching sections. Select one for clearer scheduling context.`;
  }, [
    filters.programId,
    filters.sectionId,
    filters.termId,
    filters.yearLevel,
    filteredSections.length,
    sectionLoading,
  ]);

  const activeFilterChips = useMemo(() => {
    const chips = [];

    if (teacherDepartment !== 'all') {
      chips.push({
        key: 'teacherDepartment',
        label: `Department: ${teacherDepartment}`,
      });
    }

    if (venueTypeFilter !== 'all') {
      chips.push({
        key: 'venueTypeFilter',
        label: `Venue Type: ${formatVenueTypeLabel(venueTypeFilter)}`,
      });
    }

    if (filters.programId) {
      chips.push({
        key: 'programId',
        label: `Program: ${selectedProgram?.code || 'Selected'}`,
      });
    }

    if (filters.yearLevel) {
      chips.push({
        key: 'yearLevel',
        label: `Year: ${YEAR_LEVEL_LABEL[filters.yearLevel] || filters.yearLevel}`,
      });
    }

    if (filters.sectionId) {
      chips.push({
        key: 'sectionId',
        label: `Section: ${selectedSection?.section_name || 'Selected'}`,
      });
    }

    if (filters.teacherId) {
      chips.push({
        key: 'teacherId',
        label: `Teacher: ${selectedTeacher?.name || 'Selected'}`,
      });
    }

    if (filters.venueId) {
      chips.push({
        key: 'venueId',
        label: `Venue: ${selectedVenue?.name || 'Selected'}`,
      });
    }

    if (filters.day) {
      chips.push({
        key: 'day',
        label: `Day: ${filters.day}`,
      });
    }

    return chips;
  }, [
    filters.day,
    filters.programId,
    filters.sectionId,
    filters.teacherId,
    filters.venueId,
    filters.yearLevel,
    selectedProgram,
    selectedSection,
    selectedTeacher,
    selectedVenue,
    teacherDepartment,
    venueTypeFilter,
  ]);

  const hasActiveFilters = activeFilterChips.length > 0;
  const isScopeReady = Boolean(filters.termId && filters.sectionId);
  const canChooseDependentFilters = Boolean(filters.termId);

  const handleChange = useCallback((key, value) => {
    if (key === 'termId') {
      setTeacherDepartment('all');
      setVenueTypeFilter('all');
      onFilterChange({
        termId: value,
        programId: '',
        yearLevel: '',
        sectionId: '',
        teacherId: '',
        venueId: '',
        day: '',
      });
      return;
    }

    if (key === 'programId') {
      onFilterChange({ ...filters, programId: value, sectionId: '' });
      return;
    }

    if (key === 'yearLevel') {
      onFilterChange({ ...filters, yearLevel: value, sectionId: '' });
      return;
    }

    onFilterChange({ ...filters, [key]: value });
  }, [filters, onFilterChange]);

  const clearFilters = useCallback(() => {
    setTeacherDepartment('all');
    setVenueTypeFilter('all');
    onFilterChange({
      termId: filters.termId,
      programId: '',
      yearLevel: '',
      sectionId: '',
      teacherId: '',
      venueId: '',
      day: '',
    });
  }, [filters.termId, onFilterChange]);

  const removeChip = useCallback((key) => {
    if (key === 'teacherDepartment') {
      setTeacherDepartment('all');
      return;
    }

    if (key === 'venueTypeFilter') {
      setVenueTypeFilter('all');
      return;
    }

    handleChange(key, '');
  }, [handleChange]);

  const sectionHintIsWarning =
    Boolean(filters.termId) && !sectionLoading && filteredSections.length === 0;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.icon}>
          <FiFilter />
        </div>

        <div className={styles.titleBlock}>
          <h3 className={styles.title}>Schedule Filters</h3>
          <p className={styles.subtitle}>
            Select your target section first, then apply optional filters to refine the table.
          </p>
        </div>

        <div className={styles.headerActions}>
          {filters.termId && (
            <div className={styles.badge}>
              {entriesCount} {entriesCount === 1 ? 'entry' : 'entries'}
            </div>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <FiX /> Clear Filters
            </Button>
          )}
        </div>
      </div>

      {loadError && (
        <div className={styles.errorBanner}>
          <FiAlertCircle />
          <span>{loadError}</span>
        </div>
      )}

      <div className={styles.statusRow}>
        <span className={`${styles.statusPill} ${filters.termId ? styles.statusDone : styles.statusPending}`}>
          1. Term
        </span>
        <span className={`${styles.statusPill} ${isScopeReady ? styles.statusDone : styles.statusPending}`}>
          2. Section Scope
        </span>
        <span className={`${styles.statusPill} ${hasActiveFilters ? styles.statusDone : styles.statusPending}`}>
          3. Optional Refinements
        </span>
      </div>

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <div className={styles.groupIcon}><FiTarget /></div>
          <div>
            <h4 className={styles.groupTitle}>Target Scope</h4>
            <p className={styles.groupDescription}>Define exactly which class schedule you are working on.</p>
          </div>
        </div>

        <div className={styles.groupGridPrimary}>
          <div className={styles.field}>
            <label className={styles.label}>
              Term <span className={styles.required}>*</span>
            </label>
            <Select
              value={filters.termId}
              onChange={(event) => handleChange('termId', event.target.value)}
              options={termOptions}
              placeholder={optionsLoading ? 'Loading terms...' : 'Select Academic Term'}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Program</label>
            <Select
              value={filters.programId}
              onChange={(event) => handleChange('programId', event.target.value)}
              options={programOptions}
              placeholder="All Programs"
              disabled={!canChooseDependentFilters}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Year Level</label>
            <Select
              value={filters.yearLevel || ''}
              onChange={(event) => handleChange('yearLevel', event.target.value)}
              options={yearLevelOptions}
              placeholder="All Year Levels"
              disabled={!canChooseDependentFilters}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Section</label>
            <Select
              value={filters.sectionId}
              onChange={(event) => handleChange('sectionId', event.target.value)}
              options={sectionOptions}
              placeholder={sectionLoading ? 'Loading Sections...' : 'All Sections'}
              disabled={!canChooseDependentFilters || filteredSections.length === 0}
            />
            <p className={`${styles.fieldHint} ${sectionHintIsWarning ? styles.fieldHintWarning : ''}`}>
              {sectionHint}
            </p>
          </div>
        </div>
      </div>

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <div className={styles.groupIcon}><FiSliders /></div>
          <div>
            <h4 className={styles.groupTitle}>Optional Refinements</h4>
            <p className={styles.groupDescription}>Narrow long lists first, then choose exact teacher or venue.</p>
          </div>
        </div>

        <div className={styles.groupGridSecondary}>
          <div className={styles.field}>
            <label className={styles.label}>Department</label>
            <Select
              value={teacherDepartment}
              onChange={(event) => setTeacherDepartment(event.target.value)}
              options={departmentOptions}
              placeholder="Select Department"
              disabled={!canChooseDependentFilters || departmentOptions.length <= 1}
            />
            <p className={styles.fieldHint}>
              {teacherDepartment === 'all'
                ? 'Select a department to reduce teacher list crowding.'
                : `Teacher list is filtered to ${teacherDepartment}.`}
            </p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Teacher</label>
            <Select
              value={filters.teacherId}
              onChange={(event) => handleChange('teacherId', event.target.value)}
              options={teacherOptions}
              placeholder={
                teacherDepartment === 'all'
                  ? 'All Teachers'
                  : `Teachers in ${teacherDepartment}`
              }
              disabled={!canChooseDependentFilters || filteredTeachers.length === 0}
            />
            <p className={styles.fieldHint}>
              {!canChooseDependentFilters
                ? 'Select a term first.'
                : `${filteredTeachers.length} teacher${filteredTeachers.length === 1 ? '' : 's'} available.`}
            </p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Venue Type</label>
            <Select
              value={venueTypeFilter}
              onChange={(event) => setVenueTypeFilter(event.target.value)}
              options={venueTypeOptions}
              placeholder="Select Venue Type"
              disabled={!canChooseDependentFilters || venueTypeOptions.length <= 1}
            />
            <p className={styles.fieldHint}>
              {venueTypeFilter === 'all'
                ? 'Select venue type to shorten the venue dropdown.'
                : `Venue list is filtered to ${formatVenueTypeLabel(venueTypeFilter)}.`}
            </p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Venue</label>
            <Select
              value={filters.venueId}
              onChange={(event) => handleChange('venueId', event.target.value)}
              options={venueOptions}
              placeholder={
                venueTypeFilter === 'all'
                  ? 'All Venues'
                  : `${formatVenueTypeLabel(venueTypeFilter)} Venues`
              }
              disabled={!canChooseDependentFilters || filteredVenues.length === 0}
            />
            <p className={styles.fieldHint}>
              {!canChooseDependentFilters
                ? 'Select a term first.'
                : `${filteredVenues.length} venue${filteredVenues.length === 1 ? '' : 's'} available.`}
            </p>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Day</label>
            <Select
              value={filters.day}
              onChange={(event) => handleChange('day', event.target.value)}
              options={dayOptions}
              placeholder="All Days"
              disabled={!canChooseDependentFilters}
            />
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <div className={styles.activeFiltersWrap}>
          <p className={styles.activeFiltersLabel}>Active Filters</p>
          <div className={styles.chipRow}>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className={styles.filterChip}
                onClick={() => removeChip(chip.key)}
                title={`Remove ${chip.label}`}
              >
                <span>{chip.label}</span>
                <FiX />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}