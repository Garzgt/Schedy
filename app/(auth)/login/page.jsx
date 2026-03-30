'use client';

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import LoginForm from './components/LoginForm';
import styles from './page.module.css';
import { siteConfig } from '@/config/site';

export default function LoginPage() {
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  return (
    <GoogleReCaptchaProvider reCaptchaKey={siteKey}>
      <main className={styles.main}>
        <div className={styles.card}>
          <div className={styles.brand}>
            <div className={styles.logoMark}>
              <img
                src="/images/psu-logo.png"
                alt="PSU Sto. Tomas Logo"
                className={styles.logoImg}
              />
            </div>
            <div>
              <h1 className={styles.appName}>{siteConfig.name}</h1>
              <p className={styles.campus}>{siteConfig.campus}</p>
            </div>
          </div>

          <div className={styles.heading}>
            <h2 className={styles.title}>Admin Sign In</h2>
            <p className={styles.subtitle}>
              Enter your credentials to access the scheduling system.
            </p>
          </div>

          <LoginForm />

          <p className={styles.footer}>
            {siteConfig.institution} &mdash; {siteConfig.campus}
          </p>
        </div>
      </main>
    </GoogleReCaptchaProvider>
  );
}