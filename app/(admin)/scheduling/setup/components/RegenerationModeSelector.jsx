// app/(admin)/scheduling/setup/components/RegenerationModeSelector.jsx
'use client';

import { FiPlus, FiRefreshCw, FiTrash2 } from 'react-icons/fi';
import styles from './RegenerationModeSelector.module.css';

export default function RegenerationModeSelector({ mode, scope, onChange }) {
  const modes = [
    {
      value: 'generate_unscheduled',
      icon: FiPlus,
      title: 'Generate Unscheduled Only',
      description:
        'Add schedules only for subjects that are not yet scheduled. Keeps existing entries.',
      color: '#22c55e',
      recommended: true,
    },
    {
      value: 'replace_section',
      icon: FiRefreshCw,
      title: 'Replace Section Schedules',
      description:
        'Clear and regenerate schedules for the selected sections only. Other sections remain untouched.',
      color: '#f59e0b',
      recommended: false,
    },
    {
      value: 'full_regeneration',
      icon: FiTrash2,
      title: 'Full Regeneration',
      description:
        'Clear ALL existing schedules for the term and regenerate from scratch. Use with caution.',
      color: '#ef4444',
      recommended: false,
    },
  ];

  return (
    <div className={styles.container}>
      {modes.map((m) => {
        const Icon = m.icon;
        const isSelected = mode === m.value;

        return (
          <div
            key={m.value}
            className={`${styles.card} ${isSelected ? styles.selected : ''}`}
            onClick={() => onChange(m.value)}
            style={{ '--mode-color': m.color }}
          >
            {m.recommended && (
              <div className={styles.badge}>Recommended</div>
            )}

            <div className={styles.iconWrapper}>
              <Icon className={styles.icon} />
            </div>

            <div className={styles.content}>
              <h4 className={styles.title}>{m.title}</h4>
              <p className={styles.description}>{m.description}</p>
              {m.value === 'full_regeneration' && scope !== 'whole_term' && (
                <p className={styles.scopeHint}>
                  Selecting this mode will switch scope to Whole Term.
                </p>
              )}
            </div>

            <div className={styles.radio}>
              <div className={styles.radioOuter}>
                {isSelected && <div className={styles.radioInner} />}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}