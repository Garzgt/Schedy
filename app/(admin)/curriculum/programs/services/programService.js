export const programService = {
  async getAll() {
    try {
      const response = await fetch('/api/programs');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch programs');
      }

      return { data: result.data, error: null };
    } catch (error) {
      console.error('Program service error:', error);
      return { data: null, error: error.message };
    }
  }
};