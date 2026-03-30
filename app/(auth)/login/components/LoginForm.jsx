'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { loginAdmin } from '../services/authService';
import { useToast } from '@/hooks/useToast';
import { ToastContainer } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { validators } from '@/utils/validation';
import styles from './LoginForm.module.css';

export default function LoginForm() {
  const router = useRouter();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { toasts, toast, dismissToast } = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  }

  function validate() {
    const errs = {};
    errs.email    = validators.required(form.email, 'Email') || validators.email(form.email);
    errs.password = validators.required(form.password, 'Password') || validators.minLength(form.password, 6, 'Password');
    Object.keys(errs).forEach((k) => { if (!errs[k]) delete errs[k]; });
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);

    try {
      if (!executeRecaptcha) {
        toast.error('reCAPTCHA not loaded. Please refresh the page.');
        setLoading(false);
        return;
      }

      const recaptchaToken = await executeRecaptcha('login');

      const verifyRes = await fetch('/api/auth/verify-recaptcha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: recaptchaToken }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyData.success) {
        toast.error('reCAPTCHA verification failed. Please try again.');
        setLoading(false);
        return;
      }

      await loginAdmin(form.email, form.password, rememberMe);

      if (typeof window !== 'undefined') {
        localStorage.setItem('schedy_remember_me', rememberMe ? 'true' : 'false');
      }

      router.push('/dashboard');

    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Login failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <Input
          label="Email Address"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          required
          autoComplete="email"
          placeholder="admin@schedy.psu.edu"
        />

        <div className={styles.passwordWrapper}>
          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={handleChange}
            error={errors.password}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
          <button
            type="button"
            className={styles.togglePassword}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? '👁️' : '👁️‍🗨️'}
          </button>
        </div>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className={styles.checkbox}
          />
          <span>Remember me for 30 days</span>
        </label>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </Button>

        <p className={styles.recaptchaNotice}>
          Protected by reCAPTCHA ·{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Privacy
          </a>{' '}
          ·{' '}
          <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
            Terms
          </a>
        </p>
      </form>
    </>
  );
}