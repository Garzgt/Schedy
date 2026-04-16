// app/(admin)/scheduling/setup/components/SetupForm.jsx
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FiBookmark,
  FiCalendar,
  FiChevronRight,
  FiRefreshCw,
  FiPlus,
  FiTrash2,
  FiZap,
} from 'react-icons/fi';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal, { ModalFooter } from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import ScopeSelector from './ScopeSelector';
import RegenerationModeSelector from './RegenerationModeSelector';
import styles from './SetupForm.module.css';

export default function SetupForm({
  activeTerm,
  programs,
  sections,
  onProceed,
  addToast,
}) {
  const dayCapStorageHydratedRef = useRef(false);
  const [scope, setScope] = useState('program');
  const [scopeTarget, setScopeTarget] = useState({});
  const [regenerationMode, setRegenerationMode] = useState('generate_unscheduled');
  const [strategy, setStrategy] = useState('auto_best');
  const [sectionDayCapRules, setSectionDayCapRules] = useState([]);
  const [isDayCapModalOpen, setIsDayCapModalOpen] = useState(false);
  const [dayCapDraft, setDayCapDraft] = useState({
    program_id: '',
    year_level: '',
    max_days_per_week: '4',
  });

  const buildRuleKey = (rule) => `${rule.program_id}|${String(rule.year_level)}`;
  const termId = String(activeTerm?.id || '').trim();
  const dayCapStorageKey = termId
    ? `scheduleSetup:exactDayRules:${termId}`
    : null;

  const programsById = useMemo(
    () => new Map((programs || []).map((program) => [program.id, program])),
    [programs]
  );

  const yearLevelsByProgramId = useMemo(() => {
    const map = new Map();

    (sections || []).forEach((section) => {
      const programId = String(section.program_id || '').trim();
      const yearLevel = String(section.year_level || '').trim();

      if (!programId || !yearLevel) return;
      if (!map.has(programId)) {
        map.set(programId, new Set());
      }

      map.get(programId).add(yearLevel);
    });

    return map;
  }, [sections]);

  const availableYearOptions = useMemo(() => {
    const selectedProgramId = String(dayCapDraft.program_id || '').trim();
    const fallbackYears = ['1', '2', '3', '4'];

    if (!selectedProgramId) {
      return fallbackYears.map((year) => ({ value: year, label: `Year ${year}` }));
    }

    const yearSet = yearLevelsByProgramId.get(selectedProgramId);
    const years = yearSet
      ? [...yearSet].sort((a, b) => Number(a) - Number(b))
      : fallbackYears;

    return years.map((year) => ({ value: String(year), label: `Year ${year}` }));
  }, [dayCapDraft.program_id, yearLevelsByProgramId]);

  const sortedSectionDayCapRules = useMemo(() => {
    return [...sectionDayCapRules].sort((left, right) => {
      const leftProgram = programsById.get(left.program_id);
      const rightProgram = programsById.get(right.program_id);

      const leftCode = String(leftProgram?.code || left.program_code || left.program_id || '');
      const rightCode = String(rightProgram?.code || right.program_code || right.program_id || '');

      const codeCompare = leftCode.localeCompare(rightCode);
      if (codeCompare !== 0) return codeCompare;

      return Number(left.year_level || 0) - Number(right.year_level || 0);
    });
  }, [sectionDayCapRules, programsById]);

  const getProgramCode = useCallback((programId, fallbackCode = '') => {
    const program = programsById.get(programId);
    return String(program?.code || fallbackCode || programId || 'PROGRAM').trim();
  }, [programsById]);

  const extractStoredDayCapRules = useCallback((storedValue) => {
    if (Array.isArray(storedValue)) return storedValue;
    if (storedValue && Array.isArray(storedValue.rules)) return storedValue.rules;
    return [];
  }, []);

  const normalizeStoredDayCapRules = useCallback((rawRules = []) => {
    if (!Array.isArray(rawRules) || rawRules.length === 0) return [];

    const deduped = new Map();

    rawRules.forEach((rule) => {
      const programId = String(rule?.program_id || '').trim();
      const yearLevel = String(rule?.year_level || '').trim();
      const maxDays = Number(rule?.max_days_per_week);

      if (!programId || !yearLevel) return;
      if (!Number.isFinite(maxDays) || !Number.isInteger(maxDays) || maxDays < 1 || maxDays > 6) {
        return;
      }

      const normalizedRule = {
        program_id: programId,
        program_code: getProgramCode(programId, String(rule?.program_code || '').trim()),
        year_level: yearLevel,
        max_days_per_week: maxDays,
      };

      deduped.set(buildRuleKey(normalizedRule), normalizedRule);
    });

    return [...deduped.values()];
  }, [getProgramCode]);

  useEffect(() => {
    dayCapStorageHydratedRef.current = false;

    if (typeof window === 'undefined') return;

    let rafId = null;

    if (!dayCapStorageKey) {
      rafId = requestAnimationFrame(() => {
        dayCapStorageHydratedRef.current = true;
        setSectionDayCapRules([]);
      });

      return () => cancelAnimationFrame(rafId);
    }

    try {
      const rawValue = localStorage.getItem(dayCapStorageKey);
      const parsed = rawValue ? JSON.parse(rawValue) : [];
      const normalized = normalizeStoredDayCapRules(
        extractStoredDayCapRules(parsed)
      );

      rafId = requestAnimationFrame(() => {
        dayCapStorageHydratedRef.current = true;
        setSectionDayCapRules(normalized);
      });
    } catch (error) {
      console.error('[SetupForm] Failed to load saved exact day rules:', error);

      rafId = requestAnimationFrame(() => {
        dayCapStorageHydratedRef.current = true;
        setSectionDayCapRules([]);
      });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [dayCapStorageKey, extractStoredDayCapRules, normalizeStoredDayCapRules]);

  useEffect(() => {
    if (typeof window === 'undefined' || !dayCapStorageKey) return;
    if (!dayCapStorageHydratedRef.current) return;

    const rulesPayload = sortedSectionDayCapRules.map((rule) => ({
      program_id: rule.program_id,
      program_code: getProgramCode(rule.program_id, rule.program_code),
      year_level: String(rule.year_level),
      max_days_per_week: Number(rule.max_days_per_week),
    }));

    try {
      if (rulesPayload.length === 0) {
        localStorage.removeItem(dayCapStorageKey);
        return;
      }

      const envelope = {
        version: 2,
        term_id: termId,
        saved_at: new Date().toISOString(),
        rules: rulesPayload,
      };

      localStorage.setItem(dayCapStorageKey, JSON.stringify(envelope));
    } catch (error) {
      console.error('[SetupForm] Failed to save exact day rules:', error);
    }
  }, [dayCapStorageKey, sortedSectionDayCapRules, getProgramCode, termId]);

  const getProgramDisplayLabel = (programId, fallbackCode = '') => {
    const program = programsById.get(programId);
    const code = getProgramCode(programId, fallbackCode);
    const name = String(program?.name || '').trim();

    return name ? `${code} - ${name}` : code;
  };

  const handleScopeChange = (newScope) => {
    setScope(newScope);
    setScopeTarget({});

    if (newScope !== 'whole_term' && regenerationMode === 'full_regeneration') {
      setRegenerationMode('replace_section');
      addToast(
        'Full Regeneration only applies to Whole Term. Mode changed to Replace Section.',
        'warning'
      );
    }
  };

  const handleRegenerationModeChange = (newMode) => {
    if (newMode === 'full_regeneration' && scope !== 'whole_term') {
      setScope('whole_term');
      setScopeTarget({});
      addToast(
        'Full Regeneration rebuilds the entire term. Scope switched to Whole Term.',
        'warning'
      );
    }

    setRegenerationMode(newMode);
  };

  const strategyOptions = [
    { value: 'auto_best', label: 'Auto Best (Recommended)' },
    { value: 'day_cap_tightest_first', label: 'Day Cap Tightest First' },
    { value: 'session_density_first', label: 'Session Density First (1.5h + Gap Smoothing)' },
    { value: 'bottleneck_rescue', label: 'Bottleneck Rescue (Long Block + Split)' },
    { value: 'venue_pressure_constraints', label: 'Venue Pressure First' },
    { value: 'year_desc_constraints', label: 'Year 4 -> 1 (Constrained)' },
    { value: 'constraints_only', label: 'Most Constrained First' },
    { value: 'constraints_reverse_subjects', label: 'Most Constrained First (Reverse Subjects)' },
    { value: 'year_asc_constraints', label: 'Year 1 -> 4 (Constrained)' },
    { value: 'year_asc_reverse_subjects', label: 'Year 1 -> 4 (Reverse Subjects)' },
    { value: 'year_desc_reverse_subjects', label: 'Year 4 -> 1 (Reverse Subjects)' },
  ];

  const programOptions = (programs || []).map((program) => ({
    value: program.id,
    label: `${program.code} - ${program.name}`,
  }));

  const handleAddDayCapRule = () => {
    const programId = String(dayCapDraft.program_id || '').trim();
    const yearLevel = String(dayCapDraft.year_level || '').trim();
    const maxDays = Number(dayCapDraft.max_days_per_week);

    if (!programId) {
      addToast('Please select a program for the day-cap rule.', 'error');
      return;
    }

    if (!yearLevel) {
      addToast('Please select a year level for the day-cap rule.', 'error');
      return;
    }

    if (!Number.isFinite(maxDays) || !Number.isInteger(maxDays) || maxDays < 1 || maxDays > 6) {
      addToast('Exact days per week must be a whole number between 1 and 6.', 'error');
      return;
    }

    const normalizedRule = {
      program_id: programId,
      program_code: getProgramCode(programId),
      year_level: yearLevel,
      max_days_per_week: maxDays,
    };

    const ruleKey = buildRuleKey(normalizedRule);
    const alreadyExists = sectionDayCapRules.some(
      (rule) => buildRuleKey(rule) === ruleKey
    );

    setSectionDayCapRules((previous) => {
      const filtered = previous.filter((rule) => buildRuleKey(rule) !== ruleKey);
      return [...filtered, normalizedRule];
    });

    addToast(
      alreadyExists
        ? 'Day-cap rule updated.'
        : 'Day-cap rule added.',
      alreadyExists ? 'info' : 'success'
    );
  };

  const handleRemoveDayCapRule = (ruleToRemove) => {
    const ruleKey = buildRuleKey(ruleToRemove);

    setSectionDayCapRules((previous) =>
      previous.filter((rule) => buildRuleKey(rule) !== ruleKey)
    );

    addToast('Day-cap rule removed.', 'info');
  };

  const handleClearDayCapRules = () => {
    if (sectionDayCapRules.length === 0) return;

    setSectionDayCapRules([]);
    addToast('All day-cap rules cleared.', 'info');
  };

  const handleResetToSavedDayCapRules = () => {
    if (typeof window === 'undefined' || !dayCapStorageKey) return;

    try {
      const rawValue = localStorage.getItem(dayCapStorageKey);
      if (!rawValue) {
        addToast('No saved exact-day rules found for this term yet.', 'info');
        return;
      }

      const parsed = JSON.parse(rawValue);
      const normalized = normalizeStoredDayCapRules(
        extractStoredDayCapRules(parsed)
      );

      if (normalized.length === 0) {
        addToast('Saved exact-day rules are empty for this term.', 'info');
        return;
      }

      setSectionDayCapRules(normalized);
      addToast('Saved exact-day rules reloaded.', 'success');
    } catch (error) {
      console.error('[SetupForm] Failed to reset exact day rules:', error);
      addToast('Unable to reload saved exact-day rules.', 'error');
    }
  };

  const handleDayCapProgramChange = (programId) => {
    const nextProgramId = String(programId || '').trim();
    const nextYears = yearLevelsByProgramId.get(nextProgramId);
    const hasCurrentYear = nextYears
      ? nextYears.has(String(dayCapDraft.year_level || ''))
      : true;

    setDayCapDraft((previous) => ({
      ...previous,
      program_id: nextProgramId,
      year_level: hasCurrentYear ? previous.year_level : '',
    }));
  };

  const handleProceed = () => {
    // Validate scope target
    if (scope === 'single_section' && !scopeTarget.section_id) {
      addToast('Please select a section.', 'error');
      return;
    }

    if (scope === 'multiple_sections' && (!scopeTarget.section_ids || scopeTarget.section_ids.length === 0)) {
      addToast('Please select at least one section.', 'error');
      return;
    }

    if (scope === 'year_level' && (!scopeTarget.year_level || !scopeTarget.program_id)) {
      addToast('Please select program and year level.', 'error');
      return;
    }

    if (scope === 'program' && !scopeTarget.program_id) {
      addToast('Please select a program.', 'error');
      return;
    }

    if (strategy === 'day_cap_tightest_first' && sectionDayCapRules.length === 0) {
      addToast(
        'Day Cap Tightest First works best when at least one day-cap rule is configured.',
        'warning'
      );
    }

    const config = {
      termId: activeTerm.id,
      scope,
      scopeTarget,
      regenerationMode,
      strategy,
      sectionDayCapRules: sortedSectionDayCapRules,
    };

    onProceed(config);
  };

  return (
    <div className={styles.container}>
      {/* Active Term Banner */}
      <div className={styles.termBanner}>
        <div className={styles.termInfo}>
          <span className={styles.termLabel}>Active Term</span>
          <span className={styles.termValue}>
            {activeTerm.academic_year} • {activeTerm.semester} Semester
          </span>
        </div>
      </div>

      {/* Scope Selector */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          <span className={styles.stepNumber}>1</span>
          Select Generation Scope
        </h3>
        <ScopeSelector
          scope={scope}
          scopeTarget={scopeTarget}
          programs={programs}
          sections={sections}
          onScopeChange={handleScopeChange}
          onTargetChange={setScopeTarget}
        />
      </div>

      {/* Regeneration Mode Selector */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          <span className={styles.stepNumber}>2</span>
          Select Regeneration Mode
        </h3>
        <RegenerationModeSelector
          mode={regenerationMode}
          scope={scope}
          onChange={handleRegenerationModeChange}
        />
      </div>

      {/* Strategy Selector */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          <span className={styles.stepNumber}>3</span>
          Select Generation Strategy
        </h3>
        <Select
          value={strategy}
          onChange={(e) => setStrategy(e.target.value)}
          options={strategyOptions}
        />
        <p className={styles.helperText}>
          Auto Best adapts strategy order to your term constraints and keeps the best result.
        </p>
      </div>

      {/* Section Day Caps */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>
          <span className={styles.stepNumber}>4</span>
          Program-Year Class Days Per Week (Exact)
        </h3>

        <div className={styles.dayCapPanel}>
          <div className={styles.dayCapHeaderRow}>
            <div>
              <p className={styles.dayCapTitle}>Weekly exact class days</p>
              <p className={styles.helperText}>
                Set exact class days per week per Program + Year.
                Example: BSIT Year 1 = exactly 4 days, BSBA Year 3 = exactly 3 days.
              </p>
            </div>

            <div className={styles.dayCapHeaderActions}>
              <Button
                variant="secondary"
                onClick={handleResetToSavedDayCapRules}
                className={styles.reloadRulesButton}
              >
                <FiRefreshCw />
                Reload Saved
              </Button>

              <Button
                variant="secondary"
                onClick={() => setIsDayCapModalOpen(true)}
                className={styles.configureRulesButton}
              >
                <FiCalendar />
                Configure Rules
              </Button>
            </div>
          </div>

          <div className={styles.dayCapPersistenceHint}>
            <FiBookmark />
            <span>
              Exact-day rules are auto-saved per active term and restored when you return.
            </span>
          </div>

          {sortedSectionDayCapRules.length === 0 ? (
            <p className={styles.dayCapEmpty}>
              No exact-day rules configured yet. Sections will follow normal allowed days.
            </p>
          ) : (
            <>
              <div className={styles.dayCapRuleList}>
                {sortedSectionDayCapRules.slice(0, 6).map((rule) => (
                  <div key={buildRuleKey(rule)} className={styles.dayCapRuleChip}>
                    <span className={styles.dayCapRuleName}>
                      {getProgramCode(rule.program_id, rule.program_code)} Year {rule.year_level}
                    </span>
                    <span className={styles.dayCapRuleValue}>
                      Exactly {rule.max_days_per_week} day(s)/week
                    </span>
                  </div>
                ))}
              </div>

              {sortedSectionDayCapRules.length > 6 && (
                <p className={styles.dayCapMore}>
                  +{sortedSectionDayCapRules.length - 6} more rule(s)
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Proceed Button */}
      <div className={styles.footer}>
        <Button
          variant="primary"
          size="lg"
          onClick={handleProceed}
          icon={<FiZap />}
          className={styles.proceedButton}
        >
          Proceed to Generate
          <FiChevronRight className={styles.arrowIcon} />
        </Button>
      </div>

      <Modal
        isOpen={isDayCapModalOpen}
        onClose={() => setIsDayCapModalOpen(false)}
        title="Program-Year Exact Class Days"
        size="lg"
      >
        <div className={styles.dayCapModalBody}>
          <p className={styles.dayCapModalHint}>
            Configure exact weekly class days per program and year level.
            Rules apply to matching sections in this active term.
          </p>

          <div className={styles.dayCapFormGrid}>
            <Select
              label="Program"
              value={dayCapDraft.program_id}
              onChange={(event) => handleDayCapProgramChange(event.target.value)}
              options={programOptions}
            />

            <Select
              label="Year Level"
              value={dayCapDraft.year_level}
              onChange={(event) =>
                setDayCapDraft((previous) => ({
                  ...previous,
                  year_level: event.target.value,
                }))
              }
              options={availableYearOptions}
              disabled={!dayCapDraft.program_id}
            />

            <Input
              label="Exact Days / Week"
              type="number"
              min="1"
              max="6"
              value={dayCapDraft.max_days_per_week}
              onChange={(event) =>
                setDayCapDraft((previous) => ({
                  ...previous,
                  max_days_per_week: event.target.value,
                }))
              }
            />
          </div>

          <div className={styles.dayCapFormActions}>
            <Button
              variant="primary"
              onClick={handleAddDayCapRule}
              className={styles.addRuleButton}
            >
              <FiPlus />
              Add or Update Rule
            </Button>
          </div>

          <div className={styles.dayCapModalListSection}>
            <h4 className={styles.dayCapModalListTitle}>
              Configured Rules ({sortedSectionDayCapRules.length})
            </h4>

            {sortedSectionDayCapRules.length === 0 ? (
              <p className={styles.dayCapModalEmpty}>No rules configured.</p>
            ) : (
              <div className={styles.dayCapModalList}>
                {sortedSectionDayCapRules.map((rule) => (
                  <div key={buildRuleKey(rule)} className={styles.dayCapModalItem}>
                    <div>
                      <p className={styles.dayCapModalItemTitle}>
                        {getProgramCode(rule.program_id, rule.program_code)} Year {rule.year_level}
                      </p>
                      <p className={styles.dayCapModalItemSubtitle}>
                        {getProgramDisplayLabel(rule.program_id, rule.program_code)}
                      </p>
                    </div>

                    <div className={styles.dayCapModalItemActions}>
                      <span className={styles.dayCapModalBadge}>
                        Exactly {rule.max_days_per_week} day(s)
                      </span>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveDayCapRule(rule)}
                        className={styles.removeRuleButton}
                      >
                        <FiTrash2 />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="ghost"
            onClick={handleClearDayCapRules}
            disabled={sortedSectionDayCapRules.length === 0}
          >
            Clear All
          </Button>

          <Button
            variant="secondary"
            onClick={() => setIsDayCapModalOpen(false)}
          >
            Done
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
