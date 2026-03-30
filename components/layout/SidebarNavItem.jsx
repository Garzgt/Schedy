'use client';

import Link from 'next/link';
import styles from './SidebarNavItem.module.css';

export default function SidebarNavItem({ item, pathname, isChild = false, onNavigate }) {
  const isActive =
    pathname === item.href ||
    (item.href !== '/dashboard' && pathname.startsWith(item.href));

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`${styles.item} ${isActive ? styles.active : ''} ${isChild ? styles.child : ''}`}
    >
      {!isChild && item.icon && (
        <span className={styles.icon}>{item.icon}</span>
      )}
      {isChild && <span className={styles.childDot} />}
      <span className={styles.label}>{item.label}</span>
      {isActive && !isChild && <span className={styles.activeBar} />}
    </Link>
  );
}