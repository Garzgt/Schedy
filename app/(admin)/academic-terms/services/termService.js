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