// lib/scheduling/patternResolver.js
// ============================================================
// PATTERN RESOLVER
// PSU Sto. Tomas Campus
// Handles: resolving delivery patterns into schedulable sessions
// Patterns:
//   - flexible         (lecture_only: 3h single OR 1.5h x2)
//   - single_day       (PE: 2h once, NSTP: skip)
//   - split_lec_lab    (BSIT: 2h lec + 3h lab, different days)
//   - combined_lec_lab (BSHM: 5h block, single day)
//   - ojt/practicum    (3h x 2 or 3 days)
// ============================================================

import {
  findFreeSlots,
  findFirstFreeSlot,
  findMultiDaySlots,
  findFlexibleSlots,
  getEndTime,
  getAllowedDays,
  DAYS_OF_WEEK,
  DAYS_MON_FRI,
} from './timeSlotUtils.js';

import {
  shouldSkipSubject,
  isSaturdayAllowedForSection,
  getAllowedDaysForSection,
  isBSHMCombinedSubject,
  isBSHMSplitSubject,
  getValidDaysForAssignment,
} from './restrictions.js';

import {
  findAvailableVenue,
  isVenueFree,
} from './venueMapper.js';

import {
  getTeacherOccupiedSlots,
  selectBestTeacher,
} from './loadBalancer.js';

// ============================================================
// SESSION BLUEPRINT
// ============================================================

/**
 * A session blueprint is what the engine uses to create
 * a schedule_entry record
 *
 * Shape:
 * {
 *   subject_id   : string,
 *   section_id   : string,
 *   teacher_id   : string,
 *   venue_id     : string,
 *   day          : string,
 *   start_time   : string,
 *   end_time     : string,
 *   session_part : string, (lecture|lab|combined|ojt|practicum|etc.)
 *   status       : 'generated'
 * }
 */

// ============================================================
// MAIN PATTERN RESOLVER
// ============================================================

/**
 * Resolve a subject into one or more session blueprints
 * based on its delivery pattern
 *
 * @param {Object} subject        - subject record
 * @param {Object} section        - section record
 * @param {string} termId         - current term id
 * @param {string} programCode    - e.g. 'BSIT'
 * @param {Array}  teachers       - all teacher records
 * @param {Array}  assignments    - teacher_subject_assignments
 * @param {Array}  availability   - teacher_availability
 * @param {Array}  venues         - all venue records
 * @param {Array}  existingEntries- current schedule entries
 * @returns {Object} - {
 *     blueprints : [...session blueprints],
 *     unassigned : boolean,
 *     reason     : string | null
 *   }
 */
export function resolvePattern(
  subject,
  section,
  termId,
  programCode,
  teachers,
  assignments,
  availability,
  venues,
  existingEntries
) {
  // Skip NSTP entirely
  if (shouldSkipSubject(subject)) {
    return {
      blueprints : [],
      unassigned : false,
      reason     : 'NSTP subject skipped (not scheduled).',
    };
  }

  const { delivery_pattern, subject_type } = subject;

  // Route to correct resolver based on pattern
  switch (delivery_pattern) {

    case 'flexible':
      return resolveFlexible(
        subject, section, termId, programCode,
        teachers, assignments, availability,
        venues, existingEntries
      );

    case 'single_day':
      return resolveSingleDay(
        subject, section, termId, programCode,
        teachers, assignments, availability,
        venues, existingEntries
      );

    case 'split_lec_lab':
      return resolveSplitLecLab(
        subject, section, termId, programCode,
        teachers, assignments, availability,
        venues, existingEntries
      );

    case 'combined_lec_lab':
      return resolveCombinedLecLab(
        subject, section, termId, programCode,
        teachers, assignments, availability,
        venues, existingEntries
      );

    default:
      return resolveFlexible(
        subject, section, termId, programCode,
        teachers, assignments, availability,
        venues, existingEntries
      );
  }
}

// ============================================================
// FLEXIBLE RESOLVER (lecture_only 3 units)
// ============================================================

/**
 * Resolve flexible pattern
 * Option A: 3 hours in 1 day
 * Option B: 1.5 hours x 2 different days (fallback)
 *
 * @returns {Object} - { blueprints, unassigned, reason }
 */
export function resolveFlexible(
  subject,
  section,
  termId,
  programCode,
  teachers,
  assignments,
  availability,
  venues,
  existingEntries
) {
  const allowedDays = getAllowedDaysForSection(section);

  // ── Option A: Try 3-hour single block ──────────────────────
  for (const day of allowedDays) {
    const freeSlots = findFreeSlots(3, getSectionOccupied(section.id, day, existingEntries));

    for (const slot of freeSlots) {
      const teacher = selectBestTeacher(
        subject, day, slot.start, slot.end,
        termId, teachers, assignments,
        availability, existingEntries
      );

      if (!teacher) continue;

      const venue = findAvailableVenue(
        subject, 'lecture', programCode,
        day, slot.start, slot.end,
        venues, existingEntries
      );

      if (!venue) continue;

      return {
        blueprints: [
          makeBlueprint(
            subject, section, teacher, venue,
            day, slot.start, slot.end, 'lecture'
          ),
        ],
        unassigned: false,
        reason    : null,
      };
    }
  }

  // ── Option B: Try 1.5 hours x 2 days ──────────────────────
  const halfDayResults = resolveFlexibleSplit(
    subject, section, termId, programCode,
    teachers, assignments, availability,
    venues, existingEntries, allowedDays
  );

  if (halfDayResults) return halfDayResults;

  // ── Failed ────────────────────────────────────────────────
  return {
    blueprints: [],
    unassigned: true,
    reason    : `No available slot found for ${subject.subject_code} ` +
                `(flexible 3-unit). No 3h block or 1.5h x2 available.`,
  };
}

/**
 * Try to resolve flexible as 1.5h x 2 different days
 */
function resolveFlexibleSplit(
  subject, section, termId, programCode,
  teachers, assignments, availability,
  venues, existingEntries, allowedDays
) {
  const found = [];

  for (const day of allowedDays) {
    if (found.length >= 2) break;

    const occupied = getSectionOccupied(section.id, day, existingEntries);
    const slots    = findFreeSlots(1.5, occupied);

    for (const slot of slots) {
      const teacher = selectBestTeacher(
        subject, day, slot.start, slot.end,
        termId, teachers, assignments,
        availability, existingEntries
      );

      if (!teacher) continue;

      const venue = findAvailableVenue(
        subject, 'lecture', programCode,
        day, slot.start, slot.end,
        venues, existingEntries
      );

      if (!venue) continue;

      found.push(
        makeBlueprint(
          subject, section, teacher, venue,
          day, slot.start, slot.end, 'lecture'
        )
      );
      break; // one slot per day
    }
  }

  if (found.length === 2) {
    return { blueprints: found, unassigned: false, reason: null };
  }

  return null;
}

// ============================================================
// SINGLE DAY RESOLVER (PE, OJT, Practicum, Field Study)
// ============================================================

/**
 * Resolve single_day pattern
 * Handles: PE (2h x1), OJT (3h x2), Practicum (3h x3),
 *          Internship (3h x2), Field Study (3h x2)
 *
 * @returns {Object} - { blueprints, unassigned, reason }
 */
export function resolveSingleDay(
  subject,
  section,
  termId,
  programCode,
  teachers,
  assignments,
  availability,
  venues,
  existingEntries
) {
  const { subject_type, credit_units } = subject;

  // Determine sessions needed and hours per session
  const { sessionsNeeded, hoursPerSession, sessionPart } =
    getSessionConfig(subject_type, credit_units);

  const allowedDays = getAllowedDaysForSection(section);
  const blueprints  = [];

  for (const day of allowedDays) {
    if (blueprints.length >= sessionsNeeded) break;

    const occupied = getSectionOccupied(section.id, day, existingEntries);
    const slots    = findFreeSlots(hoursPerSession, occupied);

    for (const slot of slots) {
      const teacher = selectBestTeacher(
        subject, day, slot.start, slot.end,
        termId, teachers, assignments,
        availability, existingEntries
      );

      if (!teacher) continue;

      const venue = findAvailableVenue(
        subject, sessionPart, programCode,
        day, slot.start, slot.end,
        venues, existingEntries
      );

      if (!venue) continue;

      blueprints.push(
        makeBlueprint(
          subject, section, teacher, venue,
          day, slot.start, slot.end, sessionPart
        )
      );
      break; // one slot per day
    }
  }

  if (blueprints.length === sessionsNeeded) {
    return { blueprints, unassigned: false, reason: null };
  }

  return {
    blueprints: blueprints.length > 0 ? blueprints : [],
    unassigned: true,
    reason    : `Could only schedule ${blueprints.length} of ` +
                `${sessionsNeeded} sessions for ${subject.subject_code}.`,
  };
}

// ============================================================
// SPLIT LEC LAB RESOLVER (BSIT + BSHM HPRESEARCH)
// ============================================================

/**
 * Resolve split_lec_lab pattern
 * Lecture: 2 hours on one day (Lecture/General room)
 * Lab:     3 hours on a different day (Lab room)
 * Same teacher for both
 *
 * @returns {Object} - { blueprints, unassigned, reason }
 */
export function resolveSplitLecLab(
  subject,
  section,
  termId,
  programCode,
  teachers,
  assignments,
  availability,
  venues,
  existingEntries
) {
  const allowedDays = getAllowedDaysForSection(section);

  // Try each combination of lec day + lab day (different days)
  for (const lecDay of allowedDays) {
    const lecOccupied = getSectionOccupied(section.id, lecDay, existingEntries);
    const lecSlots    = findFreeSlots(2, lecOccupied);

    for (const lecSlot of lecSlots) {
      // Find teacher for lecture
      const lecTeacher = selectBestTeacher(
        subject, lecDay, lecSlot.start, lecSlot.end,
        termId, teachers, assignments,
        availability, existingEntries
      );

      if (!lecTeacher) continue;

      // Find lecture venue
      const lecVenue = findAvailableVenue(
        subject, 'lecture', programCode,
        lecDay, lecSlot.start, lecSlot.end,
        venues, existingEntries
      );

      if (!lecVenue) continue;

      // Now find lab day (must be different from lec day)
      const labDays = allowedDays.filter((d) => d !== lecDay);

      for (const labDay of labDays) {
        const labOccupied = getSectionOccupied(section.id, labDay, existingEntries);
        const labSlots    = findFreeSlots(3, labOccupied);

        for (const labSlot of labSlots) {
          // Check teacher is also free for lab
          const teacherOccupied = getTeacherOccupiedSlots(
            lecTeacher.id, labDay, existingEntries
          );

          const teacherFree = !teacherOccupied.some(
            (s) =>
              timeOverlapCheck(
                labSlot.start, labSlot.end,
                s.start_time, s.end_time
              )
          );

          if (!teacherFree) continue;

          // Find lab venue
          const labVenue = findAvailableVenue(
            subject, 'lab', programCode,
            labDay, labSlot.start, labSlot.end,
            venues, existingEntries
          );

          if (!labVenue) continue;

          // Success: both lec and lab found
          return {
            blueprints: [
              makeBlueprint(
                subject, section, lecTeacher, lecVenue,
                lecDay, lecSlot.start, lecSlot.end, 'lecture'
              ),
              makeBlueprint(
                subject, section, lecTeacher, labVenue,
                labDay, labSlot.start, labSlot.end, 'lab'
              ),
            ],
            unassigned: false,
            reason    : null,
          };
        }
      }
    }
  }

  return {
    blueprints: [],
    unassigned: true,
    reason    : `No valid lec+lab day combination found for ` +
                `${subject.subject_code} (split_lec_lab).`,
  };
}

// ============================================================
// COMBINED LEC LAB RESOLVER (BSHM 5-hour block)
// ============================================================

/**
 * Resolve combined_lec_lab pattern
 * 5-hour continuous block on a single day
 * BSHM subjects: KITCHEN or FUNCTION HALL
 *
 * @returns {Object} - { blueprints, unassigned, reason }
 */
export function resolveCombinedLecLab(
  subject,
  section,
  termId,
  programCode,
  teachers,
  assignments,
  availability,
  venues,
  existingEntries
) {
  const allowedDays = getAllowedDaysForSection(section);

  for (const day of allowedDays) {
    const occupied = getSectionOccupied(section.id, day, existingEntries);
    const slots    = findFreeSlots(5, occupied);

    for (const slot of slots) {
      const teacher = selectBestTeacher(
        subject, day, slot.start, slot.end,
        termId, teachers, assignments,
        availability, existingEntries
      );

      if (!teacher) continue;

      const venue = findAvailableVenue(
        subject, 'combined', programCode,
        day, slot.start, slot.end,
        venues, existingEntries
      );

      if (!venue) continue;

      return {
        blueprints: [
          makeBlueprint(
            subject, section, teacher, venue,
            day, slot.start, slot.end, 'combined'
          ),
        ],
        unassigned: false,
        reason    : null,
      };
    }
  }

  return {
    blueprints: [],
    unassigned: true,
    reason    : `No 5-hour block available for ${subject.subject_code} ` +
                `(combined_lec_lab).`,
  };
}

// ============================================================
// SESSION CONFIG HELPER
// ============================================================

/**
 * Get session configuration based on subject type and units
 *
 * @param {string} subjectType
 * @param {number} creditUnits
 * @returns {Object} - { sessionsNeeded, hoursPerSession, sessionPart }
 */
export function getSessionConfig(subjectType, creditUnits) {
  switch (subjectType) {
    case 'pe':
      return {
        sessionsNeeded : 1,
        hoursPerSession: 2,
        sessionPart    : 'lecture',
      };

    case 'ojt':
      return {
        sessionsNeeded : 2,  // 6 units → 2 sessions
        hoursPerSession: 3,
        sessionPart    : 'ojt',
      };

    case 'practicum':
      return {
        // HPRAC = 9 units → 3 sessions
        // Others = 6 units → 2 sessions
        sessionsNeeded : Number(creditUnits) >= 9 ? 3 : 2,
        hoursPerSession: 3,
        sessionPart    : 'practicum',
      };

    case 'internship':
      return {
        sessionsNeeded : 2,  // 6 units → 2 sessions
        hoursPerSession: 3,
        sessionPart    : 'internship',
      };

    case 'field_study':
      return {
        sessionsNeeded : 2,  // 6 units → 2 sessions
        hoursPerSession: 3,
        sessionPart    : 'field_study',
      };

    default:
      return {
        sessionsNeeded : 1,
        hoursPerSession: 3,
        sessionPart    : 'lecture',
      };
  }
}

// ============================================================
// BLUEPRINT FACTORY
// ============================================================

/**
 * Create a session blueprint object
 * Ready to be inserted into schedule_entries
 *
 * @param {Object} subject
 * @param {Object} section
 * @param {Object} teacher
 * @param {Object} venue
 * @param {string} day
 * @param {string} startTime
 * @param {string} endTime
 * @param {string} sessionPart
 * @returns {Object} - session blueprint
 */
export function makeBlueprint(
  subject,
  section,
  teacher,
  venue,
  day,
  startTime,
  endTime,
  sessionPart
) {
  return {
    subject_id   : subject.id,
    section_id   : section.id,
    teacher_id   : teacher.id,
    venue_id     : venue.id,
    day,
    start_time   : startTime,
    end_time     : endTime,
    session_part : sessionPart,
    status       : 'generated',
    // enriched data for conflict checking (not saved to DB)
    _subject     : subject,
    _section     : section,
    _teacher     : teacher,
    _venue       : venue,
  };
}

// ============================================================
// HELPERS
// ============================================================

/**
 * Get occupied slots for a section on a given day
 *
 * @param {string} sectionId
 * @param {string} day
 * @param {Array}  existingEntries
 * @returns {Array} - [{ start_time, end_time }]
 */
export function getSectionOccupied(sectionId, day, existingEntries) {
  return existingEntries
    .filter((e) => e.section_id === sectionId && e.day === day)
    .map((e) => ({ start_time: e.start_time, end_time: e.end_time }));
}

/**
 * Simple time overlap check helper
 * (local use within this file)
 */
function timeOverlapCheck(startA, endA, startB, endB) {
  const toMins = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  return toMins(startA) < toMins(endB) && toMins(endA) > toMins(startB);
}

/**
 * Strip internal enriched fields before saving to DB
 * Remove _subject, _section, _teacher, _venue
 *
 * @param {Object} blueprint
 * @returns {Object} - clean blueprint for DB insert
 */
export function cleanBlueprint(blueprint) {
  const {
    _subject,
    _section,
    _teacher,
    _venue,
    ...clean
  } = blueprint;
  return clean;
}

/**
 * Strip enriched fields from array of blueprints
 *
 * @param {Array} blueprints
 * @returns {Array}
 */
export function cleanBlueprints(blueprints) {
  return blueprints.map(cleanBlueprint);
}