'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './SidebarNavItem.module.css';

/* ── Icon map — simple emoji/text icons, swap for svg library later ── */
const ICONS = {
  dashboard:      '⊞',
  calendar:       '📅',
  program:        '🎓',
  version:        '📋',
  subject:        '📚',
  sections:       '👥',
  teacher:        '👤',
  availability:   '🕐',
  assignment:     '📝',
  venues:         '🏫',
  setup:          '⚙️',
  generate:       '⚡',
  manage:         '📊',
  conflict:       '⚠️',
  'section-report':'📄',
  'teacher-report':'👤',
  'venue-report':  '🏫',
  print:          '🖨️',
  profile:        '👤',
  'academic-terms':'📅',
  curriculum:     '📚',
  teachers:       '👥',
  scheduling:     '⚡',
  reports:        '📊',
};

export default function SidebarNavItem({ label, href, icon, depth = 0 }) {
  const pathname = usePathname();

  // active if exact match or pathname starts with href (for nested routes)
  const isActive = pathname === href || pathname.startsWith(href + '/');

  return (
    <Link
      href={href}
      className={[
        styles.item,
        depth > 0 ? styles.child : styles.root,
        isActive ? styles.active : '',
      ].join(' ')}
    >
      {/* icon only shown at root depth */}
      {depth === 0 && icon && (
        <span className={styles.icon} aria-hidden="true">
          {ICONS[icon] ?? '•'}
        </span>
      )}
      {/* child items get a dot indicator */}
      {depth > 0 && (
        <span className={styles.dot} aria-hidden="true" />
      )}
      <span className={styles.label}>{label}</span>
      {isActive && depth === 0 && (
        <span className={styles.activeBar} aria-hidden="true" />
      )}
    </Link>
  );
}