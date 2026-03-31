/**
 * Teacher Service
 * Handles all teacher-related API calls
 */

/**
 * Fetch all teachers with optional filters
 */
export async function getTeachers(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.employment_type) params.append('employment_type', filters.employment_type);

    const queryString = params.toString();
    const url = `/api/teachers${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to fetch teachers.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[teacherService.getTeachers]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Fetch a single teacher by ID
 */
export async function getTeacher(id) {
  try {
    const res = await fetch(`/api/teachers/${id}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to fetch teacher.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[teacherService.getTeacher]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new teacher
 */
export async function createTeacher(teacherData) {
  try {
    const res = await fetch('/api/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData)
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to create teacher.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[teacherService.createTeacher]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update a teacher
 */
export async function updateTeacher(id, teacherData) {
  try {
    const res = await fetch(`/api/teachers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData)
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to update teacher.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[teacherService.updateTeacher]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Delete a teacher
 */
export async function deleteTeacher(id) {
  try {
    const res = await fetch(`/api/teachers/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to delete teacher.');
    }

    return { data: json.message, error: null };
  } catch (error) {
    console.error('[teacherService.deleteTeacher]', error);
    return { data: null, error: error.message };
  }
}