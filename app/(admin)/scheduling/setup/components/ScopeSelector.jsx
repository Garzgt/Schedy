// app/(admin)/scheduling/setup/components/ScopeSelector.jsx
'use client';

import { useState, useEffect } from 'react';
import Select from '@/components/ui/Select';
import styles from './ScopeSelector.module.css';

export default function ScopeSelector({
  scope,
  scopeTarget,
  programs,
  sections,
  onScopeChange,
  onTargetChange,
}) {
  const [filteredSections, setFilteredSections] = useState([]);

  const scopeOptions = [
    { value: 'single_section', label: 'Single Section' },
    { value: 'multiple_sections', label: 'Multiple Sections' },
    { value: 'year_level', label: 'Year Level' },
    { value: 'program', label: 'Program' },
    { value: 'whole_term', label: 'Whole Term' },
  ];

  const programOptions = programs.map((p) => ({
    value: p.id,
    label: `${p.code} - ${p.name}`,
  }));

  const yearLevelOptions = [
    { value: '1', label: 'Year 1' },
    { value: '2', label: 'Year 2' },
    { value: '3', label: 'Year 3' },
    { value: '4', label: 'Year 4' },
  ];

  // Filter sections based on selected program for year_level scope
  useEffect(() => {
    if (scope === 'year_level' && scopeTarget.program_id) {
      const filtered = sections.filter(
        (s) => s.program_id === scopeTarget.program_id
      );
      setFilteredSections(filtered);
    } else {
      setFilteredSections(sections);
    }
  }, [scope, scopeTarget.program_id, sections]);

  const sectionOptions = filteredSections.map((s) => ({
    value: s.id,
    label: `${s.section_name} (${s.programs?.code} Year ${s.year_level})`,
  }));

  const handleScopeChange = (e) => {
    const newScope = e.target.value;
    onScopeChange(newScope);
    onTargetChange({}); // Reset target when scope changes
  };

  const handleProgramChange = (e) => {
    onTargetChange({ ...scopeTarget, program_id: e.target.value });
  };

  const handleYearLevelChange = (e) => {
    onTargetChange({ ...scopeTarget, year_level: e.target.value });
  };

  const handleSectionChange = (e) => {
    onTargetChange({ section_id: e.target.value });
  };

  const handleMultipleSectionsChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions).map(
      (opt) => opt.value
    );
    onTargetChange({ section_ids: selectedOptions });
  };

  return (
    <div className={styles.container}>
      {/* Scope Type Selector */}
      <div className={styles.field}>
        <label className={styles.label}>Scope Type</label>
        <Select
          value={scope}
          onChange={handleScopeChange}
          options={scopeOptions}
        />
        <p className={styles.hint}>
          {scope === 'single_section' && 'Generate schedule for one section only.'}
          {scope === 'multiple_sections' && 'Generate for selected sections.'}
          {scope === 'year_level' && 'Generate for all sections in a year level.'}
          {scope === 'program' && 'Generate for all sections in a program.'}
          {scope === 'whole_term' && 'Generate for all sections in the term.'}
        </p>
      </div>

      {/* Conditional Target Selectors */}
      {scope === 'single_section' && (
        <div className={styles.field}>
          <label className={styles.label}>
            Select Section <span className={styles.required}>*</span>
          </label>
          <Select
            value={scopeTarget.section_id || ''}
            onChange={handleSectionChange}
            options={[
              { value: '', label: '— Select Section —' },
              ...sectionOptions,
            ]}
          />
        </div>
      )}

      {scope === 'multiple_sections' && (
        <div className={styles.field}>
          <label className={styles.label}>
            Select Sections <span className={styles.required}>*</span>
          </label>
          <select
            multiple
            value={scopeTarget.section_ids || []}
            onChange={handleMultipleSectionsChange}
            className={styles.multiSelect}
          >
            {sectionOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className={styles.hint}>Hold Ctrl/Cmd to select multiple sections</p>
        </div>
      )}

      {scope === 'year_level' && (
        <>
          <div className={styles.field}>
            <label className={styles.label}>
              Select Program <span className={styles.required}>*</span>
            </label>
            <Select
              value={scopeTarget.program_id || ''}
              onChange={handleProgramChange}
              options={[
                { value: '', label: '— Select Program —' },
                ...programOptions,
              ]}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>
              Select Year Level <span className={styles.required}>*</span>
            </label>
            <Select
              value={scopeTarget.year_level || ''}
              onChange={handleYearLevelChange}
              options={[
                { value: '', label: '— Select Year Level —' },
                ...yearLevelOptions,
              ]}
              disabled={!scopeTarget.program_id}
            />
          </div>
        </>
      )}

      {scope === 'program' && (
        <div className={styles.field}>
          <label className={styles.label}>
            Select Program <span className={styles.required}>*</span>
          </label>
          <Select
            value={scopeTarget.program_id || ''}
            onChange={handleProgramChange}
            options={[
              { value: '', label: '— Select Program —' },
              ...programOptions,
            ]}
          />
        </div>
      )}

      {scope === 'whole_term' && (
        <div className={styles.infoBox}>
          <p className={styles.infoText}>
            ✓ All active sections in the current term will be scheduled.
          </p>
        </div>
      )}
    </div>
  );
}