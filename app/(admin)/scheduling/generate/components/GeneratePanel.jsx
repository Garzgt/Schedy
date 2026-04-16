// app/(admin)/scheduling/generate/components/GeneratePanel.jsx
'use client';

import { FiZap, FiInfo } from 'react-icons/fi';
import Button from '@/components/ui/Button';
import styles from './GeneratePanel.module.css';

export default function GeneratePanel({ config, onGenerate }) {
  const dayCapRuleCount = Array.isArray(config.sectionDayCapRules)
    ? config.sectionDayCapRules.length
    : 0;
  const showScopedConstraintHint =
    config.scope !== 'whole_term' &&
    config.regenerationMode !== 'full_regeneration';
  const showGenerateUnscheduledHint =
    config.regenerationMode === 'generate_unscheduled';
  const showDayCapHint = dayCapRuleCount > 0;

  const getScopeLabel = () => {
    switch (config.scope) {
      case 'single_section':
        return 'Single Section';
      case 'multiple_sections':
        return 'Multiple Sections';
      case 'year_level':
        return 'Year Level';
      case 'program':
        return 'Program';
      case 'whole_term':
        return 'Whole Term';
      default:
        return config.scope;
    }
  };

  const getModeLabel = () => {
    switch (config.regenerationMode) {
      case 'generate_unscheduled':
        return 'Generate Unscheduled Only';
      case 'replace_section':
        return 'Replace Section Schedules';
      case 'full_regeneration':
        return 'Full Regeneration';
      default:
        return config.regenerationMode;
    }
  };

  const getModeColor = () => {
    switch (config.regenerationMode) {
      case 'generate_unscheduled':
        return '#22c55e';
      case 'replace_section':
        return '#f59e0b';
      case 'full_regeneration':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  const getStrategyLabel = () => {
    switch (config.strategy) {
      case 'auto_best':
        return 'Auto Best';
      case 'day_cap_tightest_first':
        return 'Day Cap Tightest First';
      case 'session_density_first':
        return 'Session Density First (1.5h + Gap Smoothing)';
      case 'bottleneck_rescue':
        return 'Bottleneck Rescue (Long Block + Split)';
      case 'venue_pressure_constraints':
        return 'Venue Pressure First';
      case 'year_desc_constraints':
        return 'Year 4 -> 1 (Constrained)';
      case 'constraints_only':
        return 'Most Constrained First';
      case 'constraints_reverse_subjects':
        return 'Most Constrained First (Reverse Subjects)';
      case 'year_asc_constraints':
        return 'Year 1 -> 4 (Constrained)';
      case 'year_asc_reverse_subjects':
        return 'Year 1 -> 4 (Reverse Subjects)';
      case 'year_desc_reverse_subjects':
        return 'Year 4 -> 1 (Reverse Subjects)';
      default:
        return config.strategy || 'Auto Best';
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.iconWrapper}>
          <FiZap className={styles.icon} />
        </div>
        <div>
          <h2 className={styles.title}>Ready to Generate</h2>
          <p className={styles.subtitle}>
            Review your configuration and click Generate to start
          </p>
        </div>
      </div>

      <div className={styles.configBox}>
        <h3 className={styles.configTitle}>Configuration Summary</h3>

        <div className={styles.configGrid}>
          <div className={styles.configItem}>
            <span className={styles.configLabel}>Scope</span>
            <span className={styles.configValue}>{getScopeLabel()}</span>
          </div>

          <div className={styles.configItem}>
            <span className={styles.configLabel}>Mode</span>
            <span
              className={styles.configBadge}
              style={{ '--badge-color': getModeColor() }}
            >
              {getModeLabel()}
            </span>
          </div>

          <div className={styles.configItem}>
            <span className={styles.configLabel}>Strategy</span>
            <span className={styles.configValue}>{getStrategyLabel()}</span>
          </div>

          <div className={styles.configItem}>
            <span className={styles.configLabel}>Program-Year Exact Day Rules</span>
            <span className={styles.configValue}>
              {dayCapRuleCount > 0
                ? `${dayCapRuleCount} rule(s)`
                : 'None'}
            </span>
          </div>
        </div>

        {config.regenerationMode === 'full_regeneration' && (
          <div className={styles.warningBox}>
            <FiInfo className={styles.warningIcon} />
            <p className={styles.warningText}>
              <strong>Warning:</strong> Full regeneration will delete all
              existing schedules for this term. This action cannot be undone.
            </p>
          </div>
        )}

        {showScopedConstraintHint && (
          <div className={styles.infoBox}>
            <FiInfo className={styles.infoIcon} />
            <p className={styles.infoText}>
              Scoped generation keeps schedules outside your selected scope fixed.
              If conflicts or unassigned subjects remain, try <strong>Whole Term + Full Regeneration</strong>
              so the engine can rebalance all departments together.
              {showGenerateUnscheduledHint && (
                <>
                  {' '}For scoped runs in <strong>Generate Unscheduled</strong>, the system will
                  automatically retry with <strong>Replace Section Schedules</strong> when issues remain.
                </>
              )}
            </p>
          </div>
        )}

        {showDayCapHint && (
          <div className={styles.dayCapInfoBox}>
            <FiInfo className={styles.dayCapInfoIcon} />
            <p className={styles.dayCapInfoText}>
              Section day-cap rules are active. The engine will keep each configured
              Program + Year cohort within its weekly class-day limit.
            </p>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <Button
          variant="primary"
          size="lg"
          onClick={onGenerate}
          icon={<FiZap />}
          className={styles.generateButton}
        >
          Generate Schedule Now
        </Button>
      </div>
    </div>
  );
}