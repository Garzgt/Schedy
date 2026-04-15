// app/(admin)/scheduling/setup/components/SetupForm.jsx
'use client';

import { useState } from 'react';
import { FiZap, FiChevronRight } from 'react-icons/fi';
import Button from '@/components/ui/Button';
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
  const [scope, setScope] = useState('program');
  const [scopeTarget, setScopeTarget] = useState({});
  const [regenerationMode, setRegenerationMode] = useState('generate_unscheduled');
  const [strategy, setStrategy] = useState('auto_best');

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
    { value: 'venue_pressure_constraints', label: 'Venue Pressure First' },
    { value: 'year_desc_constraints', label: 'Year 4 -> 1 (Constrained)' },
    { value: 'constraints_only', label: 'Most Constrained First' },
    { value: 'constraints_reverse_subjects', label: 'Most Constrained First (Reverse Subjects)' },
    { value: 'year_asc_constraints', label: 'Year 1 -> 4 (Constrained)' },
    { value: 'year_asc_reverse_subjects', label: 'Year 1 -> 4 (Reverse Subjects)' },
    { value: 'year_desc_reverse_subjects', label: 'Year 4 -> 1 (Reverse Subjects)' },
  ];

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

    const config = {
      termId: activeTerm.id,
      scope,
      scopeTarget,
      regenerationMode,
      strategy,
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
    </div>
  );
}