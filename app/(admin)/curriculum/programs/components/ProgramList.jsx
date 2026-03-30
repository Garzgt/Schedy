'use client';

import styles from './ProgramList.module.css';

export default function ProgramList({ programs }) {
  const programIcons = {
    BSIT: '💻',
    BSBA: '💼',
    BEED: '📚',
    BSHM: '🏨'
  };

  const programDescriptions = {
    BSIT: 'Technology and Software Development',
    BSBA: 'Business and Management',
    BEED: 'Elementary Education',
    BSHM: 'Hospitality and Tourism'
  };

  return (
    <div className={styles.grid}>
      {programs.map((program) => (
        <div key={program.id} className={styles.card}>
          <div className={styles.icon}>
            {programIcons[program.code] || '🎓'}
          </div>
          <div className={styles.content}>
            <div className={styles.code}>{program.code}</div>
            <div className={styles.name}>{program.name}</div>
            <div className={styles.description}>
              {programDescriptions[program.code]}
            </div>
          </div>
          <div className={styles.badge}>
            <span className={styles.badgeText}>Official Program</span>
          </div>
        </div>
      ))}
    </div>
  );
}