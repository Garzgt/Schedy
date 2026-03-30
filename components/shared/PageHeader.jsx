import styles from './PageHeader.module.css';

/**
 * props:
 *   title    - page title
 *   subtitle - optional description
 *   actions  - ReactNode (buttons, etc.)
 */
export default function PageHeader({ title, subtitle, actions, className = '' }) {
  return (
    <div className={`${styles.header} ${className}`}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}