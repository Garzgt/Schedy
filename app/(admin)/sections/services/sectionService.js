export const sectionService = {
  async getAll(filters = {}) {
    try {
      const params = new URLSearchParams();

      if (filters.term_id) params.append('term_id', filters.term_id);
      if (filters.program_id) params.append('program_id', filters.program_id);
      if (filters.year_level) params.append('year_level', filters.year_level);
      if (filters.status) params.append('status', filters.status);

      const url = `/api/sections${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await fetch(url);
      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to fetch sections');

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Section service error:', error);
      return { data: null, error: error.message };
    }
  },

  async create(sectionData) {
    try {
      const response = await fetch('/api/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sectionData)
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to create section');

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Section service error:', error);
      return { data: null, error: error.message };
    }
  },

  async update(id, sectionData) {
    try {
      const response = await fetch(`/api/sections/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sectionData)
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to update section');

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Section service error:', error);
      return { data: null, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`/api/sections/${id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to delete section');

      return { data: result, error: null };
    } catch (error) {
      console.error('Section service error:', error);
      return { data: null, error: error.message };
    }
  }
};