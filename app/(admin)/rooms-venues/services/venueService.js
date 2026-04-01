export const venueService = {
  async getAll(filters = {}) {
    try {
      const params = new URLSearchParams();

      if (filters.venue_type) params.append('venue_type', filters.venue_type);
      if (filters.status) params.append('status', filters.status);
      if (filters.search) params.append('search', filters.search);

      const url = `/api/venues?${params.toString()}`;
      const response = await fetch(url);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch venues');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('[venueService.getAll] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async getById(id) {
    try {
      const response = await fetch(`/api/venues/${id}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch venue');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('[venueService.getById] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async create(venueData) {
    try {
      const response = await fetch('/api/venues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(venueData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create venue');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('[venueService.create] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async update(id, venueData) {
    try {
      const response = await fetch(`/api/venues/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(venueData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update venue');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('[venueService.update] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async delete(id) {
    try {
      const response = await fetch(`/api/venues/${id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to delete venue');
      }

      return { data: result, error: null };
    } catch (error) {
      console.error('[venueService.delete] Error:', error);
      return { data: null, error: error.message };
    }
  }
};