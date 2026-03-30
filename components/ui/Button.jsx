import styles from './Button.module.css';
import LoadingSpinner from './LoadingSpinner';

/**
 * Button component
 * props:
 *   variant  - 'primary' | 'secondary' | 'ghost' | 'danger' (default: 'primary')
 *   size     - 'sm' | 'md' | 'lg' (default: 'md')
 *   loading  - bool
 *   disabled - bool
 *   fullWidth- bool
 *   type     - button | submit | reset
 */
export default function Button({
  children,
  variant  = 'primary',
  size     = 'md',
  loading  = false,
  disabled = false,
  fullWidth= false,
  type     = 'button',
  onClick,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={[
        styles.btn,
        styles[variant],
        styles[size],
        fullWidth ? styles.fullWidth : '',
        isDisabled ? styles.disabled : '',
        className,
      ].join(' ')}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" color="inherit" />}
      {children}
    </button>
  );
}