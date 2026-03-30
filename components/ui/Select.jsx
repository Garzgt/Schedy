import styles from './Select.module.css';

/**
 * props: same pattern as Input
 * options: [{ value, label }]
 * placeholder: string shown as disabled first option
 */
export default function Select({
  label,
  error,
  hint,
  required  = false,
  fullWidth  = true,
  options    = [],
  placeholder= 'Select...',
  id,
  className  = '',
  ...props
}) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`${styles.wrapper} ${fullWidth ? 'w-full' : ''} ${className}`}>
      {label && (
        <label htmlFor={selectId} className={styles.label}>
          {label}
          {required && <span className={styles.required}> *</span>}
        </label>
      )}
      <div className={styles.selectWrapper}>
        <select
          id={selectId}
          className={`${styles.select} ${error ? styles.selectError : ''}`}
          aria-invalid={!!error}
          {...props}
        >
          <option value="" disabled>{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        {/* chevron icon */}
        <span className={styles.chevron} aria-hidden="true">▾</span>
      </div>
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  );
}