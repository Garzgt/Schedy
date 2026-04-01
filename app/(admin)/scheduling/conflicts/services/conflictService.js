// app/(admin)/scheduling/conflicts/services/conflictService.js

/**
 * Get conflicts with filters
 *
 * @param {Object} filters - {
 *   termId,
 *   isResolved,
 *   conflictType
 * }
 * @returns {Object} - { data, error }
 */
export async function getConflicts(filters) {
  try {
    const params = new URLSearchParams();

    if (filters.termId) params.append('term_id', filters.termId);
    if (filters.isResolved !== '') params.append('is_resolved', filters.isResolved);
    if (filters.conflictType) params.append('conflict_type', filters.conflictType);

    const res = await fetch(`/api/scheduling/conflicts?${params.toString()}`);
    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[conflictService.getConflicts]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Mark a conflict as resolved
 *
 * @param {string} conflictId
 * @returns {Object} - { data, error }
 */
export async function markConflictResolved(conflictId) {
  try {
    const res = await fetch(`/api/scheduling/conflicts/${conflictId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_resolved: true }),
    });

    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[conflictService.markConflictResolved]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Get active terms
 *
 * @returns {Object} - { data, error }
 */
export async function getActiveTerms() {
  try {
    const res = await fetch('/api/academic-terms');
    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[conflictService.getActiveTerms]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}