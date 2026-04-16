// app/(admin)/scheduling/manage/page.jsx
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import ScheduleFilterBar from './components/ScheduleFilterBar';
import ScheduleTable from './components/ScheduleTable';
import ManualSubjectPool from './components/ManualSubjectPool';
import ScheduleBulkDeleteModal from './components/ScheduleBulkDeleteModal';
import Skeleton from '@/components/ui/Skeleton';
import Button from '@/components/ui/Button';
import { ToastContainer } from '@/components/ui/Toast';
import { FiFileText, FiPlusSquare, FiZap } from 'react-icons/fi';
import { supabase } from '@/lib/supabaseClient';
import {
  exportManageScheduleToPdf,
  exportManageScheduleToXlsx,
} from '@/utils/manageScheduleExport';
import { generateSchedule } from '../generate/services/generateService';
import {
  getScheduleEntries,
  deleteScheduleEntry,
  updateScheduleEntry,
  getManualSubjectBlocks,
  createManualScheduleEntry,
} from './services/manageService';
import styles from './page.module.css';

export default function ManageSchedulesPage() {
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState([]);
  const [extraSubjects, setExtraSubjects] = useState([]);
  const [filters, setFilters] = useState({
    termId: '',
    programId: '',
    yearLevel: '',
    sectionId: '',
    teacherId: '',
    venueId: '',
    day: '',
  });

  const [manualMode, setManualMode] = useState(false);
  const [manualBlocks, setManualBlocks] = useState([]);
  const [manualSectionName, setManualSectionName] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [manualError, setManualError] = useState('');
  const [dragTemplate, setDragTemplate] = useState(null);
  const [pickedTemplate, setPickedTemplate] = useState(null);
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [exportingFormat, setExportingFormat] = useState('');
  const [quickGenerating, setQuickGenerating] = useState(false);

  const activeTemplate = dragTemplate || pickedTemplate;
  const clickPlacementMode = Boolean(pickedTemplate && !dragTemplate);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchEntries = useCallback(async () => {
    if (!filters.termId) {
      setEntries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await getScheduleEntries(filters);
      if (error) throw new Error(error);
      setEntries(data || []);
    } catch (err) {
      console.error('[ManageSchedules] Error:', err);
      addToast('Failed to load schedule entries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  const loadManualBlocks = useCallback(async () => {
    if (!manualMode) {
      setManualBlocks([]);
      setManualError('');
      return;
    }

    if (!filters.termId || !filters.programId || !filters.yearLevel || !filters.sectionId) {
      setManualBlocks([]);
      setManualSectionName('');
      setManualError('Select Program, Year Level, and Section to load manual subject blocks.');
      return;
    }

    try {
      setManualLoading(true);
      setManualError('');

      const { data, error } = await getManualSubjectBlocks({
        termId: filters.termId,
        sectionId: filters.sectionId,
      });

      if (error) throw new Error(error);

      setManualBlocks(data?.blocks || []);
      setManualSectionName(data?.section?.section_name || '');
    } catch (err) {
      console.error('[ManageSchedules] Manual blocks load error:', err);
      setManualBlocks([]);
      setManualSectionName('');
      setManualError(err.message || 'Failed to load manual subject blocks.');
    } finally {
      setManualLoading(false);
    }
  }, [
    filters.programId,
    filters.sectionId,
    filters.termId,
    filters.yearLevel,
    manualMode,
  ]);

  const fetchNstpSubjects = useCallback(async () => {
    if (!filters.termId || !filters.sectionId) {
      setExtraSubjects([]);
      return;
    }

    try {
      const [sectionRes, termRes] = await Promise.all([
        fetch(`/api/sections/${filters.sectionId}`),
        fetch(`/api/academic-terms/${filters.termId}`),
      ]);

      const [sectionJson, termJson] = await Promise.all([
        sectionRes.json(),
        termRes.json(),
      ]);

      if (!sectionRes.ok) throw new Error(sectionJson.error || 'Failed to fetch section.');
      if (!termRes.ok) throw new Error(termJson.error || 'Failed to fetch term.');

      const section = sectionJson.data;
      const term = termJson.data;

      if (!section || String(section.year_level) !== '1') {
        setExtraSubjects([]);
        return;
      }

      const subjectUrl = new URL('/api/subjects', window.location.origin);
      subjectUrl.searchParams.set('curriculum_version_id', section.curriculum_version_id);
      subjectUrl.searchParams.set('year_level', '1');
      subjectUrl.searchParams.set('semester', term.semester);

      const subjectsRes = await fetch(subjectUrl.toString());
      const subjectsJson = await subjectsRes.json();

      if (!subjectsRes.ok) {
        throw new Error(subjectsJson.error || 'Failed to fetch subjects.');
      }

      const nstpSubjects = (subjectsJson.data || []).filter(
        (subject) => subject.subject_type === 'nstp'
      );

      setExtraSubjects(nstpSubjects);
    } catch (err) {
      console.error('[ManageSchedules] NSTP fetch error:', err);
      setExtraSubjects([]);
      addToast('Failed to load NSTP subject list.', 'error');
    }
  }, [filters.sectionId, filters.termId, addToast]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    fetchNstpSubjects();
  }, [fetchNstpSubjects]);

  useEffect(() => {
    loadManualBlocks();
  }, [loadManualBlocks]);

  useEffect(() => {
    if (!filters.sectionId && manualMode) {
      setManualMode(false);
      setDragTemplate(null);
      setPickedTemplate(null);
    }
  }, [filters.sectionId, manualMode]);

  useEffect(() => {
    if (!pickedTemplate) return;

    const stillAvailable = manualBlocks.some((block) => block.id === pickedTemplate.id);
    if (!stillAvailable) {
      setPickedTemplate(null);
    }
  }, [manualBlocks, pickedTemplate]);

  useEffect(() => {
    if (!manualMode || !dragTemplate) return undefined;

    const edgePx = 120;
    const maxStep = 28;
    let pointerY = null;
    let frameId = 0;

    const stopAutoScroll = () => {
      pointerY = null;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const tick = () => {
      frameId = 0;
      if (pointerY === null) return;

      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      let delta = 0;

      if (pointerY < edgePx) {
        const intensity = (edgePx - pointerY) / edgePx;
        delta = -Math.ceil(intensity * maxStep);
      } else if (pointerY > viewportHeight - edgePx) {
        const intensity = (pointerY - (viewportHeight - edgePx)) / edgePx;
        delta = Math.ceil(intensity * maxStep);
      }

      if (delta !== 0) {
        const before = window.scrollY;
        window.scrollBy({ top: delta, behavior: 'auto' });
        const after = window.scrollY;

        if (after !== before) {
          frameId = window.requestAnimationFrame(tick);
        }
      }
    };

    const handleDragOver = (event) => {
      pointerY = event.clientY;
      if (!frameId) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragend', stopAutoScroll);
    window.addEventListener('drop', stopAutoScroll);

    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragend', stopAutoScroll);
      window.removeEventListener('drop', stopAutoScroll);
      stopAutoScroll();
    };
  }, [dragTemplate, manualMode]);

  useEffect(() => {
    if (!manualMode || !pickedTemplate || dragTemplate) return undefined;

    const handleMouseMove = (event) => {
      setCursorPosition({ x: event.clientX, y: event.clientY });
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPickedTemplate(null);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dragTemplate, manualMode, pickedTemplate]);

  const refreshEntriesAndManual = useCallback(async () => {
    await fetchEntries();
    if (manualMode) {
      await loadManualBlocks();
    }
  }, [fetchEntries, loadManualBlocks, manualMode]);

  const handlePickTemplate = useCallback((template, event) => {
    setDragTemplate(null);
    setPickedTemplate(template);

    if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number') {
      setCursorPosition({ x: event.clientX, y: event.clientY });
    }
  }, []);

  const clearPickedTemplate = useCallback(() => {
    setPickedTemplate(null);
  }, []);

  // Realtime subscription
  useEffect(() => {
    if (!filters.termId) return;

    const channel = supabase
      .channel('manage_schedule_entries')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'schedule_entries',
          filter: `term_id=eq.${filters.termId}`,
        },
        () => {
          console.log('[Realtime] schedule_entries changed');
          refreshEntriesAndManual();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filters.termId, refreshEntriesAndManual]);

  const handleDelete = async (entry) => {
    setDeleteConfirm(entry);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;

    try {
      const { error } = await deleteScheduleEntry(deleteConfirm.id);
      if (error) throw new Error(error);
      addToast('Schedule entry deleted successfully.', 'success');
      setDeleteConfirm(null);
      await refreshEntriesAndManual();
    } catch (err) {
      console.error('[ManageSchedules] Delete error:', err);
      addToast('Failed to delete entry.', 'error');
    }
  };

  const canUseManualMode = Boolean(
    filters.termId &&
    filters.programId &&
    filters.yearLevel &&
    filters.sectionId
  );

  const toTimeLabel = (timeValue) => String(timeValue || '').slice(0, 5);

  const buildMoveConflictMessage = (entry, errorData, fallbackMessage) => {
    if (!errorData) {
      return fallbackMessage || 'Move blocked due to a scheduling conflict.';
    }

    const lines = [];
    const subjectCode = entry?.subject?.subject_code || 'This subject';
    const baseMessage =
      errorData.user_message ||
      fallbackMessage ||
      'Move blocked due to a scheduling conflict.';

    lines.push(`${subjectCode}: ${baseMessage}`);

    if (Array.isArray(errorData.conflict_details) && errorData.conflict_details.length > 0) {
      lines.push('');
      lines.push('Why it was blocked:');
      errorData.conflict_details.slice(0, 3).forEach((item) => {
        lines.push(`- ${item.title}: ${item.description}`);
      });
    }

    if (Array.isArray(errorData.suggestions) && errorData.suggestions.length > 0) {
      lines.push('');
      lines.push('Try this:');
      errorData.suggestions.slice(0, 3).forEach((suggestion) => {
        lines.push(`- ${suggestion}`);
      });
    }

    return lines.join('\n');
  };

  const handleMoveEntry = async ({ entry, day, start_time, end_time }) => {
    try {
      const { error, errorData } = await updateScheduleEntry(entry.id, {
        day,
        start_time,
        end_time,
      });

      if (error) {
        const detailedMessage = buildMoveConflictMessage(entry, errorData, error);
        const toastMessage = errorData?.user_message || error;
        addToast(toastMessage, 'error');
        return { ok: false, message: detailedMessage };
      }

      addToast(
        `Moved ${entry.subject?.subject_code || 'subject'} to ${day} ` +
          `${toTimeLabel(start_time)}-${toTimeLabel(end_time)}.`,
        'success'
      );

      await fetchEntries();
      return { ok: true };
    } catch (err) {
      console.error('[ManageSchedules] Move error:', err);
      const message = err.message || 'Move blocked due to a scheduling conflict.';
      addToast(message, 'error');
      return { ok: false, message };
    }
  };

  const handleCreateFromTemplate = async ({ template, day, start_time, end_time }) => {
    try {
      const { error, errorData } = await createManualScheduleEntry({
        term_id: filters.termId,
        section_id: template.section_id,
        subject_id: template.subject_id,
        session_part: template.session_part,
        day,
        start_time,
        end_time,
      });

      if (error) {
        const detailedMessage = buildMoveConflictMessage(
          { subject: { subject_code: template.subject_code } },
          errorData,
          error
        );
        addToast(errorData?.user_message || error, 'error');
        return { ok: false, message: detailedMessage };
      }

      addToast(
        `Added ${template.subject_code} (${template.session_part}) on ${day} ${toTimeLabel(start_time)}-${toTimeLabel(end_time)}.`,
        'success'
      );

      setDragTemplate(null);
      setPickedTemplate(null);
      await refreshEntriesAndManual();
      return { ok: true };
    } catch (err) {
      console.error('[ManageSchedules] Manual create error:', err);
      const message = err.message || 'Failed to create manual schedule entry.';
      addToast(message, 'error');
      return { ok: false, message };
    }
  };

  const toggleManualMode = () => {
    if (!manualMode && !canUseManualMode) {
      addToast(
        'Select Program, Year Level, and Section first before enabling manual drag-add mode.',
        'warning'
      );
      return;
    }

    setManualMode((prev) => !prev);
    setDragTemplate(null);
    setPickedTemplate(null);
  };

  const formatSessionPart = (part) => {
    const labels = {
      lecture: 'Lecture',
      lab: 'Lab',
      combined: 'Combined',
      ojt: 'OJT',
      practicum: 'Practicum',
      internship: 'Internship',
      field_study: 'Field Study',
    };
    return labels[part] || part;
  };

  const formatTemplateDuration = (hours) => {
    const value = Number(hours || 0);
    if (!Number.isFinite(value) || value <= 0) return '';
    if (Number.isInteger(value)) return `${value}h`;
    return `${value.toFixed(1)}h`;
  };


  const selectedSectionName = useMemo(() => {
    if (!filters.sectionId) return null;
    const firstEntry = entries.find((entry) => entry.section?.section_name);
    return firstEntry?.section?.section_name || null;
  }, [entries, filters.sectionId]);

  const selectedTeacherName = useMemo(() => {
    if (!filters.teacherId) return null;
    const firstEntry = entries.find((entry) => entry.teacher?.name);
    return firstEntry?.teacher?.name || 'Selected Teacher';
  }, [entries, filters.teacherId]);

  const selectedVenueName = useMemo(() => {
    if (!filters.venueId) return null;
    const firstEntry = entries.find((entry) => entry.venue?.name);
    return firstEntry?.venue?.name || 'Selected Venue';
  }, [entries, filters.venueId]);

  const groupedSectionBoards = useMemo(() => {
    const groups = new Map();

    entries.forEach((entry) => {
      const sectionId = entry.section?.id || entry.section_id || entry.id;
      const sectionName = entry.section?.section_name || 'Unknown Section';
      const key = String(sectionId);

      if (!groups.has(key)) {
        groups.set(key, {
          sectionId,
          sectionName,
          programCode: entry.program_code || entry.section?.programs?.code || '-',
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
    });
  }, [entries]);

  const isGroupedSectionView = !filters.sectionId && !filters.teacherId && !filters.venueId;

  const singleTableHeading = useMemo(() => {
    if (filters.teacherId && filters.venueId) {
      return {
        label: 'Teacher / Venue',
        name: `${selectedTeacherName || 'Selected Teacher'} • ${selectedVenueName || 'Selected Venue'}`,
      };
    }

    if (filters.teacherId) {
      return {
        label: 'Teacher',
        name: selectedTeacherName,
      };
    }

    if (filters.venueId) {
      return {
        label: 'Room / Venue',
        name: selectedVenueName,
      };
    }

    return {
      label: 'Section',
      name: selectedSectionName || manualSectionName,
    };
  }, [
    filters.teacherId,
    filters.venueId,
    manualSectionName,
    selectedSectionName,
    selectedTeacherName,
    selectedVenueName,
  ]);

  const selectedProgramCode = useMemo(() => {
    if (!filters.programId) return '';

    const entryMatch = entries.find((entry) => entry.program_id === filters.programId);
    if (entryMatch?.program_code) return entryMatch.program_code;

    return 'selected program';
  }, [entries, filters.programId]);

  const quickGenerateLabel = useMemo(() => {
    if (filters.sectionId) {
      return 'Generate This Section';
    }

    if (filters.programId && filters.yearLevel) {
      return `Generate ${selectedProgramCode} Year ${filters.yearLevel}`;
    }

    if (filters.programId) {
      return `Generate ${selectedProgramCode}`;
    }

    return 'Generate Whole Term';
  }, [filters.programId, filters.sectionId, filters.yearLevel, selectedProgramCode]);

  const buildQuickGenerateConfig = useCallback(() => {
    const base = {
      termId: filters.termId,
      regenerationMode: 'generate_unscheduled',
      strategy: 'auto_best',
      executionProfile: 'fast_auto_retry',
      variationIteration: 0,
    };

    if (filters.sectionId) {
      return {
        ...base,
        scope: 'single_section',
        scopeTarget: {
          section_id: filters.sectionId,
        },
      };
    }

    if (filters.programId && filters.yearLevel) {
      return {
        ...base,
        scope: 'year_level',
        scopeTarget: {
          program_id: filters.programId,
          year_level: filters.yearLevel,
        },
      };
    }

    if (filters.programId) {
      return {
        ...base,
        scope: 'program',
        scopeTarget: {
          program_id: filters.programId,
        },
      };
    }

    return {
      ...base,
      scope: 'whole_term',
      scopeTarget: {},
    };
  }, [filters.programId, filters.sectionId, filters.termId, filters.yearLevel]);

  const handleQuickGenerate = useCallback(async () => {
    if (!filters.termId) {
      addToast('Select a term first before generating.', 'warning');
      return;
    }

    try {
      setQuickGenerating(true);
      const config = buildQuickGenerateConfig();
      const { data, error, aborted } = await generateSchedule(config);

      if (aborted) {
        addToast('Generation cancelled.', 'warning');
        return;
      }

      if (error) {
        addToast(error, 'error');
        return;
      }

      const generated = Number(data?.total_entries_generated || 0);
      addToast(
        `${quickGenerateLabel} completed. ${generated} schedule block${generated === 1 ? '' : 's'} generated.`,
        'success'
      );

      await refreshEntriesAndManual();
    } catch (error) {
      console.error('[ManageSchedules] Quick generate error:', error);
      addToast(error.message || 'Failed to generate schedules.', 'error');
    } finally {
      setQuickGenerating(false);
    }
  }, [addToast, buildQuickGenerateConfig, filters.termId, quickGenerateLabel, refreshEntriesAndManual]);

  const exportContextName = useMemo(() => {
    if (isGroupedSectionView) {
      return 'all_sections';
    }

    return singleTableHeading.name || selectedSectionName || manualSectionName || '';
  }, [
    isGroupedSectionView,
    manualSectionName,
    selectedSectionName,
    singleTableHeading.name,
  ]);

  const hasExportableData = entries.length > 0 || extraSubjects.length > 0;

  const handleExport = async (format) => {
    if (!hasExportableData) {
      addToast('No schedule data available to export.', 'warning');
      return;
    }

    try {
      setExportingFormat(format);

      const payload = {
        entries,
        extraSubjects,
        sectionName: exportContextName,
        headingLabel: singleTableHeading.label,
        headingName: singleTableHeading.name,
        showSection: Boolean(filters.teacherId || filters.venueId),
        showTeacher: !filters.teacherId,
        showVenue: !filters.venueId,
        groupedView: isGroupedSectionView,
        groupedBoards: isGroupedSectionView ? groupedSectionBoards : [],
      };

      if (format === 'pdf') {
        exportManageScheduleToPdf(payload);
      } else {
        await exportManageScheduleToXlsx(payload);
      }

      addToast(`Schedule exported as ${format.toUpperCase()}.`, 'success');
    } catch (error) {
      console.error('[ManageSchedules] Export error:', error);
      addToast(error.message || 'Failed to export schedule.', 'error');
    } finally {
      setExportingFormat('');
    }
  };



  return (
    <div className={styles.page}>
      <PageHeader
        title="Manage Schedules"
        subtitle="View, edit, and delete generated schedule entries"
      />

      <ScheduleFilterBar
        filters={filters}
        onFilterChange={setFilters}
        entriesCount={entries.length}
      />

      <div className={styles.actionsRow}>
        <Button
          variant={manualMode ? 'secondary' : 'primary'}
          onClick={toggleManualMode}
          disabled={!filters.termId}
        >
          <FiPlusSquare /> {manualMode ? 'Disable Manual Mode' : 'Enable Manual Mode'}
        </Button>

        <Button
          variant="danger"
          onClick={() => setBulkDeleteOpen(true)}
          disabled={!filters.termId}
        >
          Delete Schedules
        </Button>

        <Button
          variant="primary"
          onClick={handleQuickGenerate}
          loading={quickGenerating}
          disabled={!filters.termId || quickGenerating}
        >
          <FiZap /> {quickGenerateLabel}
        </Button>

        <Button
          variant="secondary"
          onClick={() => handleExport('xlsx')}
          loading={exportingFormat === 'xlsx'}
          disabled={!filters.termId || !hasExportableData || exportingFormat === 'pdf'}
        >
          <FiFileText /> Export Excel
        </Button>

        <Button
          variant="secondary"
          onClick={() => handleExport('pdf')}
          loading={exportingFormat === 'pdf'}
          disabled={!filters.termId || !hasExportableData || exportingFormat === 'xlsx'}
        >
          <FiFileText /> Export PDF
        </Button>
      </div>

      {loading ? (
        <div className={styles.skeletonWrapper}>
          <Skeleton height={600} />
        </div>
      ) : (
        <>
          {!isGroupedSectionView && (
            <ManualSubjectPool
              isOpen={manualMode}
              loading={manualLoading}
              error={manualError}
              blocks={manualBlocks}
              sectionName={selectedSectionName || manualSectionName}
              onRefresh={loadManualBlocks}
              activeTemplateId={activeTemplate?.id || null}
              onPickTemplate={handlePickTemplate}
              onClearTemplateSelection={clearPickedTemplate}
              onStartTemplateDrag={(template) => {
                setPickedTemplate(null);
                setDragTemplate(template);
              }}
              onEndTemplateDrag={() => setDragTemplate(null)}
            />
          )}

          {isGroupedSectionView ? (
            <div className={styles.sectionBoardsWrap}>
              <div className={styles.sectionBoardsSummary}>
                Showing {groupedSectionBoards.length} section table{groupedSectionBoards.length === 1 ? '' : 's'}.
                Each section has its own schedule and course list table.
              </div>

              {groupedSectionBoards.map((group) => (
                <div key={group.sectionId} className={styles.sectionBoardCard}>
                  <div className={styles.sectionBoardMeta}>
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
                    showEntryActions={true}
                    extraSubjects={[]}
                    onDelete={handleDelete}
                    onMoveEntry={handleMoveEntry}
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
              sectionName={singleTableHeading.name}
              bannerLabel={singleTableHeading.label}
              showSection={Boolean(filters.teacherId || filters.venueId)}
              showTeacher={!filters.teacherId}
              showVenue={!filters.venueId}
              showEntryActions={true}
              extraSubjects={extraSubjects}
              onDelete={handleDelete}
              onMoveEntry={handleMoveEntry}
              manualMode={manualMode}
              manualTemplates={manualBlocks}
              externalDragTemplate={activeTemplate}
              clickPlacementMode={clickPlacementMode}
              onCreateEntryFromTemplate={manualMode ? handleCreateFromTemplate : null}
            />
          )}
        </>
      )}

      {manualMode && clickPlacementMode && pickedTemplate && (
        <div
          className={styles.cursorTemplateChip}
          style={{
            left: cursorPosition.x + 16,
            top: cursorPosition.y + 16,
            '--chip-bg': pickedTemplate.color || '#b91c1c',
            '--chip-text': pickedTemplate.text_color || '#ffffff',
          }}
        >
          <span className={styles.cursorTemplateCode}>{pickedTemplate.subject_code}</span>
          <span className={styles.cursorTemplateMeta}>
            {formatSessionPart(pickedTemplate.session_part)} {formatTemplateDuration(pickedTemplate.duration_hours)}
          </span>
          <span className={styles.cursorTemplateHint}>Click empty slot to place</span>
        </div>
      )}

      {bulkDeleteOpen && (
        <ScheduleBulkDeleteModal
          isOpen={bulkDeleteOpen}
          onClose={() => setBulkDeleteOpen(false)}
          termId={filters.termId}
          filters={filters}
          addToast={addToast}
          onSuccess={refreshEntriesAndManual}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className={styles.overlay} onClick={() => setDeleteConfirm(null)}>
          <div
            className={styles.confirmDialog}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={styles.confirmTitle}>Delete Schedule Entry?</h3>
            <p className={styles.confirmText}>
              Are you sure you want to delete this entry? This action cannot be
              undone.
            </p>
            <div className={styles.confirmActions}>
              <button
                className={styles.cancelButton}
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button className={styles.deleteButton} onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}