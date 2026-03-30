import styles from './TermStatusBadge.module.css';

export default function TermStatusBadge({ status }) {
  const isActive = status === 'active';

  return (
    <span
      className={`${styles.badge} ${isActive ? styles.active : styles.inactive}`}
      aria-label={isActive ? 'Active term' : 'Inactive term'}
    >
      <span className={styles.dot} aria-hidden="true" />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}