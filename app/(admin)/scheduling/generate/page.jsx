// app/(admin)/scheduling/generate/page.jsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/shared/PageHeader';
import GeneratePanel from './components/GeneratePanel';
import GenerationProgress from './components/GenerationProgress';
import GenerationSummary from './components/GenerationSummary';
import Button from '@/components/ui/Button';
import { ToastContainer } from '@/components/ui/Toast';
import { FiArrowLeft } from 'react-icons/fi';
import {
  generateSchedule,
  cancelScheduleGeneration,
} from './services/generateService';
import styles from './page.module.css';

export default function GenerateSchedulePage() {
  const router = useRouter();

  const [config, setConfig] = useState(() => {
    if (typeof window === 'undefined') return null;

    const stored = sessionStorage.getItem('scheduleConfig');
    if (!stored) return null;

    try {
      return JSON.parse(stored);
    } catch (err) {
      console.error('[Generate] Failed to parse config:', err);
      return null;
    }
  });
  const [configLoadIssue] = useState(() => {
    if (typeof window === 'undefined') return null;

    const stored = sessionStorage.getItem('scheduleConfig');
    if (!stored) return 'missing';

    try {
      JSON.parse(stored);
      return null;
    } catch {
      return 'invalid';
    }
  });
  const [status, setStatus] = useState('idle'); // idle | generating | success | error
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isStopping, setIsStopping] = useState(false);
  const [toasts, setToasts] = useState([]);
  const activeRequestControllerRef = useRef(null);
  const activeGenerationRunIdRef = useRef(null);
  const stopRequestedRef = useRef(false);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (config) return undefined;

    if (configLoadIssue === 'invalid') {
      const toastTimer = setTimeout(() => {
        addToast('Invalid configuration. Please go back to setup.', 'error');
      }, 0);

      return () => clearTimeout(toastTimer);
    }

    const toastTimer = setTimeout(() => {
      addToast('No configuration found. Redirecting to setup...', 'error');
    }, 0);
    const redirectTimer = setTimeout(() => router.push('/scheduling/setup'), 2000);

    return () => {
      clearTimeout(toastTimer);
      clearTimeout(redirectTimer);
    };
  }, [config, configLoadIssue, router, addToast]);

  useEffect(() => {
    return () => {
      if (activeGenerationRunIdRef.current) {
        void cancelScheduleGeneration(activeGenerationRunIdRef.current);
        activeGenerationRunIdRef.current = null;
      }

      if (activeRequestControllerRef.current) {
        activeRequestControllerRef.current.abort();
        activeRequestControllerRef.current = null;
      }
    };
  }, []);

  const createGenerationRunId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const hasGenerationIssues = (generationResult) => {
    if (!generationResult) return false;

    return (
      Number(generationResult.total_conflicts_detected || 0) > 0 ||
      Number(generationResult.total_unassigned || 0) > 0
    );
  };

  const shouldAutoRetryWithReplaceSection = (generationConfig, generationResult) => {
    if (!generationConfig || !generationResult) return false;
    if (generationConfig.regenerationMode !== 'generate_unscheduled') return false;
    if (generationConfig.scope === 'whole_term') return false;

    return hasGenerationIssues(generationResult);
  };

  const isWholeTermFullRegeneration = (generationConfig) =>
    generationConfig?.scope === 'whole_term' &&
    generationConfig?.regenerationMode === 'full_regeneration';

  const handleStopGeneration = useCallback(async () => {
    if (status !== 'generating' || isStopping) {
      return;
    }

    const activeRunId = activeGenerationRunIdRef.current;

    stopRequestedRef.current = true;
    setIsStopping(true);

    let cancellationConfirmed = !activeRunId;
    let cancellationError = null;

    if (activeRunId) {
      const { success, error: cancelError } = await cancelScheduleGeneration(activeRunId);
      cancellationConfirmed = Boolean(success);
      cancellationError = cancelError || null;
    }

    if (activeRequestControllerRef.current) {
      activeRequestControllerRef.current.abort();
      activeRequestControllerRef.current = null;
    }

    setStatus('idle');
    setProgress(0);
    setError(null);

    if (cancellationConfirmed) {
      addToast('Generation stop confirmed.', 'warning');
    } else {
      addToast(
        cancellationError
          ? `Stop requested locally, but server did not confirm cancel: ${cancellationError}`
          : 'Stop requested locally, but server did not confirm cancel.',
        'warning'
      );
    }

    setIsStopping(false);
  }, [addToast, isStopping, status]);

  const executeGeneration = async (
    generationConfig,
    {
      successMessage = 'Schedule generated successfully!',
      autoRetryWithReplaceSection = false,
    } = {}
  ) => {
    if (!generationConfig) return;

    try {
      const generationRunId = createGenerationRunId();
      activeGenerationRunIdRef.current = generationRunId;

      stopRequestedRef.current = false;
      setIsStopping(false);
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

      const runGenerationRequest = async (requestConfig) => {
        const controller = new AbortController();
        activeRequestControllerRef.current = controller;

        const requestPayload = {
          ...requestConfig,
          generationRunId,
        };

        const response = await generateSchedule(requestPayload, {
          signal: controller.signal,
        });

        if (activeRequestControllerRef.current === controller) {
          activeRequestControllerRef.current = null;
        }

        return response;
      };

      if (stopRequestedRef.current) {
        clearInterval(progressInterval);
        return;
      }

      const {
        data,
        error: genError,
        aborted: generationAborted,
      } = await runGenerationRequest(generationConfig);

      clearInterval(progressInterval);

      if (generationAborted || stopRequestedRef.current) {
        if (!stopRequestedRef.current) {
          setStatus('idle');
          setProgress(0);
          setError(null);
          addToast('Generation cancelled.', 'warning');
        }
        return;
      }

      if (genError) {
        setStatus('error');
        setError(genError);
        setProgress(0);
        addToast('Schedule generation failed.', 'error');
        return;
      }

      let finalData = data;
      let autoRetryApplied = false;
      let autoRetryAttempted = false;

      if (
        autoRetryWithReplaceSection &&
        shouldAutoRetryWithReplaceSection(generationConfig, data)
      ) {
        autoRetryAttempted = true;
        addToast(
          'Issues detected. Retrying with Replace Section automatically...',
          'info'
        );

        const retryConfig = {
          ...generationConfig,
          regenerationMode: 'replace_section',
          executionProfile: 'fast_auto_retry',
        };

        if (stopRequestedRef.current) {
          return;
        }

        setProgress((prev) => Math.max(prev, 95));

        const {
          data: retryData,
          error: retryError,
          aborted: retryAborted,
        } = await runGenerationRequest(retryConfig);

        if (retryAborted || stopRequestedRef.current) {
          if (!stopRequestedRef.current) {
            setStatus('idle');
            setProgress(0);
            setError(null);
            addToast('Generation cancelled.', 'warning');
          }
          return;
        }

        if (retryError) {
          addToast(
            'Auto retry with Replace Section failed. Showing initial result.',
            'warning'
          );
        } else {
          finalData = retryData;
          autoRetryApplied = true;
          setConfig((prev) => ({
            ...prev,
            regenerationMode: 'replace_section',
          }));
        }
      }

      setProgress(100);
      setResult({
        ...finalData,
        auto_retry_with_replace_section: autoRetryApplied,
        auto_retry_attempted: autoRetryAttempted,
        initial_regeneration_mode: generationConfig.regenerationMode,
      });
      setStatus('success');

      if (autoRetryApplied) {
        addToast(
          hasGenerationIssues(finalData)
            ? 'Auto retry completed with remaining issues.'
            : 'Auto retry with Replace Section resolved scoped issues.',
          hasGenerationIssues(finalData) ? 'warning' : 'success'
        );
      } else {
        addToast(
          successMessage,
          autoRetryAttempted && hasGenerationIssues(finalData) ? 'warning' : 'success'
        );
      }

      // Clear config from sessionStorage
      sessionStorage.removeItem('scheduleConfig');

    } catch (err) {
      if (stopRequestedRef.current) {
        return;
      }

      console.error('[Generate] Error:', err);
      setStatus('error');
      setError(err.message);
      setProgress(0);
      addToast('An unexpected error occurred.', 'error');
    } finally {
      activeRequestControllerRef.current = null;
      activeGenerationRunIdRef.current = null;
      stopRequestedRef.current = false;
      setIsStopping(false);
    }
  };

  const handleGenerate = async () => {
    const initialConfig = {
      ...config,
      variationIteration: 0,
    };

    setConfig(initialConfig);

    await executeGeneration(initialConfig, {
      successMessage: 'Schedule generated successfully!',
      autoRetryWithReplaceSection: true,
    });
  };

  const handleRetryWithReplaceSection = async () => {
    if (!config) return;

    const retryConfig = {
      ...config,
      regenerationMode: 'replace_section',
      executionProfile: 'standard',
    };

    setConfig(retryConfig);
    await executeGeneration(retryConfig, {
      successMessage: 'Re-generated with Replace Section mode.',
      autoRetryWithReplaceSection: false,
    });
  };

  const handleRerollAlternative = async () => {
    if (!config) return;

    if (!isWholeTermFullRegeneration(config)) {
      addToast(
        'Reroll is available for Whole Term + Full Regeneration only.',
        'warning'
      );
      return;
    }

    const currentIteration = Number(result?.variation_iteration_used || 0);
    const nextIteration = Math.max(currentIteration, 0) + 1;

    const rerollConfig = {
      ...config,
      variationIteration: nextIteration,
      executionProfile: 'standard',
    };

    setConfig(rerollConfig);
    addToast(`Generating reroll alternative #${nextIteration}...`, 'info');

    await executeGeneration(rerollConfig, {
      successMessage: `Alternative schedule #${nextIteration} generated.`,
      autoRetryWithReplaceSection: false,
    });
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

        {status === 'generating' && (
          <GenerationProgress
            progress={progress}
            onStop={handleStopGeneration}
            isStopping={isStopping}
          />
        )}

        {status === 'success' && result && (
          <GenerationSummary
            config={config}
            result={result}
            onViewSchedules={handleViewSchedules}
            onViewConflicts={handleViewConflicts}
            onRetryWithReplaceSection={handleRetryWithReplaceSection}
            onRerollAlternative={handleRerollAlternative}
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