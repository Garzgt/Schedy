// app/(admin)/scheduling/manage/services/manageService.js

/**
 * Get schedule entries with filters
 */
export async function getScheduleEntries(filters) {
  try {
    const params = new URLSearchParams();

    if (filters.termId) params.append('term_id', filters.termId);
    if (filters.sectionId) params.append('section_id', filters.sectionId);
    if (filters.teacherId) params.append('teacher_id', filters.teacherId);
    if (filters.venueId) params.append('venue_id', filters.venueId);
    if (filters.day) params.append('day', filters.day);
    if (filters.programId) params.append('program_id', filters.programId);
    if (filters.yearLevel) params.append('year_level', filters.yearLevel);

    const res = await fetch(`/api/scheduling/entries?${params.toString()}`);
    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[manageService.getScheduleEntries]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Update a schedule entry
 */
export async function updateScheduleEntry(entryId, updates) {
  try {
    const res = await fetch(`/api/scheduling/entries/${entryId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });

    const json = await res.json();

    if (!res.ok) {
      return {
        data: null,
        error:
          json.user_message ||
          json.conflict_summary ||
          json.error ||
          'Failed to update schedule entry.',
        errorData: json,
        status: res.status,
      };
    }

    return {
      data: json.data,
      error: null,
      errorData: null,
      status: res.status,
    };
  } catch (error) {
    console.error('[manageService.updateScheduleEntry]', error);
    return {
      data: null,
      error: error.message,
      errorData: null,
      status: 0,
    };
  }
}

/**
 * Delete a schedule entry
 */
export async function deleteScheduleEntry(entryId) {
  try {
    const res = await fetch(`/api/scheduling/entries/${entryId}`, {
      method: 'DELETE',
    });

    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json.message,
      error: null,
    };
  } catch (error) {
    console.error('[manageService.deleteScheduleEntry]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Get filter options (terms, programs, sections, teachers, venues)
 * @param {string} termId - optional term filter for sections
 */
export async function getFilterOptions(termId = null) {
  try {
    const sectionUrl = termId
      ? `/api/sections?term_id=${termId}`
      : '/api/sections';

    const [termsRes, programsRes, sectionsRes, teachersRes, venuesRes] =
      await Promise.all([
        fetch('/api/academic-terms'),
        fetch('/api/programs'),
        fetch(sectionUrl),
        fetch('/api/teachers'),
        fetch('/api/venues'),
      ]);

    const [termsJson, programsJson, sectionsJson, teachersJson, venuesJson] =
      await Promise.all([
        termsRes.json(),
        programsRes.json(),
        sectionsRes.json(),
        teachersRes.json(),
        venuesRes.json(),
      ]);

    if (!termsRes.ok) throw new Error(termsJson.error);
    if (!programsRes.ok) throw new Error(programsJson.error);
    if (!sectionsRes.ok) throw new Error(sectionsJson.error);
    if (!teachersRes.ok) throw new Error(teachersJson.error);
    if (!venuesRes.ok) throw new Error(venuesJson.error);

    return {
      data: {
        terms: termsJson.data || [],
        programs: programsJson.data || [],
        sections: sectionsJson.data || [],
        teachers: teachersJson.data || [],
        venues: venuesJson.data || [],
      },
      error: null,
    };
  } catch (error) {
    console.error('[manageService.getFilterOptions]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Bulk delete schedule entries by scope
 * scope: whole_term | program | section | year_level
 */
export async function deleteScheduleEntriesByScope({
  term_id,
  scope,
  program_id,
  section_id,
  year_level,
}) {
  try {
    const params = new URLSearchParams();
    if (term_id) params.append('term_id', term_id);
    if (scope) params.append('scope', scope);
    if (program_id) params.append('program_id', program_id);
    if (section_id) params.append('section_id', section_id);
    if (year_level) params.append('year_level', year_level);

    const res = await fetch(`/api/scheduling/entries?${params.toString()}`, {
      method: 'DELETE',
    });

    const json = await res.json();

    if (!res.ok) throw new Error(json.error);

    return {
      data: json,
      error: null,
    };
  } catch (error) {
    console.error('[manageService.deleteScheduleEntriesByScope]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Get unscheduled manual subject blocks for a section
 */
export async function getManualSubjectBlocks({ termId, sectionId }) {
  try {
    const params = new URLSearchParams();
    if (termId) params.append('term_id', termId);
    if (sectionId) params.append('section_id', sectionId);

    const res = await fetch(`/api/scheduling/manual-subjects?${params.toString()}`);
    const json = await res.json();

    if (!res.ok) throw new Error(json.error || 'Failed to load manual subjects.');

    return {
      data: json.data,
      error: null,
    };
  } catch (error) {
    console.error('[manageService.getManualSubjectBlocks]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}

/**
 * Create a manual schedule entry from a dragged subject block
 */
export async function createManualScheduleEntry(payload) {
  try {
    const res = await fetch('/api/scheduling/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok) {
      return {
        data: null,
        error:
          json.user_message ||
          json.conflict_summary ||
          json.error ||
          'Failed to create schedule entry.',
        errorData: json,
        status: res.status,
      };
    }

    return {
      data: json.data,
      error: null,
      errorData: null,
      status: res.status,
    };
  } catch (error) {
    console.error('[manageService.createManualScheduleEntry]', error);
    return {
      data: null,
      error: error.message,
      errorData: null,
      status: 0,
    };
  }
}