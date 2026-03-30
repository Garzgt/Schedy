export const subjectService = {
  async getAll(filters = {}) {
    try {
      const params = new URLSearchParams();

      if (filters.curriculum_version_id) {
        params.append('curriculum_version_id', filters.curriculum_version_id);
      }
      if (filters.year_level) {
        params.append('year_level', filters.year_level);
      }
      if (filters.semester) {
        params.append('semester', filters.semester);
      }

      const url = `/api/subjects${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await fetch(url);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch subjects');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Subject service error:', error);
      return { data: null, error: error.message };
    }
  },

  async getById(id) {
    try {
      const response = await fetch(`/api/subjects/${id}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch subject');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Subject service error:', error);
      return { data: null, error: error.message };
    }
  },

  async create(subjectData) {
    try {
      const response = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subjectData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create subject');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Subject service error:', error);
      return { data: null, error: error.message };
    }
  },

  async update(id, subjectData) {
    try {
      const response = await fetch(`/api/subjects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subjectData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update subject');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Subject service error:', error);
      return { data: null, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`/api/subjects/${id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete subject');
      }

      return { data: result, error: null };
    } catch (error) {
      console.error('Subject service error:', error);
      return { data: null, error: error.message };
    }
  }
};