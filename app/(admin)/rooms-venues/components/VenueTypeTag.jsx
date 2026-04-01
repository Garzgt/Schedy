'use client';

import styles from './VenueTypeTag.module.css';

const VENUE_TYPE_CONFIG = {
  'Lecture': {
    label: 'Lecture',
    color: '#3b82f6',
    bgColor: '#eff6ff',
    borderColor: '#93c5fd'
  },
  'Lab': {
    label: 'Lab',
    color: '#a855f7',
    bgColor: '#faf5ff',
    borderColor: '#d8b4fe'
  },
  'Open Area': {
    label: 'Open Area',
    color: '#22c55e',
    bgColor: '#f0fdf4',
    borderColor: '#86efac'
  },
  'Off Campus': {
    label: 'Off Campus',
    color: '#f97316',
    bgColor: '#fff7ed',
    borderColor: '#fdba74'
  }
};

export default function VenueTypeTag({ type }) {
  const config = VENUE_TYPE_CONFIG[type] || {
    label: type,
    color: '#6b7280',
    bgColor: '#f3f4f6',
    borderColor: '#d1d5db'
  };

  return (
    <span
      className={styles.tag}
      style={{
        color: config.color,
        background: config.bgColor,
        borderColor: config.borderColor
      }}
    >
      {config.label}
    </span>
  );
}