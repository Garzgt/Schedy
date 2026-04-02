// app/(admin)/scheduling/generate/services/generateService.js

/**
 * Trigger schedule generation
 *
 * @param {Object} config - {
 *   termId,
 *   scope,
 *   scopeTarget,
 *   regenerationMode,
 *   strategy
 * }
 * @returns {Object} - { data, error }
 */
export async function generateSchedule(config) {
  try {
    const res = await fetch('/api/scheduling/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to generate schedule.');
    }

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[generateService.generateSchedule]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}