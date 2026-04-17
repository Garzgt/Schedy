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
  getTeacherReportFilterOptions,
  getTeacherScheduleReport,
} from './services/teacherScheduleService';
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
  department: '',
  teacherId: '',
  day: '',
};

function groupEntriesByTeacher(entries, sectionNstpMap = {}) {
  const groups = new Map();

  entries.forEach((entry) => {
    const teacherId = entry.teacher?.id || entry.teacher_id || entry.id;
    const teacherName = entry.teacher?.name || 'Unassigned Teacher';
    const key = String(teacherId);

    if (!groups.has(key)) {
      groups.set(key, {
        teacherId,
        teacherName,
        departments: Array.isArray(entry.teacher?.departments)
          ? entry.teacher.departments
          : [],
        entries: [],
      });
    }

    groups.get(key).entries.push(entry);
  });

  return Array.from(groups.values()).sort((left, right) => {
    return String(left.teacherName || '').localeCompare(String(right.teacherName || ''));
  }).map((group) => {
    const sectionIds = collectSectionIdsFromEntries(group.entries);
    return {
      ...group,
      extraSubjects: getNstpSubjectsForSectionIds(sectionNstpMap, sectionIds),
    };
  });
}

export default function TeacherScheduleReportsPage() {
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
    const { data, error } = await getTeacherReportFilterOptions(termId);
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
    const { data, error } = await getTeacherScheduleReport(activeFilters);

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
        console.error('[TeacherScheduleReportsPage] NSTP load error:', error);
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

  const groupedTeachers = useMemo(
    () => groupEntriesByTeacher(entries, sectionNstpMap),
    [entries, sectionNstpMap]
  );
  const isGroupedView = !filters.teacherId;

  const extraSubjects = useMemo(() => {
    const sectionIds = collectSectionIdsFromEntries(entries);
    return getNstpSubjectsForSectionIds(sectionNstpMap, sectionIds);
  }, [entries, sectionNstpMap]);

  const departmentOptions = useMemo(() => {
    const set = new Set();

    options.teachers.forEach((teacher) => {
      if (!Array.isArray(teacher.departments)) return;
      teacher.departments.forEach((department) => set.add(department));
    });

    return Array.from(set)
      .sort((left, right) => String(left).localeCompare(String(right)))
      .map((department) => ({ value: department, label: department }));
  }, [options.teachers]);

  const teacherOptions = useMemo(() => {
    return options.teachers
      .filter((teacher) => {
        if (!filters.department) return true;
        return Array.isArray(teacher.departments) && teacher.departments.includes(filters.department);
      })
      .map((teacher) => ({
        value: teacher.id,
        label: teacher.name,
      }))
      .sort((left, right) => String(left.label).localeCompare(String(right.label)));
  }, [filters.department, options.teachers]);

  const selectedTeacherName = useMemo(() => {
    if (!filters.teacherId) return null;

    const selected = options.teachers.find((teacher) => teacher.id === filters.teacherId);
    if (selected?.name) return selected.name;

    return entries.find((entry) => entry.teacher?.name)?.teacher?.name || null;
  }, [entries, filters.teacherId, options.teachers]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      if (key === 'termId') {
        return {
          ...prev,
          termId: value,
          programId: '',
          department: '',
          teacherId: '',
        };
      }

      if (key === 'department') {
        return {
          ...prev,
          department: value,
          teacherId: '',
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
        title="Teacher Schedule Reports"
        subtitle="Review load distribution with grouped teacher boards and section-level blocks."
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
          label="Department"
          value={filters.department}
          onChange={(event) => handleFilterChange('department', event.target.value)}
          options={departmentOptions}
          placeholder="All departments"
        />

        <Select
          label="Teacher"
          value={filters.teacherId}
          onChange={(event) => handleFilterChange('teacherId', event.target.value)}
          options={teacherOptions}
          placeholder="All teachers"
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
          icon="👩‍🏫"
          title="No teacher schedules found"
          message="Try changing your term or filters to view generated schedules."
        />
      ) : isGroupedView ? (
        <div className={styles.boardsWrap}>
          <div className={styles.summary}>
            Showing {groupedTeachers.length} teacher board{groupedTeachers.length === 1 ? '' : 's'}.
          </div>

          {groupedTeachers.map((group) => (
            <div key={group.teacherId} className={styles.boardCard}>
              <div className={styles.metaRow}>
                {group.departments.length > 0 ? (
                  group.departments.map((department) => (
                    <span key={`${group.teacherId}-${department}`} className={styles.metaPill}>
                      {department}
                    </span>
                  ))
                ) : (
                  <span className={styles.metaPill}>No department tag</span>
                )}
                <span className={styles.metaPill}>{group.entries.length} block{group.entries.length === 1 ? '' : 's'}</span>
              </div>

              <ScheduleTable
                entries={group.entries}
                sectionName={group.teacherName}
                bannerLabel="Teacher"
                showSection={true}
                showTeacher={false}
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
          sectionName={selectedTeacherName}
          bannerLabel="Teacher"
          showSection={true}
          showTeacher={false}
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

