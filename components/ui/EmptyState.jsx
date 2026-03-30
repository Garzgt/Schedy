import styles from './EmptyState.module.css';

/**
 * props:
 *   icon    - emoji or string icon
 *   title   - main message
 *   message - sub message
 *   action  - ReactNode (e.g. a Button)
 */
export default function EmptyState({ icon = '📭', title = 'No data found', message, action, className = '' }) {
  return (
    <div className={`${styles.wrapper} ${className}`}>
      <span className={styles.icon} aria-hidden="true">{icon}</span>
      <h3 className={styles.title}>{title}</h3>
      {message && <p className={styles.message}>{message}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}