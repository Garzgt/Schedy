import styles from './Input.module.css';

/**
 * props:
 *   label    - string
 *   error    - string (field-level error)
 *   hint     - string (helper text)
 *   required - bool
 *   fullWidth- bool (default true)
 */
export default function Input({
  label,
  error,
  hint,
  required = false,
  fullWidth = true,
  id,
  className = '',
  ...props
}) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`${styles.wrapper} ${fullWidth ? 'w-full' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
          {required && <span className={styles.required} aria-hidden="true"> *</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`${styles.input} ${error ? styles.inputError : ''}`}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {hint && !error && (
        <p id={`${inputId}-hint`} className={styles.hint}>{hint}</p>
      )}
      {error && (
        <p id={`${inputId}-error`} className={styles.error} role="alert">{error}</p>
      )}
    </div>
  );
}