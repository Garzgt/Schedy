'use client';

import { useRouter } from 'next/navigation';
import PageHeader from '@/components/shared/PageHeader';
import Card from '@/components/ui/Card';
import styles from './page.module.css';

export default function CurriculumPage() {
  const router = useRouter();

  const modules = [
    {
      title: 'Programs',
      description: 'View official degree programs offered at PSU Sto. Tomas Campus',
      icon: '🎓',
      path: '/curriculum/programs',
      color: 'blue'
    },
    {
      title: 'Curriculum Versions',
      description: 'Manage curriculum versions for each program',
      icon: '📋',
      path: '/curriculum/versions',
      color: 'green'
    },
    {
      title: 'Subjects',
      description: 'Add and manage subjects under curriculum versions',
      icon: '📚',
      path: '/curriculum/subjects',
      color: 'red'
    }
  ];

  return (
    <div className={styles.container}>
      <PageHeader
        title="Curriculum Management"
        description="Manage programs, curriculum versions, and subjects"
      />

      <div className={styles.grid}>
        {modules.map((module) => (
          <Card
            key={module.path}
            className={styles.moduleCard}
            onClick={() => router.push(module.path)}
          >
            <div className={styles.moduleIcon}>{module.icon}</div>
            <h3 className={styles.moduleTitle}>{module.title}</h3>
            <p className={styles.moduleDescription}>{module.description}</p>
            <div className={styles.moduleAction}>
              <span>Open →</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}