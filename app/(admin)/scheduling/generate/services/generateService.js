// app/(admin)/scheduling/generate/services/generateService.js

/**
 * Trigger schedule generation
 *
 * @param {Object} config - {
 *   termId,
 *   scope,
 *   scopeTarget,
 *   regenerationMode,
 *   strategy,
 *   variationIteration
 * }
 * @param {Object} options - {
 *   signal: AbortSignal
 * }
 * @returns {Object} - { data, error }
 */
export async function generateSchedule(config, options = {}) {
  const { signal } = options;

  try {
    const res = await fetch('/api/scheduling/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
      signal,
    });

    const json = await res.json();

    if (!res.ok) {
      if (json?.cancelled) {
        return {
          data: null,
          error: null,
          aborted: true,
          cancelled: true,
        };
      }

      throw new Error(json.error || 'Failed to generate schedule.');
    }

    return {
      data: json.data,
      error: null,
      aborted: false,
    };
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        data: null,
        error: null,
        aborted: true,
      };
    }

    console.error('[generateService.generateSchedule]', error);
    return {
      data: null,
      error: error.message,
      aborted: false,
    };
  }
}

/**
 * Request backend cancellation for a running generation job.
 *
 * @param {string} generationRunId
 * @returns {Object} - { success, error }
 */
export async function cancelScheduleGeneration(generationRunId) {
  const runId = String(generationRunId || '').trim();
  if (!runId) {
    return {
      success: false,
      error: 'generationRunId is required.',
    };
  }

  try {
    const res = await fetch('/api/scheduling/generate/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generationRunId: runId }),
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(json.error || 'Failed to request cancellation.');
    }

    return {
      success: true,
      error: null,
      data: json,
    };
  } catch (error) {
    console.error('[generateService.cancelScheduleGeneration]', error);
    return {
      success: false,
      error: error.message,
      data: null,
    };
  }
}