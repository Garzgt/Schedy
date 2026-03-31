'use client';

import TeacherCard from './TeacherCard';
import { SkeletonCard } from '@/components/ui/Skeleton';
import styles from './TeacherList.module.css';

export default function TeacherList({ teachers, onEdit, onDelete, loading }) {
  if (loading) {
    return (
      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {teachers.map((teacher) => (
        <TeacherCard
          key={teacher.id}
          teacher={teacher}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}