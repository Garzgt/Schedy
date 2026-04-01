// app/(admin)/scheduling/setup/services/setupService.js

/**
 * Fetch active term with programs and sections
 */
export async function getActiveTermWithData() {
  try {
    // Fetch active term
    const termRes = await fetch('/api/academic-terms?status=active');
    const termJson = await termRes.json();

    if (!termRes.ok) throw new Error(termJson.error);

    const activeTerm = termJson.data?.[0] || null;

    if (!activeTerm) {
      return {
        data: { term: null, programs: [], sections: [] },
        error: null,
      };
    }

    // Fetch programs
    const programsRes = await fetch('/api/programs');
    const programsJson = await programsRes.json();

    if (!programsRes.ok) throw new Error(programsJson.error);

    // Fetch sections for active term
    const sectionsRes = await fetch(`/api/sections?term_id=${activeTerm.id}`);
    const sectionsJson = await sectionsRes.json();

    if (!sectionsRes.ok) throw new Error(sectionsJson.error);

    return {
      data: {
        term: activeTerm,
        programs: programsJson.data || [],
        sections: sectionsJson.data || [],
      },
      error: null,
    };
  } catch (error) {
    console.error('[setupService.getActiveTermWithData]', error);
    return {
      data: null,
      error: error.message,
    };
  }
}