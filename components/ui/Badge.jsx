import styles from './Badge.module.css';

/**
 * props:
 *   variant - 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'primary'
 *   size    - 'sm' | 'md'
 */
export default function Badge({ children, variant = 'neutral', size = 'md', className = '' }) {
  return (
    <span className={`${styles.badge} ${styles[variant]} ${styles[size]} ${className}`}>
      {children}
    </span>
  );
}