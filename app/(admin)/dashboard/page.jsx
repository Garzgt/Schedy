'use client';

import { useState, useEffect } from 'react';
import styles from './page.module.css';
import StatsCard from './components/StatsCard';
import ActiveTermBanner from './components/ActiveTermBanner';
import QuickActions from './components/QuickActions';
import IssuesSummary from './components/IssuesSummary';
import { SkeletonCard, SkeletonText } from '@/components/ui/Skeleton';
import {
  getDashboardStats,
  getActiveTerm,
  getRecentIssues,
} from './services/dashboardService';
import { supabase } from '@/lib/supabaseClient';

const statsConfig = [
  {
    key: 'programs',
    label: 'Programs',
    color: 'blue',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    key: 'sections',
    label: 'Active Sections',
    color: 'green',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    key: 'teachers',
    label: 'Active Teachers',
    color: 'purple',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    key: 'venues',
    label: 'Rooms & Venues',
    color: 'orange',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    key: 'schedules',
    label: 'Generated Schedules',
    color: 'red',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    key: 'issues',
    label: 'Detected Issues',
    color: 'amber',
    pulse: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  },
  {
    key: 'unassigned',
    label: 'Unassigned Subjects',
    color: 'gray',
    pulse: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [term, setTerm] = useState(null);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      console.log('[Dashboard] Fetching all data...');
      
      const [statsData, termData, issuesData] = await Promise.all([
        getDashboardStats(),
        getActiveTerm(),
        getRecentIssues(),
      ]);
      
      console.log('[Dashboard] Stats:', statsData);
      console.log('[Dashboard] Active term:', termData);
      console.log('[Dashboard] Issues:', issuesData);
      
      setStats(statsData);
      setTerm(termData);
      setIssues(issuesData);
    } catch (err) {
      console.error('[Dashboard] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();

    // Realtime subscriptions
    const channel = supabase
      .channel('dashboard_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'academic_terms' }, () => {
        console.log('[Dashboard] Realtime: academic_terms changed');
        fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sections' }, () => {
        console.log('[Dashboard] Realtime: sections changed');
        fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teachers' }, () => {
        console.log('[Dashboard] Realtime: teachers changed');
        fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'venues' }, () => {
        console.log('[Dashboard] Realtime: venues changed');
        fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_entries' }, () => {
        console.log('[Dashboard] Realtime: schedule_entries changed');
        fetchAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_conflicts' }, () => {
        console.log('[Dashboard] Realtime: schedule_conflicts changed');
        fetchAll();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  console.log('[Dashboard] Render - term:', term, 'loading:', loading);

  return (
    <div className={styles.page}>

      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.pageSub}>Welcome back, Admin</p>
        </div>
        {term && (
          <div className={styles.termPill}>
            <span className={styles.termPillDot} />
            A.Y. {term.academic_year} · {term.semester === '1st' ? '1st Sem' : '2nd Sem'}
          </div>
        )}
      </div>

      {/* Active Term Banner */}
      {loading ? (
        <div className={styles.bannerSkeleton}>
          <SkeletonText lines={2} />
        </div>
      ) : (
        <ActiveTermBanner term={term} />
      )}

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        {loading
          ? Array.from({ length: 7 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))
          : statsConfig.map((s) => (
              <StatsCard
                key={s.key}
                label={s.label}
                value={stats?.[s.key] ?? 0}
                icon={s.icon}
                color={s.color}
                pulse={s.pulse}
              />
            ))}
      </div>

      {/* Bottom Section */}
      <div className={styles.bottomGrid}>
        <QuickActions />
        <IssuesSummary issues={issues} />
      </div>

    </div>
  );
}