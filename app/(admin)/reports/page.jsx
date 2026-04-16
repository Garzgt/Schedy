import Link from 'next/link';
import PageHeader from '@/components/shared/PageHeader';
import styles from './page.module.css';

const REPORT_LINKS = [
  {
    href: '/reports/section-schedules',
    title: 'Section Schedules',
    description: 'View section-by-section boards with schedule grid and subject list tables.',
  },
  {
    href: '/reports/teacher-schedules',
    title: 'Teacher Schedules',
    description: 'Review grouped teacher loads with section, room, and day/time breakdowns.',
  },
  {
    href: '/reports/room-venue-schedules',
    title: 'Room & Venue Schedules',
    description: 'Check venue utilization and timetable occupancy grouped per room/venue.',
  },
  {
    href: '/reports/print-export',
    title: 'Print / Export',
    description: 'Prepare printable layouts and export report data to preferred formats.',
  },
];

export default function ReportsLandingPage() {
  return (
    <div className={styles.page}>
      <PageHeader
        title="Reports"
        subtitle="Select a report area to view grouped schedules with the same two-table structure used in Manage Schedules."
      />

      <div className={styles.grid}>
        {REPORT_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className={styles.card}>
            <h2 className={styles.cardTitle}>{item.title}</h2>
            <p className={styles.cardDescription}>{item.description}</p>
            <span className={styles.cardAction}>Open Report</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

