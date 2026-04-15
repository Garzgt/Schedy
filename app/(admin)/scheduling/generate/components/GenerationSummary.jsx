// app/(admin)/scheduling/generate/components/GenerationSummary.jsx
'use client';

import {
  FiCheckCircle,
  FiAlertTriangle,
  FiEye,
  FiRefreshCw,
  FiShuffle,
} from 'react-icons/fi';
import Button from '@/components/ui/Button';
import styles from './GenerationSummary.module.css';

export default function GenerationSummary({
  config,
  result,
  onViewSchedules,
  onViewConflicts,
  onRetryWithReplaceSection,
  onRerollAlternative,
  onBackToSetup,
}) {
  const hasConflicts = result.total_conflicts_detected > 0;
  const hasUnassigned = result.total_unassigned > 0;
  const hasIssues = hasConflicts || hasUnassigned;
  const autoRetryApplied = Boolean(result.auto_retry_with_replace_section);
  const rerollIteration = Number(result.variation_iteration_used || 0);
  const canRetryWithReplaceSection =
    Boolean(onRetryWithReplaceSection) &&
    hasUnassigned &&
    config?.regenerationMode === 'generate_unscheduled' &&
    config?.scope !== 'whole_term';
  const canRerollAlternative =
    Boolean(onRerollAlternative) &&
    config?.scope === 'whole_term' &&
    config?.regenerationMode === 'full_regeneration';

  return (
    <div className={styles.container}>
      {/* Success Header */}
      <div className={styles.header}>
        <div className={styles.iconWrapper}>
          <FiCheckCircle className={styles.icon} />
        </div>
        <div>
          <h2 className={styles.title}>Generation Complete!</h2>
          <p className={styles.subtitle}>
            {result.total_entries_generated} schedule entries created
          </p>
          {autoRetryApplied && (
            <p className={styles.autoRetryNote}>
              Auto fallback applied: retried this scope with Replace Section.
            </p>
          )}
          {rerollIteration > 0 && (
            <p className={styles.rerollNote}>
              Alternative variation #{rerollIteration} was used for this result.
            </p>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ '--stat-color': '#22c55e' }}>
            ✓
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{result.total_entries_generated}</div>
            <div className={styles.statLabel}>Entries Generated</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div
            className={styles.statIcon}
            style={{ '--stat-color': hasConflicts ? '#ef4444' : '#64748b' }}
          >
            ⚠
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{result.total_conflicts_detected}</div>
            <div className={styles.statLabel}>Conflicts Detected</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div
            className={styles.statIcon}
            style={{ '--stat-color': hasUnassigned ? '#f59e0b' : '#64748b' }}
          >
            ⋯
          </div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{result.total_unassigned}</div>
            <div className={styles.statLabel}>Unassigned Subjects</div>
          </div>
        </div>
      </div>

      {/* Issues Warning */}
      {hasIssues && (
        <div className={styles.warningBox}>
          <FiAlertTriangle className={styles.warningIcon} />
          <div>
            <h4 className={styles.warningTitle}>Action Required</h4>
            <p className={styles.warningText}>
              {hasConflicts && (
                <>
                  {result.total_conflicts_detected} conflict(s) detected. Please review and
                  resolve them manually.
                </>
              )}
              {hasConflicts && hasUnassigned && <br />}
              {hasUnassigned && (
                <>
                  {result.total_unassigned} subject(s) could not be assigned. Check teacher
                  availability, venue capacity, or time constraints.
                  {canRetryWithReplaceSection && (
                    <>
                      <br />
                      Retry with Replace Section to let the engine rearrange
                      selected-scope entries.
                    </>
                  )}
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Generation Notes */}
      {result.generation_notes && (
        <div className={styles.notesBox}>
          <h4 className={styles.notesTitle}>Generation Notes</h4>
          <pre className={styles.notesContent}>{result.generation_notes}</pre>
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <Button
          variant="primary"
          size="lg"
          onClick={onViewSchedules}
          icon={<FiEye />}
        >
          View Schedules
        </Button>

        {canRetryWithReplaceSection && (
          <Button
            variant="secondary"
            size="lg"
            onClick={onRetryWithReplaceSection}
            icon={<FiRefreshCw />}
          >
            Retry with Replace Section
          </Button>
        )}

        {canRerollAlternative && (
          <Button
            variant="secondary"
            size="lg"
            onClick={onRerollAlternative}
            icon={<FiShuffle />}
          >
            {rerollIteration > 0
              ? `Reroll Alternative (#${rerollIteration + 1})`
              : 'Reroll Alternative'}
          </Button>
        )}

        {hasConflicts && (
          <Button
            variant="secondary"
            size="lg"
            onClick={onViewConflicts}
            icon={<FiAlertTriangle />}
          >
            View Conflicts ({result.total_conflicts_detected})
          </Button>
        )}

        <Button
          variant="ghost"
          size="lg"
          onClick={onBackToSetup}
          icon={<FiRefreshCw />}
        >
          Generate Again
        </Button>
      </div>
    </div>
  );
}