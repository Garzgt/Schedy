'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { ToastContainer } from '@/components/ui/Toast';
import {
  exportManageScheduleToPdf,
  exportManageScheduleToXlsx,
} from '@/utils/manageScheduleExport';
import {
  collectSectionIdsFromEntries,
  fetchNstpSubjectMapForSections,
  getNstpSubjectsForSectionIds,
} from '@/utils/nstpSubjects';
import ExportOptions from './components/ExportOptions';
import PrintPreview from './components/PrintPreview';
import {
  DAY_OPTIONS,
  REPORT_TYPE_OPTIONS,
  YEAR_LEVEL_OPTIONS,
  buildExportPayload,
  buildGroupedBoards,
  buildHeadingName,
  getIsGroupedView,
  getPrintExportEntries,
  getPrintExportFilterOptions,
  getReportTypeConfig,
} from './services/exportService';
import styles from './page.module.css';

const INITIAL_FILTERS = {
  termId: '',
  programId: '',
  yearLevel: '',
  sectionId: '',
  teacherId: '',
  venueId: '',
  day: '',
  department: '',
  venueType: '',
  venueSubtype: '',
};

export default function PrintExportReportsPage() {
  const [reportType, setReportType] = useState('section');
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
  const [exportingFormat, setExportingFormat] = useState('');

  const addToast = useCallback((message, type = 'info') => {
    setToasts((prev) => [...prev, { id: Date.now() + Math.random(), message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const loadOptions = useCallback(async (termId = null) => {
    const { data, error } = await getPrintExportFilterOptions(termId);

    if (error) {
      addToast(error, 'error');
      return null;
    }

    setOptions(data);
    return data;
  }, [addToast]);

  const loadEntries = useCallback(async (activeReportType, activeFilters) => {
    if (!activeFilters.termId) {
      setEntries([]);
      return;
    }

    setLoadingEntries(true);
    const { data, error } = await getPrintExportEntries(activeReportType, activeFilters);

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
      loadEntries(reportType, filters);
    }, 0);

    return () => window.clearTimeout(refreshTimer);
  }, [filters, loadEntries, loadOptions, reportType]);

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
        console.error('[PrintExportReportsPage] NSTP load error:', error);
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

  const reportConfig = useMemo(() => getReportTypeConfig(reportType), [reportType]);

  const groupedView = useMemo(
    () => getIsGroupedView(reportType, filters),
    [filters, reportType]
  );

  const groupedBoards = useMemo(() => {
    const boards = buildGroupedBoards(entries, reportType);

    return boards.map((board) => {
      const sectionIds = collectSectionIdsFromEntries(board.entries);

      return {
        ...board,
        extraSubjects: getNstpSubjectsForSectionIds(sectionNstpMap, sectionIds),
      };
    });
  }, [entries, reportType, sectionNstpMap]);

  const extraSubjects = useMemo(() => {
    const targetSectionIds = reportType === 'section' && filters.sectionId
      ? [filters.sectionId]
      : collectSectionIdsFromEntries(entries);

    return getNstpSubjectsForSectionIds(sectionNstpMap, targetSectionIds);
  }, [entries, filters.sectionId, reportType, sectionNstpMap]);

  const headingName = useMemo(
    () => buildHeadingName({ reportType, filters, options, entries }),
    [entries, filters, options, reportType]
  );

  const reportTypeLabel = useMemo(() => {
    return REPORT_TYPE_OPTIONS.find((item) => item.value === reportType)?.label || 'Schedule Report';
  }, [reportType]);

  const hasExportableData = entries.length > 0 || extraSubjects.length > 0;

  const sectionOptions = useMemo(() => {
    return options.sections
      .filter((section) => !filters.programId || section.program_id === filters.programId)
      .filter((section) => !filters.yearLevel || String(section.year_level) === String(filters.yearLevel))
      .map((section) => ({
        value: section.id,
        label: `${section.section_name} (${section.program?.code || 'N/A'} Y${section.year_level || '-'})`,
      }));
  }, [filters.programId, filters.yearLevel, options.sections]);

  const departmentOptions = useMemo(() => {
    const unique = new Set();

    options.teachers.forEach((teacher) => {
      if (!Array.isArray(teacher.departments)) return;
      teacher.departments.forEach((department) => unique.add(department));
    });

    return Array.from(unique)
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

  const venueTypeOptions = useMemo(() => {
    const unique = new Set();

    options.venues.forEach((venue) => {
      if (venue.venue_type) unique.add(venue.venue_type);
    });

    return Array.from(unique)
      .sort((left, right) => String(left).localeCompare(String(right)))
      .map((venueType) => ({ value: venueType, label: venueType }));
  }, [options.venues]);

  const venueSubtypeOptions = useMemo(() => {
    const unique = new Set();

    options.venues
      .filter((venue) => !filters.venueType || venue.venue_type === filters.venueType)
      .forEach((venue) => {
        if (venue.venue_subtype) unique.add(venue.venue_subtype);
      });

    return Array.from(unique)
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

  const optionSets = useMemo(() => {
    return {
      reportTypes: REPORT_TYPE_OPTIONS,
      terms: options.terms.map((term) => ({
        value: term.id,
        label: `${term.academic_year} - ${term.semester}`,
      })),
      programs: options.programs.map((program) => ({
        value: program.id,
        label: `${program.code} - ${program.name}`,
      })),
      yearLevels: YEAR_LEVEL_OPTIONS,
      sections: sectionOptions,
      departments: departmentOptions,
      teachers: teacherOptions,
      venueTypes: venueTypeOptions,
      venueSubtypes: venueSubtypeOptions,
      venues: venueOptions,
      days: DAY_OPTIONS,
    };
  }, [
    departmentOptions,
    options.programs,
    options.terms,
    sectionOptions,
    teacherOptions,
    venueOptions,
    venueSubtypeOptions,
    venueTypeOptions,
  ]);

  const handleReportTypeChange = useCallback((value) => {
    setReportType(value || 'section');
    setFilters((prev) => ({
      ...prev,
      yearLevel: '',
      sectionId: '',
      teacherId: '',
      venueId: '',
      department: '',
      venueType: '',
      venueSubtype: '',
    }));
  }, []);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => {
      if (key === 'termId') {
        return {
          ...INITIAL_FILTERS,
          termId: value,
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

      if (key === 'department') {
        return {
          ...prev,
          department: value,
          teacherId: '',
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
  }, []);

  const handleRefresh = useCallback(() => {
    loadEntries(reportType, filters);
  }, [filters, loadEntries, reportType]);

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({
      ...INITIAL_FILTERS,
      termId: prev.termId,
    }));
  }, []);

  const handleExport = useCallback(async (format) => {
    if (!hasExportableData) {
      addToast('No schedule data available to export.', 'warning');
      return;
    }

    try {
      setExportingFormat(format);

      const payload = buildExportPayload({
        reportType,
        entries,
        extraSubjects,
        groupedBoards,
        isGroupedView: groupedView,
        headingName,
      });

      if (format === 'pdf') {
        exportManageScheduleToPdf(payload);
      } else {
        await exportManageScheduleToXlsx(payload);
      }

      addToast(`${reportTypeLabel} exported as ${format.toUpperCase()}.`, 'success');
    } catch (error) {
      console.error('[PrintExportReportsPage] Export error:', error);
      addToast(error.message || 'Failed to export report.', 'error');
    } finally {
      setExportingFormat('');
    }
  }, [
    addToast,
    entries,
    extraSubjects,
    groupedBoards,
    groupedView,
    hasExportableData,
    headingName,
    reportType,
    reportTypeLabel,
  ]);

  const handlePrint = useCallback(() => {
    if (!hasExportableData) {
      addToast('No schedule data available to print.', 'warning');
      return;
    }

    if (typeof window !== 'undefined') {
      window.print();
    }
  }, [addToast, hasExportableData]);

  return (
    <div className={styles.page}>
      <div className={styles.noPrint}>
        <PageHeader
          title="Print / Export Reports"
          subtitle="Prepare section, teacher, or room/venue schedules for printable layouts and file exports."
        />

        <ExportOptions
          reportType={reportType}
          filters={filters}
          optionSets={optionSets}
          loading={loadingOptions || loadingEntries}
          hasData={hasExportableData}
          exportingFormat={exportingFormat}
          onReportTypeChange={handleReportTypeChange}
          onFilterChange={handleFilterChange}
          onRefresh={handleRefresh}
          onClearFilters={clearFilters}
          onPrint={handlePrint}
          onExport={handleExport}
        />
      </div>

      {loadingOptions || loadingEntries ? (
        <div className={styles.loadingWrap}>
          <Skeleton height={580} />
        </div>
      ) : entries.length === 0 && extraSubjects.length === 0 ? (
        <div className={styles.emptyWrap}>
          <EmptyState
            icon="R"
            title={reportConfig.emptyTitle}
            message={reportConfig.emptyMessage}
          />
        </div>
      ) : (
        <PrintPreview
          reportTypeLabel={reportTypeLabel}
          entries={entries}
          extraSubjects={extraSubjects}
          groupedBoards={groupedBoards}
          groupedView={groupedView}
          headingLabel={reportConfig.headingLabel}
          headingName={headingName}
          showSection={reportConfig.showSection}
          showTeacher={reportConfig.showTeacher}
          showVenue={reportConfig.showVenue}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}

