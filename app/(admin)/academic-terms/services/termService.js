export async function getTerms() {
  try {
    const res = await fetch('/api/academic-terms', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to fetch academic terms.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[termService.getTerms]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get term with reference counts for delete confirmation
 */
export async function getTermWithReferences(id) {
  try {
    const res = await fetch(`/api/academic-terms/${id}?check_refs=true`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to fetch term references.');
    }

    return { data: json.data, references: json.references, error: null };
  } catch (error) {
    console.error('[termService.getTermWithReferences]', error);
    return { data: null, references: null, error: error.message };
  }
}

export async function createTerm(payload) {
  try {
    const res = await fetch('/api/academic-terms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to create academic term.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[termService.createTerm]', error);
    return { data: null, error: error.message };
  }
}

export async function updateTerm(id, payload) {
  try {
    const res = await fetch(`/api/academic-terms/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to update academic term.');
    }

    return { data: json.data, error: null };
  } catch (error) {
    console.error('[termService.updateTerm]', error);
    return { data: null, error: error.message };
  }
}

/**
 * Normal delete (only works if no references)
 */
export async function deleteTerm(id) {
  try {
    const res = await fetch(`/api/academic-terms/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to delete academic term.');
    }

    return { error: null };
  } catch (error) {
    console.error('[termService.deleteTerm]', error);
    return { error: error.message };
  }
}

/**
 * Force delete with admin password verification
 * Deletes term and ALL related records
 */
export async function forceDeleteTerm(id, password) {
  try {
    const params = new URLSearchParams();
    params.append('force', 'true');
    params.append('password', password);

    const res = await fetch(`/api/academic-terms/${id}?${params.toString()}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });

    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error || 'Failed to force delete academic term.');
    }

    return { message: json.message, error: null };
  } catch (error) {
    console.error('[termService.forceDeleteTerm]', error);
    return { message: null, error: error.message };
  }
}