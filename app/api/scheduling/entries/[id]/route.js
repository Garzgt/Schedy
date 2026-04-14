// app/api/scheduling/entries/[id]/route.js
// ============================================================
// PUT /api/scheduling/entries/:id   (update entry)
// DELETE /api/scheduling/entries/:id (delete entry)
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';
import {
  checkAllConflicts,
  CONFLICT_TYPES,
} from '@/lib/scheduling/conflictChecker';

const BLOCKER_TYPES = {
  TEACHER_UNAVAILABLE: 'teacher_unavailable',
};

const CONFLICT_COPY = {
  [CONFLICT_TYPES.TEACHER_CONFLICT]: {
    title: 'Teacher overlap',
    suggestion: 'Choose a different time or assign another qualified teacher.',
  },
  [CONFLICT_TYPES.ROOM_CONFLICT]: {
    title: 'Venue overlap',
    suggestion: 'Move to another free time slot or switch to an available venue.',
  },
  [CONFLICT_TYPES.SECTION_CONFLICT]: {
    title: 'Section overlap',
    suggestion: 'Pick a slot where this section has no other subject scheduled.',
  },
  [CONFLICT_TYPES.VENUE_MISMATCH]: {
    title: 'Venue requirement mismatch',
    suggestion: 'Use a venue that matches the subject venue type/subtype.',
  },
  [CONFLICT_TYPES.INVALID_ASSIGNMENT]: {
    title: 'Venue not allowed for this program',
    suggestion: 'Select a venue allowed for the section program.',
  },
  [CONFLICT_TYPES.SATURDAY_RESTRICTION]: {
    title: 'Saturday restriction',
    suggestion: 'Move this class to Monday-Friday for Year 1 sections.',
  },
  [BLOCKER_TYPES.TEACHER_UNAVAILABLE]: {
    title: 'Teacher unavailable',
    suggestion: 'Choose another day/time within teacher availability or assign another qualified teacher.',
  },
};

/**
 * PUT /api/scheduling/entries/:id
 * Body: {
 *   teacher_id  : string (optional),
 *   venue_id    : string (optional),
 *   day         : string (optional),
 *   start_time  : string (optional),
 *   end_time    : string (optional),
 *   status      : string (optional),
 *   notes       : string (optional)
 * }
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body   = await request.json();

    const {
      teacher_id,
      venue_id,
      day,
      start_time,
      end_time,
      status,
      notes,
    } = body;

    // ── Validate Entry Exists ─────────────────────────────────
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('schedule_entries')
      .select(`
        id,
        term_id,
        section_id,
        subject_id,
        teacher_id,
        venue_id,
        day,
        start_time,
        end_time,
        session_part,
        subjects:subject_id (
          id,
          subject_type,
          required_venue_type,
          required_venue_subtype
        ),
        sections:section_id (
          id,
          year_level,
          programs:program_id (code)
        ),
        venues:venue_id (
          id,
          name,
          venue_type,
          venue_subtype
        )
      `)
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: 'Schedule entry not found.' },
        { status: 404 }
      );
    }

    // ── Build Update Object ───────────────────────────────────
    const updates = {};
    if (teacher_id !== undefined) updates.teacher_id = teacher_id;
    if (venue_id   !== undefined) updates.venue_id   = venue_id;
    if (day        !== undefined) updates.day        = day;
    if (start_time !== undefined) updates.start_time = start_time;
    if (end_time   !== undefined) updates.end_time   = end_time;
    if (status     !== undefined) updates.status     = status;
    if (notes      !== undefined) updates.notes      = notes;

    // Mark as manually adjusted if time/day/teacher/venue changed
    const hasScheduleFieldChange =
      teacher_id !== undefined ||
      venue_id !== undefined ||
      day !== undefined ||
      start_time !== undefined ||
      end_time !== undefined;

    if (hasScheduleFieldChange) {
      updates.status = 'manually_adjusted';

      const resolvedTeacherId = updates.teacher_id ?? existing.teacher_id;
      const resolvedVenueId   = updates.venue_id ?? existing.venue_id;
      const resolvedDay       = updates.day ?? existing.day;
      const resolvedStartTime = normalizeTimeValue(
        updates.start_time ?? existing.start_time
      );
      const resolvedEndTime = normalizeTimeValue(
        updates.end_time ?? existing.end_time
      );

      if (
        !resolvedTeacherId ||
        !resolvedVenueId ||
        !resolvedDay ||
        !resolvedStartTime ||
        !resolvedEndTime
      ) {
        return NextResponse.json(
          { error: 'Missing required schedule fields for update.' },
          { status: 400 }
        );
      }

      if (timeToMinutes(resolvedStartTime) >= timeToMinutes(resolvedEndTime)) {
        return NextResponse.json(
          { error: 'End time must be later than start time.' },
          { status: 400 }
        );
      }

      const availabilityIssue = await getTeacherAvailabilityIssue({
        teacherId: resolvedTeacherId,
        day: resolvedDay,
        startTime: resolvedStartTime,
        endTime: resolvedEndTime,
      });

      if (availabilityIssue) {
        const payload = buildUserFriendlyBlockPayload(
          [
            {
              type: BLOCKER_TYPES.TEACHER_UNAVAILABLE,
              description: availabilityIssue,
            },
          ],
          {
            singleMessage:
              'This move cannot be saved because the teacher is not available at that day/time.',
          }
        );

        return NextResponse.json(
          {
            error: 'Move blocked due to teacher availability.',
            user_message: payload.userMessage,
            conflict_summary: payload.summary,
            conflict_details: payload.details,
            suggestions: payload.suggestions,
            conflicts: [],
          },
          { status: 409 }
        );
      }

      let resolvedVenue = existing.venues || null;
      if (resolvedVenueId !== existing.venue_id) {
        const { data: venueRecord, error: venueError } = await supabaseAdmin
          .from('venues')
          .select('id, name, venue_type, venue_subtype')
          .eq('id', resolvedVenueId)
          .single();

        if (venueError || !venueRecord) {
          return NextResponse.json(
            { error: 'Selected venue not found.' },
            { status: 400 }
          );
        }

        resolvedVenue = venueRecord;
      }

      const { data: termEntries, error: termEntriesError } = await supabaseAdmin
        .from('schedule_entries')
        .select(`
          id,
          teacher_id,
          venue_id,
          section_id,
          day,
          start_time,
          end_time,
          session_part,
          subjects:subject_id (
            subject_type,
            required_venue_type,
            required_venue_subtype
          ),
          sections:section_id (
            year_level,
            programs:program_id (code)
          ),
          venues:venue_id (
            name,
            venue_type,
            venue_subtype
          )
        `)
        .eq('term_id', existing.term_id);

      if (termEntriesError) throw termEntriesError;

      const normalizedEntries = (termEntries || []).map((entry) => ({
        ...entry,
        subject      : entry.subjects,
        section      : entry.sections,
        venue        : entry.venues,
        year_level   : entry.sections?.year_level,
        program_code : entry.sections?.programs?.code || null,
        start_time   : normalizeTimeValue(entry.start_time),
        end_time     : normalizeTimeValue(entry.end_time),
      }));

      const proposed = {
        id,
        teacher_id   : resolvedTeacherId,
        venue_id     : resolvedVenueId,
        section_id   : existing.section_id,
        day          : resolvedDay,
        start_time   : resolvedStartTime,
        end_time     : resolvedEndTime,
        session_part : existing.session_part,
        year_level   : existing.sections?.year_level,
        program_code : existing.sections?.programs?.code || null,
        venue        : resolvedVenue,
        subject      : existing.subjects,
      };

      const conflicts = checkAllConflicts(proposed, normalizedEntries, id);

      if (conflicts.length > 0) {
        const payload = buildUserFriendlyConflictPayload(conflicts);
        return NextResponse.json(
          {
            error: 'Move blocked due to schedule conflict.',
            user_message: payload.userMessage,
            conflict_summary: payload.summary,
            conflict_details: payload.details,
            suggestions: payload.suggestions,
            conflicts,
          },
          { status: 409 }
        );
      }

      updates.start_time = resolvedStartTime;
      updates.end_time = resolvedEndTime;
    }

    updates.updated_at = new Date().toISOString();

    // ── Update Entry ──────────────────────────────────────────
    const { data, error } = await supabaseAdmin
      .from('schedule_entries')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(
      {
        message: 'Schedule entry updated successfully.',
        data,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('[PUT /api/scheduling/entries/:id] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update schedule entry.' },
      { status: 500 }
    );
  }
}

function normalizeTimeValue(value) {
  if (!value) return value;
  const raw = String(value).trim();
  if (raw.length >= 8) return raw.slice(0, 8);
  if (raw.length === 5) return `${raw}:00`;
  return raw;
}

function timeToMinutes(timeValue) {
  const [hours, minutes] = String(timeValue || '00:00').split(':').map(Number);
  return (Number(hours) || 0) * 60 + (Number(minutes) || 0);
}

function formatTimeLabel(timeValue) {
  return normalizeTimeValue(timeValue).slice(0, 5);
}

async function getTeacherAvailabilityIssue({ teacherId, day, startTime, endTime }) {
  const { data: windows, error } = await supabaseAdmin
    .from('teacher_availability')
    .select('start_time, end_time')
    .eq('teacher_id', teacherId)
    .eq('day', day);

  if (error) throw error;

  const normalizedWindows = (windows || []).map((window) => ({
    start_time: normalizeTimeValue(window.start_time),
    end_time: normalizeTimeValue(window.end_time),
  }));

  const slotStart = timeToMinutes(startTime);
  const slotEnd = timeToMinutes(endTime);

  const isWithinWindow = normalizedWindows.some((window) => {
    const winStart = timeToMinutes(window.start_time);
    const winEnd = timeToMinutes(window.end_time);
    return slotStart >= winStart && slotEnd <= winEnd;
  });

  if (isWithinWindow) {
    return null;
  }

  if (normalizedWindows.length === 0) {
    return `Teacher has no availability set on ${day}.`;
  }

  const ranges = normalizedWindows
    .map((window) => `${formatTimeLabel(window.start_time)}-${formatTimeLabel(window.end_time)}`)
    .join(', ');

  return `Teacher is not available on ${day} from ${formatTimeLabel(startTime)}-${formatTimeLabel(endTime)}. Available hours: ${ranges}.`;
}

function buildUserFriendlyConflictPayload(conflicts) {
  return buildUserFriendlyBlockPayload(conflicts, {
    multipleMessage:
      `This move cannot be saved because it creates ${conflicts.length} schedule conflicts.`,
  });
}

function buildUserFriendlyBlockPayload(blockers, options = {}) {
  if (!Array.isArray(blockers) || blockers.length === 0) {
    return {
      userMessage: 'This move cannot be saved due to schedule validation.',
      summary: '',
      details: [],
      suggestions: [],
    };
  }

  const uniqueByType = new Map();

  blockers.forEach((blocker) => {
    if (!uniqueByType.has(blocker.type)) {
      uniqueByType.set(blocker.type, blocker);
    }
  });

  const details = Array.from(uniqueByType.values()).map((conflict) => {
    const copy = CONFLICT_COPY[conflict.type] || {};
    return {
      type: conflict.type,
      title: copy.title || 'Scheduling conflict',
      description: conflict.description,
      suggestion: copy.suggestion || 'Choose another slot that does not conflict.',
    };
  });

  const suggestions = [...new Set(details.map((item) => item.suggestion))];
  const summary = details
    .map((item, index) => `${index + 1}. [${item.title}] ${item.description}`)
    .join('\n');

  const topTitle = details[0]?.title || 'Scheduling conflict';
  const userMessage =
    blockers.length === 1
      ? options.singleMessage || `This move cannot be saved due to ${topTitle.toLowerCase()}.`
      : options.multipleMessage ||
        `This move cannot be saved because it creates ${blockers.length} schedule conflicts.`;

  return {
    userMessage,
    summary,
    details,
    suggestions,
  };
}

/**
 * DELETE /api/scheduling/entries/:id
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // ── Verify Entry Exists ───────────────────────────────────
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: 'Schedule entry not found.' },
        { status: 404 }
      );
    }

    // ── Delete Entry ──────────────────────────────────────────
    const { error } = await supabaseAdmin
      .from('schedule_entries')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json(
      { message: 'Schedule entry deleted successfully.' },
      { status: 200 }
    );

  } catch (error) {
    console.error('[DELETE /api/scheduling/entries/:id] Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete schedule entry.' },
      { status: 500 }
    );
  }
}