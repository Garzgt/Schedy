import styles from './ActiveTermBanner.module.css';

export default function ActiveTermBanner({ term }) {
  if (!term) {
    return (
      <div className={`${styles.banner} ${styles.inactive}`}>
        <div className={styles.left}>
          <div className={`${styles.dot} ${styles.dotInactive}`} />
          <div className={styles.info}>
            <span className={styles.title}>No Active Term</span>
            <span className={styles.sub}>
              Please set an active academic term to start scheduling.
            </span>
          </div>
        </div>
        <a href="/academic-terms" className={styles.action}>
          Set Active Term
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </a>
      </div>
    );
  }

  const semesterLabel =
    term.semester === '1st' ? 'First Semester' : 'Second Semester';

  return (
    <div className={`${styles.banner} ${styles.active}`}>
      <div className={styles.left}>
        <div className={`${styles.dot} ${styles.dotActive}`} />
        <div className={styles.info}>
          <span className={styles.title}>
            A.Y. {term.academic_year} — {semesterLabel}
          </span>
          <span className={styles.sub}>
            Active term · Classes are currently being scheduled for this term
          </span>
        </div>
      </div>
      <a href="/academic-terms" className={styles.action}>
        Manage Terms
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </a>
    </div>
  );
}