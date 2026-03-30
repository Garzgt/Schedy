'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { navigation } from '@/config/navigation';
import { siteConfig } from '@/config/site';
import { logoutAdmin } from '@/app/(auth)/login/services/authService';
import SidebarNavItem from './SidebarNavItem';
import SidebarNavGroup from './SidebarNavGroup';
import styles from './AdminSidebar.module.css';

export default function AdminSidebar({ onClose }) {
  const router = useRouter();

  async function handleLogout() {
    try {
      await logoutAdmin();
      router.push('/login');
    } catch {
      router.push('/login');
    }
  }

  return (
    <aside className={styles.sidebar}>
      {/* ── Brand ── */}
      <div className={styles.brand}>
        <Link href="/dashboard" className={styles.brandLink}>
          <div className={styles.logoMark} aria-hidden="true">S</div>
          <div className={styles.brandText}>
            <span className={styles.appName}>{siteConfig.name}</span>
            <span className={styles.campusName}>{siteConfig.campus}</span>
          </div>
        </Link>
        {/* mobile close button */}
        {onClose && (
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close sidebar">
            ✕
          </button>
        )}
      </div>

      {/* ── Nav ── */}
      <nav className={styles.nav} aria-label="Admin navigation">
        <ul className={styles.navList} role="list">
          {navigation.map((item) => (
            <li key={item.label}>
              {item.children ? (
                <SidebarNavGroup
                  label={item.label}
                  icon={item.icon}
                  children={item.children}
                />
              ) : (
                <SidebarNavItem
                  label={item.label}
                  href={item.href}
                  icon={item.icon}
                  depth={0}
                />
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* ── Logout ── */}
      <div className={styles.footer}>
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <span aria-hidden="true">⏻</span>
          Logout
        </button>
      </div>
    </aside>
  );
}