// app/(admin)/scheduling/page.jsx
'use client';

import { useRouter } from 'next/navigation';
import { FiSettings, FiZap, FiEdit3, FiAlertTriangle } from 'react-icons/fi';
import PageHeader from '@/components/shared/PageHeader';
import styles from './page.module.css';

export default function SchedulingPage() {
  const router = useRouter();

  const cards = [
    {
      icon: FiSettings,
      title: 'Schedule Setup',
      description: 'Configure generation scope, mode, and target sections.',
      color: '#3b82f6',
      path: '/scheduling/setup',
    },
    {
      icon: FiZap,
      title: 'Generate Schedule',
      description: 'Run the scheduling engine and generate class schedules.',
      color: '#ef4444',
      path: '/scheduling/generate',
    },
    {
      icon: FiEdit3,
      title: 'Manage Schedules',
      description: 'View, edit, and delete generated schedule entries.',
      color: '#22c55e',
      path: '/scheduling/manage',
    },
    {
      icon: FiAlertTriangle,
      title: 'Conflicts',
      description: 'Review and resolve scheduling conflicts.',
      color: '#f59e0b',
      path: '/scheduling/conflicts',
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        title="Scheduling"
        subtitle="Generate and manage class schedules"
      />

      <div className={styles.grid}>
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className={styles.card}
              onClick={() => router.push(card.path)}
              style={{ '--card-color': card.color }}
            >
              <div className={styles.iconWrapper}>
                <Icon className={styles.icon} />
              </div>
              <h3 className={styles.cardTitle}>{card.title}</h3>
              <p className={styles.cardDescription}>{card.description}</p>
              <div className={styles.arrow}>→</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}