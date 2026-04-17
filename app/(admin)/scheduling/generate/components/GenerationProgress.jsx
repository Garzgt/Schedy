// app/(admin)/scheduling/generate/components/GenerationProgress.jsx
'use client';

import { FiZap } from 'react-icons/fi';
import Button from '@/components/ui/Button';
import styles from './GenerationProgress.module.css';

export default function GenerationProgress({
  progress,
  onStop,
  isStopping = false,
}) {
  return (
    <div className={styles.container}>
      <div className={styles.iconWrapper}>
        <FiZap className={styles.icon} />
      </div>

      <h2 className={styles.title}>Generating Schedule...</h2>
      <p className={styles.subtitle}>
        Please wait while the engine processes all sections and subjects
      </p>

      {isStopping && (
        <p className={styles.stoppingNote}>
          Sending stop request to server. Please wait...
        </p>
      )}

      <div className={styles.progressBar}>
        <div
          className={styles.progressFill}
          style={{ width: `${progress}%` }}
        >
          <div className={styles.progressShine}></div>
        </div>
      </div>

      <div className={styles.progressText}>{progress}%</div>

      <div className={styles.steps}>
        <div className={`${styles.step} ${progress >= 20 ? styles.active : ''}`}>
          <div className={styles.stepDot}></div>
          <span>Loading data</span>
        </div>
        <div className={`${styles.step} ${progress >= 40 ? styles.active : ''}`}>
          <div className={styles.stepDot}></div>
          <span>Resolving patterns</span>
        </div>
        <div className={`${styles.step} ${progress >= 60 ? styles.active : ''}`}>
          <div className={styles.stepDot}></div>
          <span>Assigning teachers</span>
        </div>
        <div className={`${styles.step} ${progress >= 80 ? styles.active : ''}`}>
          <div className={styles.stepDot}></div>
          <span>Checking conflicts</span>
        </div>
        <div className={`${styles.step} ${progress === 100 ? styles.active : ''}`}>
          <div className={styles.stepDot}></div>
          <span>Saving entries</span>
        </div>
      </div>

      {Boolean(onStop) && (
        <div className={styles.actions}>
          <Button
            variant="danger"
            size="lg"
            onClick={onStop}
            disabled={isStopping}
          >
            {isStopping ? 'Stopping...' : 'Stop Generation'}
          </Button>
        </div>
      )}
    </div>
  );
}