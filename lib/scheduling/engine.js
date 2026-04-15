// lib/scheduling/engine.js
// ============================================================
// SCHEDULING ENGINE - MAIN ORCHESTRATOR
// PSU Sto. Tomas Campus
// Generates class schedules based on scope and mode
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { resolvePattern, cleanBlueprints } from './patternResolver.js';
import {
  checkAllConflicts,
  summarizeConflicts,
  CONFLICT_TYPES,
} from './conflictChecker.js';
import { shouldSkipSubject } from './restrictions.js';

// ============================================================
// GENERATION STRATEGIES
// ============================================================

const STRATEGY_PRESETS = {
  year_desc_constraints: {
    label: 'Year 4 -> 1 (Constrained)',
    sectionSort: 'year_desc_constraints',
    subjectOrder: 'normal',
  },
  constraints_only: {
    label: 'Most Constrained First',
    sectionSort: 'constraints_only',
    subjectOrder: 'normal',
  },
  year_asc_constraints: {
    label: 'Year 1 -> 4 (Constrained)',
    sectionSort: 'year_asc_constraints',
    subjectOrder: 'normal',
  },
  year_desc_reverse_subjects: {
    label: 'Year 4 -> 1 (Reverse Subjects)',
    sectionSort: 'year_desc_constraints',
    subjectOrder: 'reverse',
  },
};

const AUTO_BEST_STRATEGIES = [
  'year_desc_constraints',
  'constraints_only',
  'year_desc_reverse_subjects',
  'year_asc_constraints',
];

// ============================================================
// MAIN ENTRY POINT
// ============================================================

/**
 * Generate schedule based on scope and mode
 *
 * @param {Object} params - {
 *   termId            : string (required),
 *   scope             : 'single_section' | 'multiple_sections' |
 *                       'year_level' | 'program' | 'whole_term',
 *   scopeTarget       : object (depends on scope),
 *   regenerationMode  : 'generate_unscheduled' | 'replace_section' |
 *                       'full_regeneration',
 *   strategy          : 'auto_best' | 'year_desc_constraints' |
 *                       'constraints_only' | 'year_asc_constraints' |
 *                       'year_desc_reverse_subjects'
 * }
 * @returns {Object} - {
 *   success                 : boolean,
 *   total_entries_generated : number,
 *   total_conflicts_detected: number,
 *   total_unassigned        : number,
 *   generation_notes        : string,
 *   log_id                  : string (generation log UUID)
 * }
 */
export async function generateSchedule(params) {
  const {
    termId,
    scope             = 'program',
    scopeTarget       = {},
    regenerationMode  = 'generate_unscheduled',
    strategy          = 'auto_best',
  } = params;

  try {
    // ────────────────────────────────────────────────────────
    // 1. VALIDATE INPUT
    // ────────────────────────────────────────────────────────
    if (!termId) {
      throw new Error('termId is required.');
    }

    // ────────────────────────────────────────────────────────
    // 2. FETCH ALL REQUIRED DATA
    // ────────────────────────────────────────────────────────
    const context = await loadGenerationContext(termId, scope, scopeTarget);
    context.regenerationMode = regenerationMode;
    context.sectionConstraintScores = buildSectionConstraintScores(context);

    if (!context.sections || context.sections.length === 0) {
      throw new Error('No sections found for the given scope.');
    }

    // ────────────────────────────────────────────────────────
    // 3. HANDLE REGENERATION MODE
    // ────────────────────────────────────────────────────────
    if (regenerationMode === 'full_regeneration') {
      await clearExistingSchedule(termId, context.sections);
      context.existingEntries = []; // reset after clearing
    } else if (regenerationMode === 'replace_section') {
      // Clear only the sections in scope
      await clearSectionsSchedule(
        termId,
        context.sections.map((s) => s.id)
      );
      // Reload existing entries after clearing
      context.existingEntries = await loadExistingEntries(
        termId,
        context.sections.map((s) => s.id)
      );
    }
    // 'generate_unscheduled': do nothing, keep existing entries

    // ────────────────────────────────────────────────────────
    // 4. GENERATE SCHEDULE FOR EACH SECTION (WITH STRATEGY)
    // ────────────────────────────────────────────────────────
    const strategyKey = resolveStrategyKey(strategy);
    const strategiesToRun =
      strategyKey === 'auto_best' ? AUTO_BEST_STRATEGIES : [strategyKey];

    let results = null;
    let strategyUsed = strategiesToRun[0] || 'year_desc_constraints';
    const strategySummaries = [];

    for (const strategyName of strategiesToRun) {
      const strategyResults = await runStrategy(
        context,
        strategyName,
        regenerationMode
      );

      strategySummaries.push({
        strategy: strategyName,
        ...summarizeResults(strategyResults),
      });

      if (!results) {
        results = strategyResults;
        strategyUsed = strategyName;
        continue;
      }

      const chosen = chooseBetterResult(results, strategyResults);
      if (chosen !== results) {
        results = chosen;
        strategyUsed = strategyName;
      }
    }

    // ────────────────────────────────────────────────────────
    // 5. COLLECT ALL BLUEPRINTS AND CONFLICTS
    // ────────────────────────────────────────────────────────
    const allBlueprints     = results.flatMap((r) => r.blueprints);
    const allConflictGroups = results.flatMap((r) => r.conflicts);
    const allDetectedConflicts = extractDetectedConflicts(allConflictGroups);
    const allUnassigned = results.flatMap((r) => r.unassigned);

    // ────────────────────────────────────────────────────────
    // 6. SAVE BLUEPRINTS TO DATABASE
    // ────────────────────────────────────────────────────────
    const savedCount = await saveBlueprints(allBlueprints, termId);

    // ────────────────────────────────────────────────────────
    // 7. LOG CONFLICTS TO DATABASE
    // ────────────────────────────────────────────────────────
    if (allConflictGroups.length > 0) {
      await logConflicts(allConflictGroups, termId);
    }

    // ────────────────────────────────────────────────────────
    // 8. CREATE GENERATION LOG
    // ────────────────────────────────────────────────────────
    const summary = buildGenerationSummary(
      scope,
      scopeTarget,
      regenerationMode,
      savedCount,
      allDetectedConflicts.length,
      allUnassigned.length,
      results,
      strategyUsed,
      strategySummaries
    );

    const logId = await createGenerationLog(summary, termId);

    // ────────────────────────────────────────────────────────
    // 9. RETURN SUMMARY
    // ────────────────────────────────────────────────────────
    return {
      success                 : true,
      total_entries_generated : savedCount,
      total_conflicts_detected: allDetectedConflicts.length,
      total_unassigned        : allUnassigned.length,
      generation_notes        : summary.generation_notes,
      strategy_used            : summary.strategy_used,
      log_id                  : logId,
    };

  } catch (error) {
    console.error('[generateSchedule] Error:', error);
    throw error;
  }
}

// ============================================================
// LOAD GENERATION CONTEXT
// ============================================================

/**
 * Load all required data for generation
 *
 * @param {string} termId
 * @param {string} scope
 * @param {Object} scopeTarget
 * @returns {Object} - context object with all data
 */
async function loadGenerationContext(termId, scope, scopeTarget) {
  // ── Fetch Term First ───────────────────────────────────────
  const term = await fetchTerm(termId);

  if (!term) {
    throw new Error('Term not found.');
  }

  // ── Fetch Sections Based on Scope ──────────────────────────
  const sections = await fetchSectionsForScope(termId, scope, scopeTarget);

  if (!sections || sections.length === 0) {
    throw new Error('No sections found for the given scope.');
  }

  const sectionIds = sections.map((s) => s.id);

  // ── Fetch All Required Data ────────────────────────────────
  const [
    subjects,
    teachers,
    assignments,
    availability,
    venues,
    existingEntries,
  ] = await Promise.all([
    fetchSubjectsForSections(sections),
    fetchTeachers(),
    fetchAssignments(termId),
    fetchAvailability(),
    fetchVenues(),
    loadExistingEntries(termId, sectionIds),
  ]);

  return {
    termId,
    term,           // ← ADDED: Now includes term object
    scope,
    scopeTarget,
    sections,
    subjects,
    teachers,
    assignments,
    availability,
    venues,
    existingEntries,
  };
}

// ============================================================
// FETCH SECTIONS FOR SCOPE
// ============================================================

/**
 * Fetch sections based on scope and scopeTarget
 *
 * @param {string} termId
 * @param {string} scope
 * @param {Object} scopeTarget
 * @returns {Array} - array of section records
 */
async function fetchSectionsForScope(termId, scope, scopeTarget) {
  let query = supabaseAdmin
    .from('sections')
    .select(`
      *,
      programs:program_id (code, name),
      curriculum_versions:curriculum_version_id (id, curriculum_name)
    `)
    .eq('term_id', termId)
    .eq('status', 'active');

  switch (scope) {
    case 'single_section':
      if (!scopeTarget.section_id) {
        throw new Error('section_id required for single_section scope.');
      }
      query = query.eq('id', scopeTarget.section_id);
      break;

    case 'multiple_sections':
      if (!scopeTarget.section_ids || scopeTarget.section_ids.length === 0) {
        throw new Error('section_ids array required for multiple_sections scope.');
      }
      query = query.in('id', scopeTarget.section_ids);
      break;

    case 'year_level':
      if (!scopeTarget.year_level || !scopeTarget.program_id) {
        throw new Error('year_level and program_id required for year_level scope.');
      }
      query = query
        .eq('year_level', scopeTarget.year_level)
        .eq('program_id', scopeTarget.program_id);
      break;

    case 'program':
      if (!scopeTarget.program_id) {
        throw new Error('program_id required for program scope.');
      }
      query = query.eq('program_id', scopeTarget.program_id);
      break;

    case 'whole_term':
      // No filter, fetch all sections in term
      break;

    default:
      throw new Error(`Unknown scope: ${scope}`);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data || [];
}

// ============================================================
// FETCH SUBJECTS FOR SECTIONS
// ============================================================

/**
 * Fetch subjects for all sections in scope
 * Groups subjects by curriculum_version_id
 *
 * @param {Array} sections
 * @returns {Object} - { curriculum_version_id: [...subjects] }
 */
async function fetchSubjectsForSections(sections) {
  const curriculumVersionIds = [
    ...new Set(sections.map((s) => s.curriculum_version_id)),
  ];

  if (curriculumVersionIds.length === 0) return {};

  const { data, error } = await supabaseAdmin
    .from('subjects')
    .select('*')
    .in('curriculum_version_id', curriculumVersionIds);

  if (error) throw error;

  // Group by curriculum_version_id
  const grouped = {};
  (data || []).forEach((subject) => {
    const cvId = subject.curriculum_version_id;
    if (!grouped[cvId]) grouped[cvId] = [];
    grouped[cvId].push(subject);
  });

  return grouped;
}

// ============================================================
// FETCH TEACHERS
// ============================================================

async function fetchTeachers() {
  const { data, error } = await supabaseAdmin
    .from('teachers')
    .select('*')
    .eq('status', 'active');

  if (error) throw error;
  return data || [];
}

// ============================================================
// FETCH ASSIGNMENTS
// ============================================================

async function fetchAssignments(termId) {
  const { data, error } = await supabaseAdmin
    .from('teacher_subject_assignments')
    .select('*')
    .eq('term_id', termId);

  if (error) throw error;
  return data || [];
}

// ============================================================
// FETCH AVAILABILITY
// ============================================================

async function fetchAvailability() {
  const { data, error } = await supabaseAdmin
    .from('teacher_availability')
    .select('*');

  if (error) throw error;
  return data || [];
}

// ============================================================
// FETCH VENUES
// ============================================================

async function fetchVenues() {
  const { data, error } = await supabaseAdmin
    .from('venues')
    .select('*')
    .eq('status', 'active');

  if (error) throw error;
  return data || [];
}

// ============================================================
// LOAD EXISTING ENTRIES
// ============================================================

/**
 * Load existing schedule entries for conflict checking
 * Campus-wide within the term
 *
 * @param {string} termId
 * @param {Array}  sectionIds - optional filter
 * @returns {Array} - schedule_entries with joined data
 */
async function loadExistingEntries(termId, sectionIds = null) {
  let query = supabaseAdmin
    .from('schedule_entries')
    .select(`
      *,
      subjects:subject_id (id, subject_code, credit_units, subject_type),
      sections:section_id (id, section_name, year_level, program_id),
      teachers:teacher_id (id, name),
      venues:venue_id (id, name, venue_type, venue_subtype)
    `)
    .eq('term_id', termId);

  // Optional: exclude sections we're regenerating
  // For now, load all to check campus-wide conflicts

  const { data, error } = await query;

  if (error) throw error;

  // Flatten joined data for easier access
  return (data || []).map((entry) => ({
    ...entry,
    subject     : entry.subjects,
    section     : entry.sections,
    teacher     : entry.teachers,
    venue       : entry.venues,
    program_code: entry.sections?.programs?.code || null,
    year_level  : entry.sections?.year_level || null,
  }));
}

// ============================================================
// CLEAR EXISTING SCHEDULE
// ============================================================

/**
 * Clear all schedule entries for a term (full regeneration)
 *
 * @param {string} termId
 * @param {Array}  sections
 */
async function clearExistingSchedule(termId, sections) {
  const { error } = await supabaseAdmin
    .from('schedule_entries')
    .delete()
    .eq('term_id', termId);

  if (error) throw error;

  console.log(`[engine] Cleared all schedule entries for term ${termId}.`);
}

/**
 * Clear schedule entries for specific sections only
 *
 * @param {string} termId
 * @param {Array}  sectionIds
 */
async function clearSectionsSchedule(termId, sectionIds) {
  if (!sectionIds || sectionIds.length === 0) return;

  const { error } = await supabaseAdmin
    .from('schedule_entries')
    .delete()
    .eq('term_id', termId)
    .in('section_id', sectionIds);

  if (error) throw error;

  console.log(
    `[engine] Cleared schedule for ${sectionIds.length} sections.`
  );
}

// ============================================================
// GENERATE FOR SECTION
// ============================================================

/**
 * Generate schedule for a single section
 *
 * @param {Object} section
 * @param {Object} context
 * @returns {Object} - {
 *   section_id  : string,
 *   blueprints  : [...],
 *   conflicts   : [...],
 *   unassigned  : [...]
 * }
 */
async function generateForSection(section, context) {
  const {
    subjects,
    teachers,
    assignments,
    termId,
    term,
    regenerationMode,
    existingEntries,
  } = context;

  // Get subjects for this section's curriculum and year/semester
  const curriculumSubjects = subjects[section.curriculum_version_id] || [];

  const sectionSubjects = curriculumSubjects.filter(
    (subj) =>
      String(subj.year_level) === String(section.year_level)
  );

  // Filter by semester (term already loaded in context)
  const filteredSubjects = sectionSubjects.filter(
    (subj) => subj.semester === term.semester
  );

  const activeTeachersById = new Map(
    (teachers || [])
      .filter((teacher) => teacher.status === 'active')
      .map((teacher) => [teacher.id, teacher])
  );

  const teacherIdsBySubject = (assignments || []).reduce((acc, assignment) => {
    if (!acc[assignment.subject_id]) acc[assignment.subject_id] = [];
    acc[assignment.subject_id].push(assignment.teacher_id);
    return acc;
  }, {});

  const getSubjectTeacherProfile = (subjectId) => {
    const teacherIds = teacherIdsBySubject[subjectId] || [];
    let partTimeCount = 0;
    let fullTimeCount = 0;

    for (const teacherId of teacherIds) {
      const teacher = activeTeachersById.get(teacherId);
      if (!teacher) continue;
      if (teacher.employment_type === 'part_time') partTimeCount += 1;
      if (teacher.employment_type === 'full_time') fullTimeCount += 1;
    }

    return {
      partTimeCount,
      fullTimeCount,
      totalQualified: partTimeCount + fullTimeCount,
    };
  };

  const getPartTimePriorityGroup = (subject) => {
    const profile = getSubjectTeacherProfile(subject.id);

    // Highest priority: subjects that rely only on part-time teachers.
    if (profile.partTimeCount > 0 && profile.fullTimeCount === 0) return 0;

    // Next: subjects that can be taught by both, but still include part-time.
    if (profile.partTimeCount > 0 && profile.fullTimeCount > 0) return 1;

    // Then: full-time-only subjects.
    if (profile.partTimeCount === 0 && profile.fullTimeCount > 0) return 2;

    // Last: no active qualified teacher currently assigned.
    return 3;
  };

  // Schedule part-time-dependent and hard patterns first to reduce dead-ends later.
  let prioritizedSubjects = [...filteredSubjects].sort((a, b) => {
    const patternRank = (subject) => {
      if (subject.delivery_pattern === 'split_lec_lab') return 0;
      if (subject.delivery_pattern === 'combined_lec_lab') return 1;
      if (subject.delivery_pattern === 'split_lecture_only') return 2;
      if (subject.delivery_pattern === 'flexible') return 3;
      return 4;
    };

    const partTimeGroupDiff =
      getPartTimePriorityGroup(a) - getPartTimePriorityGroup(b);
    if (partTimeGroupDiff !== 0) return partTimeGroupDiff;

    const qualifiedDiff =
      getSubjectTeacherProfile(a.id).totalQualified -
      getSubjectTeacherProfile(b.id).totalQualified;
    if (qualifiedDiff !== 0) return qualifiedDiff;

    return patternRank(a) - patternRank(b);
  });

  if (context.subjectOrder === 'reverse') {
    prioritizedSubjects = [...prioritizedSubjects].reverse();
  }

  const blueprints  = [];
  const conflicts   = [];
  const unassigned  = [];

  // Keep a running entry list so each next subject avoids conflicts
  // with entries generated earlier in this same section run.
  const sectionWorkingEntries = [...existingEntries];

  for (const subject of prioritizedSubjects) {
    // Skip NSTP
    if (shouldSkipSubject(subject)) {
      console.log(`[engine] Skipping NSTP: ${subject.subject_code}`);
      continue;
    }

    // In generate_unscheduled mode, skip subjects already scheduled
    // for this section in this term.
    if (regenerationMode === 'generate_unscheduled') {
      const alreadyScheduled = existingEntries.some(
        (entry) =>
          entry.section_id === section.id &&
          entry.subject_id === subject.id
      );

      if (alreadyScheduled) {
        console.log(
          `[engine] Skipping already scheduled subject: ` +
          `${section.section_name} - ${subject.subject_code}`
        );
        continue;
      }
    }

    const sectionContext = {
      ...context,
      existingEntries: sectionWorkingEntries,
    };

    const result = await generateForSubject(subject, section, sectionContext);

    blueprints.push(...result.blueprints);
    sectionWorkingEntries.push(...result.blueprints);

    if (result.conflicts.length > 0) {
      conflicts.push({
        subject_id   : subject.id,
        subject_code : subject.subject_code,
        section_id   : section.id,
        section_name : section.section_name,
        conflicts    : result.conflicts,
      });
    }

    if (result.unassigned) {
      unassigned.push({
        subject_id   : subject.id,
        subject_code : subject.subject_code,
        section_id   : section.id,
        section_name : section.section_name,
        reason       : result.reason,
      });
    }
  }

  return {
    section_id   : section.id,
    section_name : section.section_name,
    blueprints,
    conflicts,
    unassigned,
  };
}

// ============================================================
// FETCH TERM
// ============================================================

async function fetchTerm(termId) {
  const { data, error } = await supabaseAdmin
    .from('academic_terms')
    .select('*')
    .eq('id', termId)
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// GENERATE FOR SUBJECT
// ============================================================

/**
 * Generate schedule for a single subject within a section
 *
 * @param {Object} subject
 * @param {Object} section
 * @param {Object} context
 * @returns {Object} - {
 *   blueprints : [...],
 *   conflicts  : [...],
 *   unassigned : boolean,
 *   reason     : string | null
 * }
 */
async function generateForSubject(subject, section, context) {
  const programCode = section.programs?.code || null;

  // Resolve pattern into blueprints
  const result = resolvePattern(
    subject,
    section,
    context.termId,
    programCode,
    context.teachers,
    context.assignments,
    context.availability,
    context.venues,
    context.existingEntries
  );

  if (result.unassigned) {
    return {
      blueprints : [],
      conflicts  : [],
      unassigned : true,
      reason     : result.reason,
    };
  }

  // Check conflicts for each blueprint
  const validBlueprints = [];
  const conflicts       = [];

  for (const blueprint of result.blueprints) {
    const proposedEntry = {
      ...blueprint,
      year_level  : section.year_level,
      program_code: programCode,
      venue       : blueprint._venue,
      subject     : blueprint._subject,
    };

    const detected = checkAllConflicts(
      proposedEntry,
      context.existingEntries
    );

    if (detected.length === 0) {
      validBlueprints.push(blueprint);
    } else {
      conflicts.push({
        blueprint,
        detected,
      });
    }
  }

  const detectedConflicts = conflicts.flatMap((entry) => {
    if (Array.isArray(entry?.detected)) return entry.detected;
    return entry?.type ? [entry] : [];
  });

  // Multi-session subjects must be placed fully or not at all.
  // Saving partial sessions creates inconsistent schedules.
  if (conflicts.length > 0 || validBlueprints.length !== result.blueprints.length) {
    return {
      blueprints : [],
      conflicts,
      unassigned : true,
      reason     : detectedConflicts.length > 0
        ? summarizeConflicts(detectedConflicts)
        : `Could not place all required sessions for ${subject.subject_code}.`,
    };
  }

  return {
    blueprints : validBlueprints,
    conflicts  : [],
    unassigned : false,
    reason     : null,
  };
}

// ============================================================
// SAVE BLUEPRINTS TO DATABASE
// ============================================================

/**
 * Save generated blueprints to schedule_entries table
 *
 * @param {Array}  blueprints
 * @param {string} termId
 * @returns {number} - count of saved entries
 */
async function saveBlueprints(blueprints, termId) {
  if (!blueprints || blueprints.length === 0) return 0;

  // Clean blueprints (remove enriched fields)
  const cleanedBlueprints = cleanBlueprints(blueprints).map((b) => ({
    ...b,
    term_id: termId,
  }));

  const { data, error } = await supabaseAdmin
    .from('schedule_entries')
    .insert(cleanedBlueprints)
    .select();

  if (error) {
    console.error('[saveBlueprints] Error:', error);
    throw error;
  }

  console.log(`[engine] Saved ${data.length} schedule entries.`);
  return data.length;
}

// ============================================================
// LOG CONFLICTS TO DATABASE
// ============================================================

/**
 * Save conflicts to schedule_conflicts table
 *
 * @param {Array}  conflicts
 * @param {string} termId
 */
async function logConflicts(conflicts, termId) {
  if (!conflicts || conflicts.length === 0) return;

  const records = [];

  for (const conflictGroup of conflicts) {
    // conflictGroup = {
    //   subject_id, subject_code, section_id, section_name,
    //   conflicts: [{ blueprint, detected:[{ type, description, entryId }] }]
    // }
    
    if (!conflictGroup.conflicts || conflictGroup.conflicts.length === 0) {
      continue;
    }

    for (const c of conflictGroup.conflicts) {
      const detectedList = Array.isArray(c?.detected)
        ? c.detected
        : (c?.type ? [c] : []);

      for (const detected of detectedList) {
        if (!detected.type) {
          console.warn('[logConflicts] Skipping conflict with no type:', detected);
          continue;
        }

        records.push({
          term_id      : termId,
          entry_a_id   : null, // not saved yet, blueprint only
          entry_b_id   : detected.entryId || null,
          conflict_type: detected.type,
          description  : detected.description || 'No description provided.',
          is_resolved  : false,
        });
      }
    }
  }

  if (records.length === 0) {
    console.log('[engine] No valid conflicts to log.');
    return;
  }

  const { error } = await supabaseAdmin
    .from('schedule_conflicts')
    .insert(records);

  if (error) {
    console.error('[logConflicts] Error:', error);
    throw error;
  }

  console.log(`[engine] Logged ${records.length} conflicts.`);
}

// ============================================================
// BUILD GENERATION SUMMARY
// ============================================================

/**
 * Build a summary object for the generation log
 *
 * @param {string} scope
 * @param {Object} scopeTarget
 * @param {string} regenerationMode
 * @param {number} entriesGenerated
 * @param {number} conflictsDetected
 * @param {number} unassignedCount
 * @param {Array}  results
 * @returns {Object}
 */
function buildGenerationSummary(
  scope,
  scopeTarget,
  regenerationMode,
  entriesGenerated,
  conflictsDetected,
  unassignedCount,
  results,
  strategyUsed,
  strategySummaries
) {
  const notes = [];

  notes.push(`Scope: ${scope}`);
  notes.push(`Regeneration Mode: ${regenerationMode}`);
  if (strategyUsed) {
    notes.push(`Strategy: ${getStrategyLabel(strategyUsed)}`);
  }
  notes.push(`Sections Processed: ${results.length}`);
  notes.push(`Entries Generated: ${entriesGenerated}`);
  notes.push(`Conflicts Detected: ${conflictsDetected}`);
  notes.push(`Unassigned Subjects: ${unassignedCount}`);

  if (unassignedCount > 0) {
    const unassignedList = results
      .flatMap((r) => r.unassigned)
      .map((u) => `${u.section_name} - ${u.subject_code}: ${u.reason}`)
      .join('\n');
    notes.push(`\nUnassigned Details:\n${unassignedList}`);
  }

  if (strategySummaries && strategySummaries.length > 1) {
    const summaryLines = strategySummaries
      .map((item) => {
        const label = getStrategyLabel(item.strategy);
        return `${label}: entries=${item.entriesCount}, ` +
               `unassigned=${item.unassignedCount}, conflicts=${item.conflictsCount}`;
      })
      .join('\n');
    notes.push(`\nStrategy Results:\n${summaryLines}`);
  }

  if (conflictsDetected > 0 || unassignedCount > 0) {
    const issueNotes = buildIssueNotes(results);

    if (issueNotes.diagnosisLines.length > 0) {
      notes.push('\nIssue Diagnosis:');
      notes.push(...issueNotes.diagnosisLines);
    }

    if (issueNotes.guideLines.length > 0) {
      notes.push('\nAdjustment Guide:');
      notes.push(...issueNotes.guideLines);
    }
  }

  return {
    scope,
    scopeTarget,
    regenerationMode,
    total_entries_generated : entriesGenerated,
    total_conflicts_detected: conflictsDetected,
    total_unassigned        : unassignedCount,
    generation_notes        : notes.join('\n'),
    strategy_used            : strategyUsed || null,
  };
}

const CONFLICT_TYPE_LABELS = {
  [CONFLICT_TYPES.TEACHER_CONFLICT]    : 'Teacher overlap',
  [CONFLICT_TYPES.ROOM_CONFLICT]       : 'Venue overlap',
  [CONFLICT_TYPES.SECTION_CONFLICT]    : 'Section overlap',
  [CONFLICT_TYPES.VENUE_MISMATCH]      : 'Venue type mismatch',
  [CONFLICT_TYPES.INVALID_ASSIGNMENT] : 'Venue program restriction',
  [CONFLICT_TYPES.SATURDAY_RESTRICTION]: 'Saturday restriction',
};

const UNASSIGNED_REASON_LABELS = {
  no_qualified_teacher : 'No qualified teacher assigned',
  teacher_availability: 'Teacher unavailable for required time',
  teacher_load_limit  : 'Teacher load/day limit reached',
  venue_unavailable   : 'No suitable venue available',
  split_lec_lab       : 'Lecture/lab days could not align',
  combined_block      : 'No 5-hour block available',
  ojt_block           : 'No 6-hour OJT block available',
  no_time_slot        : 'No open time slot',
  other               : 'Other blockers',
};

function countBy(items, keyFn) {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    if (!key) return acc;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function formatCountSummary(counts, labelMap, limit = 6) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => `${labelMap[key] || key} (${count})`);
}

function classifyUnassignedReason(reason) {
  const text = String(reason || '').toLowerCase();

  if (!text) return 'other';
  if (text.includes('not assigned to teach')) return 'no_qualified_teacher';
  if (text.includes('not available on') || text.includes('availability window')) {
    return 'teacher_availability';
  }
  if (text.includes('max teaching days') || text.includes('max load units')) {
    return 'teacher_load_limit';
  }
  if (text.includes('split_lec_lab')) return 'split_lec_lab';
  if (text.includes('no 5-hour block')) return 'combined_block';
  if (text.includes('ojt')) return 'ojt_block';
  if (text.includes('venue')) return 'venue_unavailable';
  if (
    text.includes('no available slot') ||
    text.includes('no free') ||
    text.includes('could only schedule') ||
    text.includes('no valid') ||
    text.includes('no 3h block') ||
    text.includes('no 6-hour block')
  ) {
    return 'no_time_slot';
  }

  return 'other';
}

function buildIssueNotes(results) {
  const diagnosisLines = [];
  const guideLines = [];

  const conflictObjects = results
    .flatMap((sectionResult) => sectionResult.conflicts || [])
    .flatMap((subjectConflict) => subjectConflict.conflicts || [])
    .flatMap((conflictEntry) => conflictEntry.detected || []);

  const conflictCounts = countBy(conflictObjects, (conflict) => conflict.type);
  const conflictSummary = formatCountSummary(
    conflictCounts,
    CONFLICT_TYPE_LABELS
  );

  if (conflictSummary.length > 0) {
    diagnosisLines.push(`- Conflicts by type: ${conflictSummary.join(', ')}`);
  }

  const unassignedReasons = results
    .flatMap((sectionResult) => sectionResult.unassigned || [])
    .map((item) => item.reason)
    .filter(Boolean);

  const reasonCounts = countBy(unassignedReasons, classifyUnassignedReason);
  const reasonSummary = formatCountSummary(
    reasonCounts,
    UNASSIGNED_REASON_LABELS
  );

  if (reasonSummary.length > 0) {
    diagnosisLines.push(`- Unassigned blockers: ${reasonSummary.join(', ')}`);
  }

  const conflictTypes = new Set(Object.keys(conflictCounts));
  if (conflictTypes.has(CONFLICT_TYPES.TEACHER_CONFLICT)) {
    guideLines.push(
      '- Teacher conflict: move overlapping blocks, widen availability, or add another qualified teacher.'
    );
  }
  if (conflictTypes.has(CONFLICT_TYPES.ROOM_CONFLICT)) {
    guideLines.push(
      '- Venue conflict: free up the room or add another venue of the same type.'
    );
  }
  if (conflictTypes.has(CONFLICT_TYPES.SECTION_CONFLICT)) {
    guideLines.push(
      '- Section conflict: move one of the section blocks to a free time slot.'
    );
  }
  if (conflictTypes.has(CONFLICT_TYPES.VENUE_MISMATCH)) {
    guideLines.push(
      '- Venue mismatch: update the subject required venue type/subtype or correct venue data.'
    );
  }
  if (conflictTypes.has(CONFLICT_TYPES.INVALID_ASSIGNMENT)) {
    guideLines.push(
      '- Venue restriction: move the class to a venue allowed for the program.'
    );
  }
  if (conflictTypes.has(CONFLICT_TYPES.SATURDAY_RESTRICTION)) {
    guideLines.push(
      '- Saturday restriction: move Year 1 regular subjects to Mon-Fri; Saturday is for NSTP only.'
    );
  }

  const reasonKeys = new Set(Object.keys(reasonCounts));
  if (reasonKeys.has('no_qualified_teacher')) {
    guideLines.push(
      '- No qualified teacher: add a teacher-subject assignment for this term.'
    );
  }
  if (reasonKeys.has('teacher_availability')) {
    guideLines.push(
      '- Teacher unavailable: expand availability hours or adjust assigned days.'
    );
  }
  if (reasonKeys.has('teacher_load_limit')) {
    guideLines.push(
      '- Teacher load limits: increase max load/days or add another qualified teacher.'
    );
  }
  if (reasonKeys.has('venue_unavailable')) {
    guideLines.push(
      '- Venue unavailable: add more venues with the required type/subtype or free existing slots.'
    );
  }
  if (reasonKeys.has('split_lec_lab')) {
    guideLines.push(
      '- Lec/Lab split: ensure two separate days with both lecture and lab venues plus matching teacher availability.'
    );
  }
  if (reasonKeys.has('combined_block')) {
    guideLines.push(
      '- Combined block: open a continuous 5-hour slot and ensure a compatible venue exists.'
    );
  }
  if (reasonKeys.has('ojt_block')) {
    guideLines.push(
      '- OJT block: provide a continuous 6-hour slot and an OJT or OFF CAMPUS venue.'
    );
  }
  if (reasonKeys.has('no_time_slot')) {
    guideLines.push(
      '- No time slot: free section time by moving fixed entries or reducing constraints.'
    );
  }

  if (guideLines.length > 0) {
    guideLines.push('- After adjustments, run Generate Again to re-evaluate.');
  }

  return { diagnosisLines, guideLines };
}

// ============================================================
// CREATE GENERATION LOG
// ============================================================

/**
 * Save generation log to schedule_generation_logs table
 *
 * @param {Object} summary
 * @param {string} termId
 * @returns {string} - log UUID
 */
async function createGenerationLog(summary, termId) {
  const { data, error } = await supabaseAdmin
    .from('schedule_generation_logs')
    .insert({
      term_id                 : termId,
      scope                   : summary.scope,
      regeneration_mode       : summary.regenerationMode,
      scope_target            : summary.scopeTarget,
      total_entries_generated : summary.total_entries_generated,
      total_conflicts_detected: summary.total_conflicts_detected,
      total_unassigned        : summary.total_unassigned,
      generation_notes        : summary.generation_notes,
    })
    .select('id')
    .single();

  if (error) {
    console.error('[createGenerationLog] Error:', error);
    throw error;
  }

  console.log(`[engine] Generation log created: ${data.id}`);
  return data.id;
}

function resolveStrategyKey(strategy) {
  if (strategy === 'auto_best') return 'auto_best';
  if (STRATEGY_PRESETS[strategy]) return strategy;
  return 'auto_best';
}

function getStrategyLabel(strategy) {
  if (strategy === 'auto_best') return 'Auto Best';
  return STRATEGY_PRESETS[strategy]?.label || strategy;
}

function buildSectionConstraintScores(context) {
  const { sections, subjects, assignments, term } = context;

  const getSubjectDifficulty = (subject, qualifiedCount) => {
    let score = 0;

    if (subject.delivery_pattern === 'split_lec_lab') score += 10;
    if (subject.delivery_pattern === 'combined_lec_lab') score += 7;
    if (subject.delivery_pattern === 'split_lecture_only') score += 6;
    if (subject.delivery_pattern === 'flexible') score += 4;

    if (subject.subject_type === 'lecture_lab') score += 4;

    // Fewer qualified teachers = harder to place
    if (qualifiedCount <= 1) score += 10;
    else if (qualifiedCount === 2) score += 6;
    else if (qualifiedCount === 3) score += 3;

    return score;
  };

  const scores = new Map();

  sections.forEach((section) => {
    const curriculumSubjects = subjects[section.curriculum_version_id] || [];

    const sectionSubjects = curriculumSubjects.filter(
      (subj) =>
        String(subj.year_level) === String(section.year_level) &&
        subj.semester === term.semester &&
        !shouldSkipSubject(subj)
    );

    const constraintScore = sectionSubjects.reduce((total, subj) => {
      const qualifiedCount = assignments.filter((a) => a.subject_id === subj.id).length;
      return total + getSubjectDifficulty(subj, qualifiedCount);
    }, 0);

    scores.set(section.id, constraintScore);
  });

  return scores;
}

function getConstraintScore(section, scores) {
  return scores.get(section.id) || 0;
}

function sortSectionsByStrategy(context, sectionSort) {
  const scores =
    context.sectionConstraintScores || buildSectionConstraintScores(context);
  const sections = [...context.sections];

  switch (sectionSort) {
    case 'constraints_only':
      return sections.sort((a, b) =>
        getConstraintScore(b, scores) - getConstraintScore(a, scores)
      );

    case 'year_asc_constraints':
      return sections.sort((a, b) => {
        const yearA = Number(a.year_level || 0);
        const yearB = Number(b.year_level || 0);
        if (yearA !== yearB) return yearA - yearB;
        return getConstraintScore(b, scores) - getConstraintScore(a, scores);
      });

    case 'year_desc_constraints':
    default:
      return sections.sort((a, b) => {
        const yearA = Number(a.year_level || 0);
        const yearB = Number(b.year_level || 0);
        if (yearA !== yearB) return yearB - yearA;
        return getConstraintScore(b, scores) - getConstraintScore(a, scores);
      });
  }
}

async function runStrategy(context, strategyKey, regenerationMode) {
  const baseConfig = STRATEGY_PRESETS[strategyKey] || STRATEGY_PRESETS.year_desc_constraints;

  const primaryResults = await runGeneration(context, {
    sectionSort  : baseConfig.sectionSort,
    subjectOrder : baseConfig.subjectOrder,
    reverseSections: false,
  });

  let results = primaryResults;

  if (shouldRetryLabPlacement(regenerationMode, primaryResults)) {
    console.warn('[generateSchedule] Retrying with reversed ordering...');
    const retryResults = await runGeneration(context, {
      sectionSort  : baseConfig.sectionSort,
      subjectOrder : 'reverse',
      reverseSections: true,
    });

    results = chooseBetterResult(primaryResults, retryResults);
  }

  return results;
}

async function runGeneration(context, options = {}) {
  const {
    sectionSort    = 'year_desc_constraints',
    subjectOrder   = 'normal',
    reverseSections = false,
  } = options;

  const orderedSections = sortSectionsByStrategy(context, sectionSort);
  const finalSections = reverseSections
    ? [...orderedSections].reverse()
    : orderedSections;

  const results = [];
  const existingEntriesWorking = [...context.existingEntries];

  for (const section of finalSections) {
    const sectionContext = {
      ...context,
      existingEntries: existingEntriesWorking,
      subjectOrder,
    };

    const sectionResult = await generateForSection(section, sectionContext);
    results.push(sectionResult);

    existingEntriesWorking.push(...sectionResult.blueprints);
  }

  return results;
}

function shouldRetryLabPlacement(regenerationMode, results) {
  if (regenerationMode !== 'full_regeneration') return false;

  return results.some((sectionResult) =>
    sectionResult.unassigned?.some((entry) =>
      String(entry.reason || '').includes('split_lec_lab') &&
      String(entry.reason || '').includes('no available lecture/lab venue')
    )
  );
}

function chooseBetterResult(primaryResults, retryResults) {
  const primarySummary = summarizeResults(primaryResults);
  const retrySummary = summarizeResults(retryResults);

  // Primary decision: fewer detected conflict events is always better.
  if (retrySummary.conflictsCount < primarySummary.conflictsCount) {
    return retryResults;
  }

  if (retrySummary.conflictsCount > primarySummary.conflictsCount) {
    return primaryResults;
  }

  if (retrySummary.unassignedCount < primarySummary.unassignedCount) {
    return retryResults;
  }

  if (retrySummary.unassignedCount > primarySummary.unassignedCount) {
    return primaryResults;
  }

  if (retrySummary.entriesCount > primarySummary.entriesCount) {
    return retryResults;
  }

  if (retrySummary.entriesCount < primarySummary.entriesCount) {
    return primaryResults;
  }

  return primaryResults;
}

function extractDetectedConflicts(conflictGroups = []) {
  return conflictGroups.flatMap((group) =>
    (group.conflicts || []).flatMap((item) => {
      if (Array.isArray(item?.detected)) return item.detected;
      return item?.type ? [item] : [];
    })
  );
}

function summarizeResults(results) {
  const unassignedCount = results.reduce(
    (total, section) => total + (section.unassigned?.length || 0),
    0
  );
  const entriesCount = results.reduce(
    (total, section) => total + (section.blueprints?.length || 0),
    0
  );
  const conflictsCount = results.reduce(
    (total, section) =>
      total + extractDetectedConflicts(section.conflicts || []).length,
    0
  );

  return { unassignedCount, entriesCount, conflictsCount };
}
//