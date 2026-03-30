import styles from './LoadingSpinner.module.css';

/**
 * props:
 *   size  - 'sm' | 'md' | 'lg'
 *   color - 'primary' | 'white' | 'inherit'
 */
export default function LoadingSpinner({ size = 'md', color = 'primary' }) {
  return (
    <span
      className={`${styles.spinner} ${styles[size]} ${styles[color]}`}
      aria-label="Loading"
      role="status"
    />
  );
}