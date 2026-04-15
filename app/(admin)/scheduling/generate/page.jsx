// app/(admin)/scheduling/generate/page.jsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/shared/PageHeader';
import GeneratePanel from './components/GeneratePanel';
import GenerationProgress from './components/GenerationProgress';
import GenerationSummary from './components/GenerationSummary';
import Button from '@/components/ui/Button';
import { ToastContainer } from '@/components/ui/Toast';
import { FiArrowLeft, FiCheckCircle } from 'react-icons/fi';
import { generateSchedule } from './services/generateService';
import styles from './page.module.css';

export default function GenerateSchedulePage() {
  const router = useRouter();

  const [config, setConfig] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | generating | success | error
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    // Load config from sessionStorage
    const stored = sessionStorage.getItem('scheduleConfig');
    if (stored) {
      try {
        setConfig(JSON.parse(stored));
      } catch (err) {
        console.error('[Generate] Failed to parse config:', err);
        addToast('Invalid configuration. Please go back to setup.', 'error');
      }
    } else {
      addToast('No configuration found. Redirecting to setup...', 'error');
      setTimeout(() => router.push('/scheduling/setup'), 2000);
    }
  }, [router, addToast]);

  const executeGeneration = async (generationConfig, successMessage = 'Schedule generated successfully!') => {
    if (!generationConfig) return;

    try {
      setStatus('generating');
      setProgress(0);
      setError(null);

      // Simulate progress animation
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 300);

      const { data, error: genError } = await generateSchedule(generationConfig);

      clearInterval(progressInterval);

      if (genError) {
        setStatus('error');
        setError(genError);
        setProgress(0);
        addToast('Schedule generation failed.', 'error');
        return;
      }

      setProgress(100);
      setResult(data);
      setStatus('success');
      addToast(successMessage, 'success');

      // Clear config from sessionStorage
      sessionStorage.removeItem('scheduleConfig');

    } catch (err) {
      console.error('[Generate] Error:', err);
      setStatus('error');
      setError(err.message);
      setProgress(0);
      addToast('An unexpected error occurred.', 'error');
    }
  };

  const handleGenerate = async () => {
    await executeGeneration(config);
  };

  const handleRetryWithReplaceSection = async () => {
    if (!config) return;

    const retryConfig = {
      ...config,
      regenerationMode: 'replace_section',
    };

    setConfig(retryConfig);
    await executeGeneration(
      retryConfig,
      'Re-generated with Replace Section mode.'
    );
  };

  const handleBackToSetup = () => {
    router.push('/scheduling/setup');
  };

  const handleViewSchedules = () => {
    router.push('/scheduling/manage');
  };

  const handleViewConflicts = () => {
    router.push('/scheduling/conflicts');
  };

  if (!config) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Generate Schedule"
          subtitle="Loading configuration..."
        />
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Generate Schedule"
        subtitle="Run the scheduling engine"
        actions={
          status === 'idle' && (
            <Button
              variant="ghost"
              onClick={handleBackToSetup}
              icon={<FiArrowLeft />}
            >
              Back to Setup
            </Button>
          )
        }
      />

      <div className={styles.container}>
        {status === 'idle' && (
          <GeneratePanel config={config} onGenerate={handleGenerate} />
        )}

        {status === 'generating' && <GenerationProgress progress={progress} />}

        {status === 'success' && result && (
          <GenerationSummary
            config={config}
            result={result}
            onViewSchedules={handleViewSchedules}
            onViewConflicts={handleViewConflicts}
            onRetryWithReplaceSection={handleRetryWithReplaceSection}
            onBackToSetup={handleBackToSetup}
          />
        )}

        {status === 'error' && (
          <div className={styles.errorBox}>
            <div className={styles.errorIcon}>✕</div>
            <h3 className={styles.errorTitle}>Generation Failed</h3>
            <p className={styles.errorMessage}>{error || 'Unknown error'}</p>
            <Button variant="primary" onClick={handleBackToSetup}>
              Back to Setup
            </Button>
          </div>
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}