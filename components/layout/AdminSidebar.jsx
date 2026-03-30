'use client';

import { usePathname, useRouter } from 'next/navigation';
import styles from './AdminSidebar.module.css';
import SidebarNavGroup from './SidebarNavGroup';
import SidebarNavItem from './SidebarNavItem';
import { navigation } from '@/config/navigation';
import { logoutAdmin } from '@/app/(auth)/login/services/authService';

export default function AdminSidebar({ isOpen, onClose }) {
    const pathname = usePathname();
    const router = useRouter();

    const handleLogout = async () => {
        try {
            await logoutAdmin();
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            router.replace('/login');
        }
    };

    return (
        <>
            {/* Overlay */}
            <div
                className={`${styles.overlay} ${isOpen ? styles.overlayVisible : ''}`}
                onClick={onClose}
                aria-hidden="true"
            />

            <aside className={`${styles.sidebar} ${isOpen ? styles.open : ''}`}>

                {/* Brand */}
                <div className={styles.brand}>
                    <div className={styles.brandLogo}>
                        <img
                            src="/images/psu-logo.png"
                            alt="PSU Logo"
                            className={styles.brandLogoImg}
                        />
                    </div>
                    <div className={styles.brandInfo}>
                        <span className={styles.brandName}>Schedy</span>
                        <span className={styles.brandSub}>Sto. Tomas Campus</span>
                    </div>
                    <button
                        className={styles.closeBtn}
                        onClick={onClose}
                        aria-label="Close sidebar"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                            stroke="currentColor" strokeWidth="2"
                            strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Divider */}
                <div className={styles.divider} />

                {/* Navigation */}
                <nav className={styles.nav}>
                    {navigation.map((item) => {
                        if (item.children) {
                            return (
                                <SidebarNavGroup
                                    key={item.key}
                                    item={item}
                                    pathname={pathname}
                                    onNavigate={onClose}
                                />
                            );
                        }
                        return (
                            <SidebarNavItem
                                key={item.key}
                                item={item}
                                pathname={pathname}
                                onNavigate={onClose}
                            />
                        );
                    })}
                </nav>

                {/* Footer / Logout */}
                <div className={styles.footer}>
                    <div className={styles.divider} />
                    <button
                        className={styles.logoutBtn}
                        onClick={handleLogout}
                    >
                        <span className={styles.logoutIcon}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                                stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                        </span>
                        <span className={styles.logoutLabel}>Logout</span>
                    </button>
                    <p className={styles.footerText}>SCHEDY v1.0</p>
                </div>

            </aside>
        </>
    );
}