export const versionService = {
  async getAll() {
    try {
      const response = await fetch('/api/curriculum-versions');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch curriculum versions');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Version service error:', error);
      return { data: null, error: error.message };
    }
  },

  async getById(id) {
    try {
      const response = await fetch(`/api/curriculum-versions/${id}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch curriculum version');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Version service error:', error);
      return { data: null, error: error.message };
    }
  },

  async create(versionData) {
    try {
      const response = await fetch('/api/curriculum-versions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(versionData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create curriculum version');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Version service error:', error);
      return { data: null, error: error.message };
    }
  },

  async update(id, versionData) {
    try {
      const response = await fetch(`/api/curriculum-versions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(versionData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update curriculum version');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Version service error:', error);
      return { data: null, error: error.message };
    }
  },

async delete(id, force = false) {
  try {
    const url = `/api/curriculum-versions/${id}${force ? '?force=true' : ''}`;
    
    const response = await fetch(url, {
      method: 'DELETE'
    });

    const result = await response.json();

    if (!response.ok) {
      // If conflict, return subject count too
      if (response.status === 409 && result.subjectCount) {
        throw new Error(result.error);
      }
      throw new Error(result.error || 'Failed to delete curriculum version');
    }

    return { data: result, error: null };
  } catch (error) {
    console.error('Version service error:', error);
    return { data: null, error: error.message };
  }
}
};