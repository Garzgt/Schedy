import React from 'react';

export const navigation = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    key: 'academic-terms',
    label: 'Academic Terms',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    children: [
      {
        key: 'school-year-semester',
        label: 'School Year & Semester',
        href: '/academic-terms',
      },
    ],
  },
  {
    key: 'curriculum',
    label: 'Curriculum',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
    children: [
      {
        key: 'programs',
        label: 'Programs',
        href: '/curriculum/programs',
      },
      {
        key: 'versions',
        label: 'Curriculum Versions',
        href: '/curriculum/versions',
      },
      {
        key: 'subjects',
        label: 'Subjects',
        href: '/curriculum/subjects',
      },
    ],
  },
  {
    key: 'sections',
    label: 'Sections',
    href: '/sections',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    key: 'teachers',
    label: 'Teachers',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    children: [
      {
        key: 'teacher-list',
        label: 'Teacher List',
        href: '/teachers/list',
      },
      {
        key: 'availability',
        label: 'Availability',
        href: '/teachers/availability',
      },
      {
        key: 'assignments',
        label: 'Subject Assignments',
        href: '/teachers/subject-assignments',
      },
    ],
  },
  {
    key: 'rooms-venues',
    label: 'Rooms & Venues',
    href: '/rooms-venues',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    key: 'scheduling',
    label: 'Scheduling',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    children: [
      {
        key: 'setup',
        label: 'Schedule Setup',
        href: '/scheduling/setup',
      },
      {
        key: 'generate',
        label: 'Generate Schedule',
        href: '/scheduling/generate',
      },
      {
        key: 'manage',
        label: 'Manage Schedules',
        href: '/scheduling/manage',
      },
      {
        key: 'conflicts',
        label: 'Conflicts',
        href: '/scheduling/conflicts',
      },
    ],
  },
  {
    key: 'reports',
    label: 'Reports',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    children: [
      {
        key: 'section-schedules',
        label: 'Section Schedules',
        href: '/reports/section-schedules',
      },
      {
        key: 'teacher-schedules',
        label: 'Teacher Schedules',
        href: '/reports/teacher-schedules',
      },
      {
        key: 'venue-schedules',
        label: 'Room & Venue Schedules',
        href: '/reports/room-venue-schedules',
      },
      {
        key: 'print-export',
        label: 'Print / Export',
        href: '/reports/print-export',
      },
    ],
  },
  {
    key: 'profile',
    label: 'Profile',
    href: '/profile',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];