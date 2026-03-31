/**
 * Availability Service
 * Handles all teacher availability API calls
 */

/**
 * Fetch all availability records with optional filters
 * @param {Object} filters - { teacher_id, search, department }
 */
export async function getAvailability(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.teacher_id) params.append('teacher_id', filters.teacher_id);
    if (filters.search) params.append('search', filters.search);
    if (filters.department) params.append('department', filters.department);

    const queryString = params.toString();
    const url = `/api/teachers/availability${queryString ? `?${queryString}` : ''}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to fetch availability.');
    return { data: json.data, error: null };
  } catch (error) {
    console.error('[availabilityService.getAvailability]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new availability record
 */
export async function createAvailability(availabilityData) {
  try {
    const res = await fetch('/api/teachers/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(availabilityData)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create availability.');
    return { data: json.data, error: null };
  } catch (error) {
    console.error('[availabilityService.createAvailability]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Bulk create availability for multiple days at once
 * @param {Object} bulkData - { teacher_id, days: [], start_time, end_time }
 */
export async function bulkCreateAvailability(bulkData) {
  try {
    const res = await fetch('/api/teachers/availability/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bulkData)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to bulk create availability.');
    return { data: json.data, message: json.message, count: json.count, error: null };
  } catch (error) {
    console.error('[availabilityService.bulkCreateAvailability]', error);
    return { data: null, message: null, count: 0, error: error.message };
  }
}

/**
 * Update an availability record
 */
export async function updateAvailability(id, availabilityData) {
  try {
    const res = await fetch(`/api/teachers/availability/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(availabilityData)
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update availability.');
    return { data: json.data, error: null };
  } catch (error) {
    console.error('[availabilityService.updateAvailability]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Delete an availability record
 */
export async function deleteAvailability(id) {
  try {
    const res = await fetch(`/api/teachers/availability/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to delete availability.');
    return { data: json.message, error: null };
  } catch (error) {
    console.error('[availabilityService.deleteAvailability]', error);
    return { data: null, error: error.message };
  }
}