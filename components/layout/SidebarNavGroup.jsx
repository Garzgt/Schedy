'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import SidebarNavItem from './SidebarNavItem';
import styles from './SidebarNavGroup.module.css';

const ICONS = {
  dashboard:      '⊞',
  'academic-terms':'📅',
  curriculum:     '📚',
  sections:       '👥',
  teachers:       '👥',
  venues:         '🏫',
  scheduling:     '⚡',
  reports:        '📊',
  profile:        '👤',
};

export default function SidebarNavGroup({ label, icon, children }) {
  const pathname = usePathname();

  // auto-expand if any child is active
  const isAnyChildActive = children.some(
    (c) => pathname === c.href || pathname.startsWith(c.href + '/')
  );

  const [expanded, setExpanded] = useState(isAnyChildActive);

  return (
    <div className={styles.group}>
      {/* group header button */}
      <button
        className={`${styles.groupBtn} ${isAnyChildActive ? styles.groupActive : ''}`}
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span className={styles.icon} aria-hidden="true">
          {ICONS[icon] ?? '•'}
        </span>
        <span className={styles.label}>{label}</span>
        <span
          className={`${styles.chevron} ${expanded ? styles.chevronOpen : ''}`}
          aria-hidden="true"
        >
          ›
        </span>
      </button>

      {/* child items */}
      {expanded && (
        <div className={`${styles.children} animate-slide-down`}>
          {children.map((child) => (
            <SidebarNavItem
              key={child.href}
              label={child.label}
              href={child.href}
              icon={child.icon}
              depth={1}
            />
          ))}
        </div>
      )}
    </div>
  );
}