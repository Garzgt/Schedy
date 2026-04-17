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
  getVenueReportFilterOptions,
  getVenueScheduleReport,
} from './services/venueScheduleService';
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

const INITIAL_FILTERS = {
  termId: '',
  programId: '',
  venueType: '',
  venueSubtype: '',
  venueId: '',
  day: '',
};

function groupEntriesByVenue(entries, sectionNstpMap = {}) {
  const groups = new Map();

  entries.forEach((entry) => {
    const venueId = entry.venue?.id || entry.venue_id || entry.id;
    const venueName = entry.venue?.name || 'Unassigned Venue';
    const key = String(venueId);

    if (!groups.has(key)) {
      groups.set(key, {
        venueId,
        venueName,
        venueType: entry.venue?.venue_type || '-',
        venueSubtype: entry.venue?.venue_subtype || '-',
        entries: [],
      });
    }

    groups.get(key).entries.push(entry);
  });

  return Array.from(groups.values()).sort((left, right) => {
    return String(left.venueName || '').localeCompare(String(right.venueName || ''));
  }).map((group) => {
    const sectionIds = collectSectionIdsFromEntries(group.entries);
    return {
      ...group,
      extraSubjects: getNstpSubjectsForSectionIds(sectionNstpMap, sectionIds),
    };
  });
}

export default function RoomVenueScheduleReportsPage() {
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
    const { data, error } = await getVenueReportFilterOptions(termId);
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
    const { data, error } = await getVenueScheduleReport(activeFilters);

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
        console.error('[RoomVenueScheduleReportsPage] NSTP load error:', error);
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

  const groupedVenues = useMemo(
    () => groupEntriesByVenue(entries, sectionNstpMap),
    [entries, sectionNstpMap]
  );
  const isGroupedView = !filters.venueId;

  const extraSubjects = useMemo(() => {
    const sectionIds = collectSectionIdsFromEntries(entries);
    return getNstpSubjectsForSectionIds(sectionNstpMap, sectionIds);
  }, [entries, sectionNstpMap]);

  const venueTypeOptions = useMemo(() => {
    const set = new Set();

    options.venues.forEach((venue) => {
      if (venue.venue_type) set.add(venue.venue_type);
    });

    return Array.from(set)
      .sort((left, right) => String(left).localeCompare(String(right)))
      .map((venueType) => ({ value: venueType, label: venueType }));
  }, [options.venues]);

  const venueSubtypeOptions = useMemo(() => {
    const set = new Set();

    options.venues
      .filter((venue) => !filters.venueType || venue.venue_type === filters.venueType)
      .forEach((venue) => {
        if (venue.venue_subtype) set.add(venue.venue_subtype);
      });

    return Array.from(set)
      .sort((left, right) => String(left).localeCompare(String(right)))
      .map((venueSubtype) => ({ value: venueSubtype, label: venueSubtype }));
  }, [filters.venueType, options.venues]);

  const venueOptions = useMemo(() => {
    return options.venues
      .filter((venue) => !filters.venueType || venue.venue_type === filters.venueType)
      .filter((venue) => !filters.venueSubtype || venue.venue_subtype === filters.venueSubtype)
      .map((venue) => ({
        value: venue.id,
        label: `${venue.name} (${venue.venue_type || '-'} / ${venue.venue_subtype || '-'})`,
      }))
      .sort((left, right) => String(left.label).localeCompare(String(right.label)));
  }, [filters.venueSubtype, filters.venueType, options.venues]);

  const selectedVenueName = useMemo(() => {
    if (!filters.venueId) return null;

    const selected = options.venues.find((venue) => venue.id === filters.venueId);
    if (selected?.name) return selected.name;

    return entries.find((entry) => entry.venue?.name)?.venue?.name || null;
  }, [entries, filters.venueId, options.venues]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      if (key === 'termId') {
        return {
          ...prev,
          termId: value,
          programId: '',
          venueType: '',
          venueSubtype: '',
          venueId: '',
        };
      }

      if (key === 'venueType') {
        return {
          ...prev,
          venueType: value,
          venueSubtype: '',
          venueId: '',
        };
      }

      if (key === 'venueSubtype') {
        return {
          ...prev,
          venueSubtype: value,
          venueId: '',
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
        title="Room & Venue Schedule Reports"
        subtitle="View room utilization with grouped venue boards and per-subject breakdown tables."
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
          label="Venue Type"
          value={filters.venueType}
          onChange={(event) => handleFilterChange('venueType', event.target.value)}
          options={venueTypeOptions}
          placeholder="All venue types"
        />

        <Select
          label="Venue Subtype"
          value={filters.venueSubtype}
          onChange={(event) => handleFilterChange('venueSubtype', event.target.value)}
          options={venueSubtypeOptions}
          placeholder="All subtypes"
        />

        <Select
          label="Room / Venue"
          value={filters.venueId}
          onChange={(event) => handleFilterChange('venueId', event.target.value)}
          options={venueOptions}
          placeholder="All rooms/venues"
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
          icon="🏫"
          title="No room or venue schedules found"
          message="Try changing your term or filters to view generated schedules."
        />
      ) : isGroupedView ? (
        <div className={styles.boardsWrap}>
          <div className={styles.summary}>
            Showing {groupedVenues.length} room/venue board{groupedVenues.length === 1 ? '' : 's'}.
          </div>

          {groupedVenues.map((group) => (
            <div key={group.venueId} className={styles.boardCard}>
              <div className={styles.metaRow}>
                <span className={styles.metaPill}>Type: {group.venueType}</span>
                <span className={styles.metaPill}>Subtype: {group.venueSubtype}</span>
                <span className={styles.metaPill}>{group.entries.length} block{group.entries.length === 1 ? '' : 's'}</span>
              </div>

              <ScheduleTable
                entries={group.entries}
                sectionName={group.venueName}
                bannerLabel="Room / Venue"
                showSection={true}
                showTeacher={true}
                showVenue={false}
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
          sectionName={selectedVenueName}
          bannerLabel="Room / Venue"
          showSection={true}
          showTeacher={true}
          showVenue={false}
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

