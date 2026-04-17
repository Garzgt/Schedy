'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import ScheduleTable from '@/app/(admin)/scheduling/manage/components/ScheduleTable';
import {
  getSectionReportFilterOptions,
  getSectionScheduleReport,
} from './services/sectionScheduleService';
import {
  collectSectionIdsFromEntries,
  fetchNstpSubjectMapForSections,
  getNstpSubjectsForSectionIds,
} from '@/utils/nstpSubjects';
import styles from './page.module.css';

const DAYS = [
  { value: 'Monday', label: 'Monday' },
  { value: 'Tuesday', label: 'Tuesday' },
  { value: 'Wednesday', label: 'Wednesday' },
  { value: 'Thursday', label: 'Thursday' },
  { value: 'Friday', label: 'Friday' },
  { value: 'Saturday', label: 'Saturday' },
];

const YEAR_LEVELS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
];

const INITIAL_FILTERS = {
  termId: '',
  programId: '',
  yearLevel: '',
  sectionId: '',
  day: '',
};

function groupEntriesBySection(entries, sectionNstpMap = {}) {
  const groups = new Map();

  entries.forEach((entry) => {
    const sectionId = entry.section?.id || entry.section_id || entry.id;
    const sectionName = entry.section?.section_name || 'Unknown Section';
    const key = String(sectionId);

    if (!groups.has(key)) {
      groups.set(key, {
        sectionId,
        sectionName,
        programCode: entry.program_code || '-',
        yearLevel: entry.section?.year_level || '-',
        entries: [],
      });
    }

    groups.get(key).entries.push(entry);
  });

  return Array.from(groups.values()).sort((left, right) => {
    const programCompare = String(left.programCode || '').localeCompare(String(right.programCode || ''));
    if (programCompare !== 0) return programCompare;

    const yearCompare = Number(left.yearLevel || 0) - Number(right.yearLevel || 0);
    if (yearCompare !== 0) return yearCompare;

    return String(left.sectionName || '').localeCompare(String(right.sectionName || ''));
  }).map((group) => ({
    ...group,
    extraSubjects: getNstpSubjectsForSectionIds(sectionNstpMap, [group.sectionId]),
  }));
}

export default function SectionScheduleReportsPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [entries, setEntries] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [options, setOptions] = useState({
    terms: [],
    programs: [],
    sections: [],
    teachers: [],
    venues: [],
  });
  const [sectionNstpMap, setSectionNstpMap] = useState({});
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    setToasts((prev) => [...prev, { id: Date.now() + Math.random(), message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const loadOptions = useCallback(async (termId = null) => {
    const { data, error } = await getSectionReportFilterOptions(termId);
    if (error) {
      addToast(error, 'error');
      return null;
    }

    setOptions(data);
    return data;
  }, [addToast]);

  const loadEntries = useCallback(async (activeFilters) => {
    if (!activeFilters.termId) {
      setEntries([]);
      return;
    }

    setLoadingEntries(true);
    const { data, error } = await getSectionScheduleReport(activeFilters);

    if (error) {
      addToast(error, 'error');
      setEntries([]);
    } else {
      setEntries(data || []);
    }

    setLoadingEntries(false);
  }, [addToast]);

  useEffect(() => {
    const bootstrap = async () => {
      setLoadingOptions(true);
      const data = await loadOptions();
      setLoadingOptions(false);

      if (!data) return;

      const activeTerm = data.terms.find((term) => term.status === 'active') || data.terms[0];
      if (!activeTerm) return;

      setFilters((prev) => ({
        ...prev,
        termId: prev.termId || activeTerm.id,
      }));
    };

    bootstrap();
  }, [loadOptions]);

  useEffect(() => {
    if (!filters.termId) return;

    const refreshTimer = setTimeout(() => {
      loadOptions(filters.termId);
      loadEntries(filters);
    }, 0);

    return () => window.clearTimeout(refreshTimer);
  }, [filters, loadEntries, loadOptions]);

  useEffect(() => {
    let isActive = true;

    const loadNstp = async () => {
      if (!filters.termId) {
        setSectionNstpMap({});
        return;
      }

      try {
        const [sectionsRes, termRes] = await Promise.all([
          fetch(`/api/sections?term_id=${filters.termId}`),
          fetch(`/api/academic-terms/${filters.termId}`),
        ]);

        const [sectionsJson, termJson] = await Promise.all([
          sectionsRes.json(),
          termRes.json(),
        ]);

        if (!sectionsRes.ok) {
          throw new Error(sectionsJson.error || 'Failed to fetch sections.');
        }

        if (!termRes.ok) {
          throw new Error(termJson.error || 'Failed to fetch term details.');
        }

        const map = await fetchNstpSubjectMapForSections({
          sections: sectionsJson.data || [],
          semester: termJson.data?.semester || '',
        });

        if (isActive) {
          setSectionNstpMap(map);
        }
      } catch (error) {
        console.error('[SectionScheduleReportsPage] NSTP load error:', error);
        if (isActive) {
          setSectionNstpMap({});
          addToast('Failed to load NSTP subject list.', 'error');
        }
      }
    };

    loadNstp();

    return () => {
      isActive = false;
    };
  }, [addToast, filters.termId]);

  const groupedSections = useMemo(
    () => groupEntriesBySection(entries, sectionNstpMap),
    [entries, sectionNstpMap]
  );
  const isGroupedView = !filters.sectionId;

  const extraSubjects = useMemo(() => {
    const targetSectionIds = filters.sectionId
      ? [filters.sectionId]
      : collectSectionIdsFromEntries(entries);

    return getNstpSubjectsForSectionIds(sectionNstpMap, targetSectionIds);
  }, [entries, filters.sectionId, sectionNstpMap]);

  const sectionOptions = useMemo(() => {
    return options.sections
      .filter((section) => !filters.programId || section.program_id === filters.programId)
      .filter((section) => !filters.yearLevel || String(section.year_level) === String(filters.yearLevel))
      .map((section) => ({
        value: section.id,
        label: `${section.section_name} (${section.program?.code || 'N/A'} Y${section.year_level || '-'})`,
      }));
  }, [filters.programId, filters.yearLevel, options.sections]);

  const selectedSectionName = useMemo(() => {
    if (!filters.sectionId) return null;

    const selected = options.sections.find((section) => section.id === filters.sectionId);
    if (selected?.section_name) return selected.section_name;

    return entries.find((entry) => entry.section?.section_name)?.section?.section_name || null;
  }, [entries, filters.sectionId, options.sections]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      if (key === 'termId') {
        return {
          ...prev,
          termId: value,
          programId: '',
          yearLevel: '',
          sectionId: '',
        };
      }

      if (key === 'programId') {
        return {
          ...prev,
          programId: value,
          sectionId: '',
        };
      }

      if (key === 'yearLevel') {
        return {
          ...prev,
          yearLevel: value,
          sectionId: '',
        };
      }

      return {
        ...prev,
        [key]: value,
      };
    });
  };

  const clearFilters = () => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      termId: prev.termId,
    }));
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Section Schedule Reports"
        subtitle="Browse grouped section schedules using the same two-table layout from Manage Schedules."
      />

      <div className={styles.filterPanel}>
        <Select
          label="Academic Term"
          value={filters.termId}
          onChange={(event) => handleFilterChange('termId', event.target.value)}
          options={options.terms.map((term) => ({
            value: term.id,
            label: `${term.academic_year} - ${term.semester}`,
          }))}
          placeholder="Select term"
        />

        <Select
          label="Program"
          value={filters.programId}
          onChange={(event) => handleFilterChange('programId', event.target.value)}
          options={options.programs.map((program) => ({
            value: program.id,
            label: `${program.code} - ${program.name}`,
          }))}
          placeholder="All programs"
        />

        <Select
          label="Year Level"
          value={filters.yearLevel}
          onChange={(event) => handleFilterChange('yearLevel', event.target.value)}
          options={YEAR_LEVELS}
          placeholder="All year levels"
        />

        <Select
          label="Section"
          value={filters.sectionId}
          onChange={(event) => handleFilterChange('sectionId', event.target.value)}
          options={sectionOptions}
          placeholder="All sections"
        />

        <Select
          label="Day"
          value={filters.day}
          onChange={(event) => handleFilterChange('day', event.target.value)}
          options={DAYS}
          placeholder="All days"
        />

        <div className={styles.filterActions}>
          <Button variant="secondary" onClick={() => loadEntries(filters)} disabled={!filters.termId || loadingEntries}>
            Refresh
          </Button>
          <Button variant="ghost" onClick={clearFilters}>
            Clear Filters
          </Button>
        </div>
      </div>

      {loadingOptions || loadingEntries ? (
        <div className={styles.loadingWrap}>
          <Skeleton height={580} />
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon="📅"
          title="No section schedules found"
          message="Try changing your term or filters to view generated schedules."
        />
      ) : isGroupedView ? (
        <div className={styles.boardsWrap}>
          <div className={styles.summary}>
            Showing {groupedSections.length} section board{groupedSections.length === 1 ? '' : 's'}.
          </div>

          {groupedSections.map((group) => (
            <div key={group.sectionId} className={styles.boardCard}>
              <div className={styles.metaRow}>
                <span className={styles.metaPill}>Program: {group.programCode}</span>
                <span className={styles.metaPill}>Year: {group.yearLevel}</span>
                <span className={styles.metaPill}>{group.entries.length} block{group.entries.length === 1 ? '' : 's'}</span>
              </div>

              <ScheduleTable
                entries={group.entries}
                sectionName={group.sectionName}
                bannerLabel="Section"
                showSection={false}
                showTeacher={true}
                showVenue={true}
                showEntryActions={false}
                extraSubjects={group.extraSubjects}
                manualMode={false}
                manualTemplates={[]}
                externalDragTemplate={null}
                clickPlacementMode={false}
                onCreateEntryFromTemplate={null}
              />
            </div>
          ))}
        </div>
      ) : (
        <ScheduleTable
          entries={entries}
          sectionName={selectedSectionName}
          bannerLabel="Section"
          showSection={false}
          showTeacher={true}
          showVenue={true}
          showEntryActions={false}
          extraSubjects={extraSubjects}
          manualMode={false}
          manualTemplates={[]}
          externalDragTemplate={null}
          clickPlacementMode={false}
          onCreateEntryFromTemplate={null}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}

