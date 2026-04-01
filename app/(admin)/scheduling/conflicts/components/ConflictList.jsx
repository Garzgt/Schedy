// app/(admin)/scheduling/conflicts/components/ConflictList.jsx
'use client';

import ConflictCard from './ConflictCard';
import EmptyState from '@/components/ui/EmptyState';
import { FiCheckCircle } from 'react-icons/fi';
import styles from './ConflictList.module.css';

export default function ConflictList({ conflicts, onRefresh, addToast }) {
  if (!conflicts || conflicts.length === 0) {
    return (
      <div className={styles.emptyWrapper}>
        <EmptyState
          icon={<FiCheckCircle />}
          title="No Conflicts Found"
          message="Great! There are no scheduling conflicts at the moment."
        />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.list}>
        {conflicts.map((conflict, index) => (
          <ConflictCard
            key={conflict.id}
            conflict={conflict}
            index={index}
            onRefresh={onRefresh}
            addToast={addToast}
          />
        ))}
      </div>
    </div>
  );
}