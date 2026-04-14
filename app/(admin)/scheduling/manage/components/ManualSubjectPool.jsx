'use client';

import { useEffect, useMemo, useRef } from 'react';
import { FiMove, FiRefreshCw, FiInfo, FiCheckCircle } from 'react-icons/fi';
import Button from '@/components/ui/Button';
import styles from './ManualSubjectPool.module.css';

function formatPart(part) {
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
}

function formatDuration(hours) {
  const value = Number(hours || 0);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (Number.isInteger(value)) return `${value}h`;
  return `${value.toFixed(1)}h`;
}

function formatPattern(pattern, optionLabel) {
  if (optionLabel) return optionLabel;

  const labels = {
    split_lec_lab: 'Split Lec/Lab',
    combined_lec_lab: 'Combined Lec/Lab',
    split_lecture_only: 'Split Lecture',
    flexible: 'Flexible',
    single_day: 'Single Day',
  };

  return labels[pattern] || pattern || 'Standard';
}

export default function ManualSubjectPool({
  isOpen,
  loading,
  error,
  sectionName,
  blocks,
  activeTemplateId,
  onRefresh,
  onPickTemplate,
  onClearTemplateSelection,
  onStartTemplateDrag,
  onEndTemplateDrag,
}) {
  const dragPreviewRef = useRef(null);

  const activeBlock = useMemo(
    () => (blocks || []).find((block) => block.id === activeTemplateId) || null,
    [activeTemplateId, blocks]
  );

  useEffect(() => {
    return () => {
      if (dragPreviewRef.current?.parentNode) {
        dragPreviewRef.current.parentNode.removeChild(dragPreviewRef.current);
      }
      dragPreviewRef.current = null;
    };
  }, []);

  if (!isOpen) return null;

  const clearDragPreview = () => {
    if (dragPreviewRef.current?.parentNode) {
      dragPreviewRef.current.parentNode.removeChild(dragPreviewRef.current);
    }
    dragPreviewRef.current = null;
  };

  const createDragPreview = (block) => {
    clearDragPreview();

    const preview = document.createElement('div');
    preview.className = styles.dragPreviewGhost;
    preview.textContent = `${block.subject_code} - ${formatPart(block.session_part)} - ${formatDuration(block.duration_hours)}`;
    document.body.appendChild(preview);
    dragPreviewRef.current = preview;

    window.setTimeout(() => {
      clearDragPreview();
    }, 0);

    return preview;
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>Manual Drag-Add Subjects</h3>
          <p className={styles.subtitle}>
            Drag an unscheduled subject block into an empty schedule cell to create a manual schedule entry.
          </p>
        </div>

        <div className={styles.headerActions}>
          <span className={styles.countBadge}>{blocks.length} remaining</span>
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
            <FiRefreshCw /> Refresh
          </Button>
        </div>
      </div>

      <div className={styles.metaRow}>
        <FiInfo className={styles.metaIcon} />
        <span>
          Target section: <strong>{sectionName || 'Unknown Section'}</strong>
        </span>
      </div>

      <div className={styles.modeHint}>
        {activeBlock ? (
          <>
            <FiCheckCircle className={styles.modeHintIcon} />
            <span>
              Selected <strong>{activeBlock.subject_code}</strong> ({formatPart(activeBlock.session_part)} {formatDuration(activeBlock.duration_hours)}). Click an empty slot in the table to place it, or press Esc to cancel.
            </span>
          </>
        ) : (
          <span>
            Tip: Click a card once to pick it, scroll freely, then click an empty schedule slot to place. Drag and drop still works.
          </span>
        )}
      </div>

      {loading && <div className={styles.placeholder}>Loading remaining subjects...</div>}

      {!loading && error && <div className={styles.errorBox}>{error}</div>}

      {!loading && !error && blocks.length === 0 && (
        <div className={styles.placeholder}>All required subject sessions are already scheduled for this section.</div>
      )}

      {!loading && !error && blocks.length > 0 && (
        <div className={styles.grid}>
          {blocks.map((block) => (
            <div
              key={block.id}
              className={`${styles.card} ${activeTemplateId === block.id ? styles.cardActive : ''}`}
              draggable
              onClick={(event) => {
                if (activeTemplateId === block.id) {
                  onClearTemplateSelection?.();
                  return;
                }

                onPickTemplate?.(block, event);
              }}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', block.id);
                onClearTemplateSelection?.();

                const preview = createDragPreview(block);
                event.dataTransfer.setDragImage(preview, 18, 18);

                onStartTemplateDrag?.(block);
              }}
              onDragEnd={() => {
                clearDragPreview();
                onEndTemplateDrag?.();
              }}
              style={{
                '--subject-bg': block.color || '#64748b',
                '--subject-text': block.text_color || '#ffffff',
              }}
            >
              <div className={styles.cardHeader}>
                <span className={styles.subjectCode}>{block.subject_code}</span>
                <span className={styles.partTag}>{formatPart(block.session_part)}</span>
              </div>

              <div className={styles.subjectTitle}>{block.title}</div>

              <div className={styles.cardMeta}>
                <span>{formatDuration(block.duration_hours)}</span>
                <span>
                  {block.sequence}/{block.total_for_part}
                </span>
              </div>

              <div className={styles.patternTag}>{formatPattern(block.delivery_pattern, block.option_label)}</div>

              <div className={styles.dragHint}>
                <FiMove /> {activeTemplateId === block.id ? 'Selected' : 'Click or drag to place'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
