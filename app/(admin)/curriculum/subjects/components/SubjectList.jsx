'use client';

import { FiEdit2, FiTrash2, FiClock, FiMapPin } from 'react-icons/fi';
import SubjectTypeTag from './SubjectTypeTag';
import styles from './SubjectList.module.css';

const DELIVERY_LABELS = {
  split_lec_lab: 'Split Lec/Lab',
  combined_lec_lab: 'Combined',
  flexible: 'Flexible',
  single_day: 'Single Day',
};

export default function SubjectList({ subjects, onEdit, onDelete }) {
  return (
    <div className={styles.list}>
      {subjects.map((subject, index) => (
        <div
          key={subject.id}
          className={styles.card}
          style={{ animationDelay: `${index * 0.05}s` }}
        >
          {/* Color Strip */}
          <div
            className={styles.colorStrip}
            style={{ background: subject.color || '#90CAF9' }}
          />

          {/* Card Content */}
          <div className={styles.content}>
            {/* Header Row */}
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                {/* Subject Block Mini Preview */}
                <div
                  className={styles.miniBlock}
                  style={{
                    background: subject.color || '#90CAF9',
                    color: subject.text_color || '#000000'
                  }}
                >
                  {subject.subject_code}
                </div>

                <div className={styles.titleGroup}>
                  <h3 className={styles.title}>{subject.title}</h3>
                  <p className={styles.version}>
                    {subject.curriculum_version?.program?.code} •{' '}
                    {subject.curriculum_version?.curriculum_name}
                  </p>
                </div>
              </div>

              <div className={styles.headerRight}>
                <SubjectTypeTag type={subject.subject_type} />
              </div>
            </div>

            {/* Meta Row */}
            <div className={styles.metaRow}>
              <div className={styles.metaBadge}>
                Year {subject.year_level} • {subject.semester} Sem
              </div>

              <div className={styles.metaBadge}>
                {subject.lec_units > 0 && `${subject.lec_units} Lec`}
                {subject.lec_units > 0 && subject.lab_units > 0 && ' + '}
                {subject.lab_units > 0 && `${subject.lab_units} Lab`}
                {' '}= {subject.credit_units} units
              </div>

              <div className={styles.metaBadge}>
                {DELIVERY_LABELS[subject.delivery_pattern] || subject.delivery_pattern}
              </div>

              {subject.required_venue_type && (
                <div className={styles.metaBadge}>
                  <FiMapPin size={11} />
                  {subject.required_venue_type}
                  {subject.required_venue_subtype && ` / ${subject.required_venue_subtype}`}
                </div>
              )}

              {subject.duration_override_hours && (
                <div className={styles.metaBadge}>
                  <FiClock size={11} />
                  {subject.duration_override_hours}h
                </div>
              )}
            </div>

            {/* Prerequisites */}
            {subject.prerequisites && subject.prerequisites.length > 0 && (
              <div className={styles.prereqRow}>
                <span className={styles.prereqLabel}>Prereqs:</span>
                {subject.prerequisites.map((p) => (
                  <span key={p.id} className={styles.prereqTag}>
                    {p.prerequisite?.subject_code}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className={styles.actions}>
            <button
              className={`${styles.actionBtn} ${styles.editBtn}`}
              onClick={() => onEdit(subject)}
            >
              <FiEdit2 size={14} />
            </button>
            <button
              className={`${styles.actionBtn} ${styles.deleteBtn}`}
              onClick={() => onDelete(subject)}
            >
              <FiTrash2 size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}