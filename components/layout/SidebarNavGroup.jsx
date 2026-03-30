'use client';

import { useState, useEffect } from 'react';
import styles from './SidebarNavGroup.module.css';
import SidebarNavItem from './SidebarNavItem';

export default function SidebarNavGroup({ item, pathname, onNavigate }) {
  const isAnyChildActive = item.children?.some(
    (child) => pathname === child.href || pathname.startsWith(child.href)
  );

  const [isOpen, setIsOpen] = useState(isAnyChildActive);

  useEffect(() => {
    if (isAnyChildActive) setIsOpen(true);
  }, [isAnyChildActive]);

  return (
    <div className={styles.group}>
      <button
        className={`${styles.trigger} ${isAnyChildActive ? styles.active : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        {item.icon && (
          <span className={styles.icon}>{item.icon}</span>
        )}
        <span className={styles.label}>{item.label}</span>
        <svg
          className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
          width="14" height="14" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      {isOpen && (
        <div className={styles.children}>
          {item.children.map((child) => (
            <SidebarNavItem
              key={child.key}
              item={child}
              pathname={pathname}
              isChild
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}