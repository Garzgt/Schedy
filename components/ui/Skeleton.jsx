import styles from './Skeleton.module.css';

/**
 * Skeleton loading placeholder
 * props:
 *   width    - css width string (default '100%')
 *   height   - css height string (default '1rem')
 *   rounded  - 'sm' | 'md' | 'lg' | 'full' (default 'md')
 *   className - extra classes
 */
export default function Skeleton({ width = '100%', height = '1rem', rounded = 'md', className = '' }) {
  return (
    <div
      className={`${styles.skeleton} ${styles[`rounded_${rounded}`]} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

// Preset skeleton layouts used across pages
export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height="0.875rem" />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`${styles.card} ${className}`}>
      <Skeleton height="1.25rem" width="40%" className="mb-3" />
      <SkeletonText lines={2} />
    </div>
  );
}

export function SkeletonTable({ rows = 6, cols = 4 }) {
  return (
    <div className={styles.table}>
      {/* header */}
      <div className={styles.tableRow}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height="0.875rem" width="70%" />
        ))}
      </div>
      {/* rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className={styles.tableRow}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} height="0.875rem" width={c === 0 ? '80%' : '60%'} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ items = 6 }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className={styles.listItem}>
          <Skeleton width="2.5rem" height="2.5rem" rounded="full" />
          <div className="flex-1 flex flex-col gap-2">
            <Skeleton height="0.875rem" width="50%" />
            <Skeleton height="0.75rem" width="35%" />
          </div>
          <Skeleton height="1.5rem" width="4rem" rounded="full" />
        </div>
      ))}
    </div>
  );
}