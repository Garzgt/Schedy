'use client';

import { FiFilter, FiX } from 'react-icons/fi';
import styles from './SectionFilterBar.module.css';

export default function SectionFilterBar({
  terms,
  programs,
  filters,
  onChange,
  onClear,
  totalCount
}) {
  const hasFilters = filters.term_id || filters.program_id ||
    filters.year_level || filters.status;

  const termOptions = terms.map((t) => ({
    value: t.id,
    label: `A.Y. ${t.academic_year} - ${t.semester} Sem${t.status === 'active' ? ' ⚡' : ''}`
  }));

  const programOptions = programs.map((p) => ({
    value: p.id,
    label: p.code
  }));

  return (
    <div className={styles.bar}>
      <div className={styles.left}>
        <div className={styles.filterIcon}>
          <FiFilter size={14} />
          <span>Filter</span>
        </div>

        <select
          className={styles.select}
          value={filters.term_id}
          onChange={(e) => onChange('term_id', e.target.value)}
        >
          <option value="">All Terms</option>
          {termOptions.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>

        <select
          className={styles.select}
          value={filters.program_id}
          onChange={(e) => onChange('program_id', e.target.value)}
        >
          <option value="">All Programs</option>
          {programOptions.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        <select
          className={styles.select}
          value={filters.year_level}
          onChange={(e) => onChange('year_level', e.target.value)}
        >
          <option value="">All Year Levels</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        <select
          className={styles.select}
          value={filters.status}
          onChange={(e) => onChange('status', e.target.value)}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {hasFilters && (
          <button className={styles.clearBtn} onClick={onClear}>
            <FiX size={13} />
            Clear
          </button>
        )}
      </div>

      <div className={styles.right}>
        <div className={styles.countBadge}>
          {totalCount} section{totalCount !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}