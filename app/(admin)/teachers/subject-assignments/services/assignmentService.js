/**
 * Assignment Service
 * Handles all teacher subject assignment API calls
 */

/**
 * Fetch all assignments with optional filters
 */
export async function getAssignments(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.term_id) params.append('term_id', filters.term_id);
    if (filters.teacher_id) params.append('teacher_id', filters.teacher_id);
    if (filters.program_scope) params.append('program_scope', filters.program_scope);

    const queryString = params.toString();
    const url = `/api/teachers/assignments${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to fetch assignments.');
    return { data: json.data, error: null };
  } catch (error) {
    console.error('[assignmentService.getAssignments]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new assignment
 */
export async function createAssignment(assignmentData) {
  try {
    const res = await fetch('/api/teachers/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(assignmentData)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create assignment.');
    return { data: json.data, error: null };
  } catch (error) {
    console.error('[assignmentService.createAssignment]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Delete an assignment
 */
export async function deleteAssignment(id) {
  try {
    const res = await fetch(`/api/teachers/assignments/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete assignment.');
    return { data: json.message, error: null };
  } catch (error) {
    console.error('[assignmentService.deleteAssignment]', error);
    return { data: null, error: error.message };
  }
}