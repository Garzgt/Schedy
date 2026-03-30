// Admin sidebar navigation structure
// icon strings are identifiers — resolved in SidebarNavItem
export const navigation = [
  {
    label: 'Dashboard',
    href:  '/dashboard',
    icon:  'dashboard',
  },
  {
    label: 'Academic Terms',
    icon:  'academic-terms',
    children: [
      { label: 'School Year & Semester', href: '/academic-terms', icon: 'calendar' },
    ],
  },
  {
    label: 'Curriculum',
    icon:  'curriculum',
    children: [
      { label: 'Programs',             href: '/curriculum/programs',  icon: 'program' },
      { label: 'Curriculum Versions',  href: '/curriculum/versions',  icon: 'version' },
      { label: 'Subjects',             href: '/curriculum/subjects',  icon: 'subject' },
    ],
  },
  {
    label: 'Sections',
    href:  '/sections',
    icon:  'sections',
  },
  {
    label: 'Teachers',
    icon:  'teachers',
    children: [
      { label: 'Teacher List',        href: '/teachers/list',                icon: 'teacher' },
      { label: 'Availability',        href: '/teachers/availability',        icon: 'availability' },
      { label: 'Subject Assignments', href: '/teachers/subject-assignments', icon: 'assignment' },
    ],
  },
  {
    label: 'Rooms & Venues',
    href:  '/rooms-venues',
    icon:  'venues',
  },
  {
    label: 'Scheduling',
    icon:  'scheduling',
    children: [
      { label: 'Schedule Setup',    href: '/scheduling/setup',     icon: 'setup' },
      { label: 'Generate Schedule', href: '/scheduling/generate',  icon: 'generate' },
      { label: 'Manage Schedules',  href: '/scheduling/manage',    icon: 'manage' },
      { label: 'Conflicts',         href: '/scheduling/conflicts', icon: 'conflict' },
    ],
  },
  {
    label: 'Reports',
    icon:  'reports',
    children: [
      { label: 'Section Schedules',       href: '/reports/section-schedules',    icon: 'section-report' },
      { label: 'Teacher Schedules',       href: '/reports/teacher-schedules',    icon: 'teacher-report' },
      { label: 'Room & Venue Schedules',  href: '/reports/room-venue-schedules', icon: 'venue-report' },
      { label: 'Print / Export',          href: '/reports/print-export',         icon: 'print' },
    ],
  },
  {
    label: 'Profile',
    href:  '/profile',
    icon:  'profile',
  },
];