// app/api/scheduling/entries/route.js
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';
import { checkAllConflicts, CONFLICT_TYPES } from '@/lib/scheduling/conflictChecker';
import { selectBestTeacher } from '@/lib/scheduling/loadBalancer';
import { findAvailableVenue } from '@/lib/scheduling/venueMapper';

const ENTRY_RELATION_SELECT = `
  *,
  subjects:subject_id (
    id,
    subject_code,
    title,
    lec_units,
    lab_units,
    credit_units,
    subject_type,
    delivery_pattern,
    required_venue_type,
    required_venue_subtype,
    color,
    text_color
  ),
  sections:section_id (
    id,
    section_name,
    year_level,
    program_id,
    programs:program_id (code, name)
  ),
  teachers:teacher_id (
    id,
    name,
    avatar_url
  ),
  venues:venue_id (
    id,
    name,
    venue_type,
    venue_subtype
  )
`;

const BLOCKER_TYPES = {
  TEACHER_UNAVAILABLE: 'teacher_unavailable',
  NO_QUALIFIED_TEACHER: 'no_qualified_teacher',
  VENUE_UNAVAILABLE: 'venue_unavailable',
  ALREADY_SCHEDULED: 'already_scheduled',
  INVALID_FLEXIBLE_PATTERN: 'invalid_flexible_pattern',
};

const CONFLICT_COPY = {
  [CONFLICT_TYPES.TEACHER_CONFLICT]: {
    title: 'Teacher overlap',
    suggestion: 'Choose another time slot or use a different qualified teacher.',
  },
  [CONFLICT_TYPES.ROOM_CONFLICT]: {
    title: 'Venue overlap',
    suggestion: 'Pick another available slot or change to an available venue.',
  },
  [CONFLICT_TYPES.SECTION_CONFLICT]: {
    title: 'Section overlap',
    suggestion: 'Move this block to a time where the section has no existing class.',
  },
  [CONFLICT_TYPES.VENUE_MISMATCH]: {
    title: 'Venue requirement mismatch',
    suggestion: 'Use a venue that matches the subject session type requirements.',
  },
  [CONFLICT_TYPES.INVALID_ASSIGNMENT]: {
    title: 'Venue restricted for this program',
    suggestion: 'Choose a venue allowed for the selected program.',
  },
  [CONFLICT_TYPES.SATURDAY_RESTRICTION]: {
    title: 'Saturday restriction',
    suggestion: 'Year 1 regular classes must be placed Monday-Friday.',
  },
  [BLOCKER_TYPES.TEACHER_UNAVAILABLE]: {
    title: 'Teacher unavailable',
    suggestion: 'Try another day/time or assign another qualified teacher.',
  },
  [BLOCKER_TYPES.NO_QUALIFIED_TEACHER]: {
    title: 'No qualified teacher',
    suggestion: 'Assign teachers to this subject for the current term first.',
  },
  [BLOCKER_TYPES.VENUE_UNAVAILABLE]: {
    title: 'No suitable venue available',
    suggestion: 'Pick another slot or free up/add a compatible venue.',
  },
  [BLOCKER_TYPES.ALREADY_SCHEDULED]: {
    title: 'Session already scheduled',
    suggestion: 'This subject session is already complete for the selected section.',
  },
  [BLOCKER_TYPES.INVALID_FLEXIBLE_PATTERN]: {
    title: 'Flexible pattern rule',
    suggestion: 'Use either 3h once or 1.5h split across 2 different days.',
  },
};

/**
 * GET /api/scheduling/entries
 * Query params:
 *   - term_id     (required)
 *   - program_id  (optional) ← NEW
 *   - section_id  (optional)
 *   - teacher_id  (optional)
 *   - venue_id    (optional)
 *   - day         (optional)
 *   - status      (optional)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const termId    = searchParams.get('term_id');
    const programId = searchParams.get('program_id');
    const yearLevel = searchParams.get('year_level');
    const sectionId = searchParams.get('section_id');
    const teacherId = searchParams.get('teacher_id');
    const venueId   = searchParams.get('venue_id');
    const day       = searchParams.get('day');
    const status    = searchParams.get('status');

    // ── Validate Required Params ──────────────────────────────
    if (!termId) {
      return NextResponse.json(
        { error: 'term_id is required.' },
        { status: 400 }
      );
    }

    // ── Build Query ───────────────────────────────────────────
    let query = supabaseAdmin
      .from('schedule_entries')
      .select(ENTRY_RELATION_SELECT)
      .eq('term_id', termId)
      .order('day', { ascending: true })
      .order('start_time', { ascending: true });

    if (sectionId) query = query.eq('section_id', sectionId);
    if (teacherId) query = query.eq('teacher_id', teacherId);
    if (venueId)   query = query.eq('venue_id', venueId);
    if (day)       query = query.eq('day', day);
    if (status)    query = query.eq('status', status);

    const { data, error } = await query;

    if (error) throw error;

    // ── Flatten Joined Data ───────────────────────────────────
    let entries = (data || []).map((entry) => ({
      ...entry,
      subject      : entry.subjects,
      section      : entry.sections,
      teacher      : entry.teachers,
      venue        : entry.venues,
      program_code : entry.sections?.programs?.code || null,
      program_name : entry.sections?.programs?.name || null,
      program_id   : entry.sections?.program_id || null,
    }));

    // ── Filter by Program (if provided) ───────────────────────
    if (programId) {
      entries = entries.filter((e) => e.program_id === programId);
    }

    if (yearLevel) {
      entries = entries.filter(
        (e) => String(e.section?.year_level || '') === String(yearLevel)
      );
    }

    return NextResponse.json(
      { data: entries },
      { status: 200 }
    );

  } catch (error) {
    console.error('[GET /api/scheduling/entries] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch schedule entries.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scheduling/entries
 * Create a manual schedule entry via drag-drop from subject pool.
 * Body:
 * {
 *   term_id,
 *   section_id,
 *   subject_id,
 *   session_part,
 *   day,
 *   start_time,
 *   end_time
 * }
 */
export async function POST(request) {
  try {
    const body = await request.json();

    const {
      term_id,
      section_id,
      subject_id,
      session_part,
      day,
      start_time,
      end_time,
    } = body;

    if (
      !term_id ||
      !section_id ||
      !subject_id ||
      !session_part ||
      !day ||
      !start_time ||
      !end_time
    ) {
      return NextResponse.json(
        { error: 'term_id, section_id, subject_id, session_part, day, start_time, and end_time are required.' },
        { status: 400 }
      );
    }

    const normalizedStart = normalizeTimeValue(start_time);
    const normalizedEnd = normalizeTimeValue(end_time);

    if (timeToMinutes(normalizedStart) >= timeToMinutes(normalizedEnd)) {
      return NextResponse.json(
        { error: 'End time must be later than start time.' },
        { status: 400 }
      );
    }

    const [
      termRes,
      sectionRes,
      subjectRes,
    ] = await Promise.all([
      supabaseAdmin
        .from('academic_terms')
        .select('id, semester')
        .eq('id', term_id)
        .single(),
      supabaseAdmin
        .from('sections')
        .select(`
          id,
          term_id,
          section_name,
          year_level,
          curriculum_version_id,
          programs:program_id (code, name)
        `)
        .eq('id', section_id)
        .single(),
      supabaseAdmin
        .from('subjects')
        .select(`
          id,
          curriculum_version_id,
          subject_code,
          title,
          year_level,
          semester,
          credit_units,
          subject_type,
          delivery_pattern,
          required_venue_type,
          required_venue_subtype,
          color,
          text_color
        `)
        .eq('id', subject_id)
        .single(),
    ]);

    if (termRes.error || !termRes.data) {
      return NextResponse.json({ error: 'Term not found.' }, { status: 404 });
    }

    if (sectionRes.error || !sectionRes.data) {
      return NextResponse.json({ error: 'Section not found.' }, { status: 404 });
    }

    if (subjectRes.error || !subjectRes.data) {
      return NextResponse.json({ error: 'Subject not found.' }, { status: 404 });
    }

    const term = termRes.data;
    const section = sectionRes.data;
    const subject = subjectRes.data;

    if (section.term_id !== term_id) {
      return NextResponse.json(
        { error: 'Section does not belong to the selected term.' },
        { status: 400 }
      );
    }

    if (String(subject.year_level) !== String(section.year_level)) {
      return NextResponse.json(
        { error: 'Subject year level does not match the selected section.' },
        { status: 400 }
      );
    }

    if (subject.curriculum_version_id !== section.curriculum_version_id) {
      return NextResponse.json(
        { error: 'Subject is not part of the selected section curriculum.' },
        { status: 400 }
      );
    }

    if (subject.semester !== term.semester) {
      return NextResponse.json(
        { error: 'Subject semester does not match the selected term.' },
        { status: 400 }
      );
    }

    if (subject.subject_type === 'nstp') {
      return NextResponse.json(
        { error: 'NSTP subjects are not manually scheduled in this table.' },
        { status: 400 }
      );
    }
    const requestedDurationMins =
      timeToMinutes(normalizedEnd) - timeToMinutes(normalizedStart);

    const { data: sectionSubjectEntries, error: sectionSubjectError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id, session_part, day, start_time, end_time')
      .eq('term_id', term_id)
      .eq('section_id', section_id)
      .eq('subject_id', subject_id);

    if (sectionSubjectError) throw sectionSubjectError;

    if (isFlexibleLectureOnlySubject(subject)) {
      if (session_part !== 'lecture') {
        return NextResponse.json(
          { error: `Invalid session_part for this subject: ${session_part}` },
          { status: 400 }
        );
      }

      const flexibleValidation = validateFlexibleLectureManualRequest({
        subject,
        section,
        day,
        requestedDurationMins,
        sectionSubjectEntries: sectionSubjectEntries || [],
      });

      if (!flexibleValidation.ok) {
        const payload = buildUserFriendlyBlockPayload([
          {
            type: flexibleValidation.type,
            description: flexibleValidation.description,
          },
        ]);

        return NextResponse.json(
          {
            error: 'Flexible pattern validation failed.',
            user_message: payload.userMessage,
            conflict_summary: payload.summary,
            conflict_details: payload.details,
            suggestions: payload.suggestions,
            conflicts: [],
          },
          { status: 409 }
        );
      }
    } else {
      const sessionSpecs = getSessionSpecsForSubject(subject);
      const specForPart = sessionSpecs.find((spec) => spec.session_part === session_part);

      if (!specForPart) {
        return NextResponse.json(
          { error: `Invalid session_part for this subject: ${session_part}` },
          { status: 400 }
        );
      }

      const expectedDurationMins = Math.round(Number(specForPart.duration_hours || 0) * 60);

      if (expectedDurationMins > 0 && requestedDurationMins !== expectedDurationMins) {
        return NextResponse.json(
          {
            error:
              `Invalid duration for ${session_part}. Expected ` +
              `${specForPart.duration_hours}h but received ` +
              `${(requestedDurationMins / 60).toFixed(1)}h.`,
          },
          { status: 400 }
        );
      }

      const scheduledCountForPart = (sectionSubjectEntries || []).filter(
        (entry) => entry.session_part === session_part
      ).length;

      if (scheduledCountForPart >= specForPart.count) {
        const payload = buildUserFriendlyBlockPayload([
          {
            type: BLOCKER_TYPES.ALREADY_SCHEDULED,
            description:
              `${subject.subject_code} ${session_part} session is already complete for ${section.section_name}.`,
          },
        ]);

        return NextResponse.json(
          {
            error: 'Session already scheduled.',
            user_message: payload.userMessage,
            conflict_summary: payload.summary,
            conflict_details: payload.details,
            suggestions: payload.suggestions,
            conflicts: [],
          },
          { status: 409 }
        );
      }
    }

    const { data: existingRaw, error: existingError } = await supabaseAdmin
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
          id,
          credit_units,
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
      .eq('term_id', term_id);

    if (existingError) throw existingError;

    const existingEntries = (existingRaw || []).map((entry) => ({
      ...entry,
      subject      : entry.subjects,
      section      : entry.sections,
      venue        : entry.venues,
      year_level   : entry.sections?.year_level,
      program_code : entry.sections?.programs?.code || null,
      start_time   : normalizeTimeValue(entry.start_time),
      end_time     : normalizeTimeValue(entry.end_time),
    }));

    const { data: assignments, error: assignmentError } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('*')
      .eq('term_id', term_id)
      .eq('subject_id', subject_id);

    if (assignmentError) throw assignmentError;

    const qualifiedTeacherIds = [...new Set((assignments || []).map((a) => a.teacher_id))];

    if (qualifiedTeacherIds.length === 0) {
      const payload = buildUserFriendlyBlockPayload([
        {
          type: BLOCKER_TYPES.NO_QUALIFIED_TEACHER,
          description: `No teacher is assigned to ${subject.subject_code} for this term.`,
        },
      ]);

      return NextResponse.json(
        {
          error: 'No qualified teacher found.',
          user_message: payload.userMessage,
          conflict_summary: payload.summary,
          conflict_details: payload.details,
          suggestions: payload.suggestions,
          conflicts: [],
        },
        { status: 409 }
      );
    }

    const [teacherRes, availabilityRes, venueRes] = await Promise.all([
      supabaseAdmin
        .from('teachers')
        .select('*')
        .in('id', qualifiedTeacherIds)
        .eq('status', 'active'),
      supabaseAdmin
        .from('teacher_availability')
        .select('*')
        .in('teacher_id', qualifiedTeacherIds),
      supabaseAdmin
        .from('venues')
        .select('*')
        .eq('status', 'active'),
    ]);

    if (teacherRes.error) throw teacherRes.error;
    if (availabilityRes.error) throw availabilityRes.error;
    if (venueRes.error) throw venueRes.error;

    const teacher = selectBestTeacher(
      subject,
      day,
      normalizedStart,
      normalizedEnd,
      term_id,
      teacherRes.data || [],
      assignments || [],
      availabilityRes.data || [],
      existingEntries
    );

    if (!teacher) {
      const payload = buildUserFriendlyBlockPayload([
        {
          type: BLOCKER_TYPES.TEACHER_UNAVAILABLE,
          description:
            `No qualified teacher is available on ${day} at ${formatTimeLabel(normalizedStart)}-${formatTimeLabel(normalizedEnd)}.`,
        },
      ]);

      return NextResponse.json(
        {
          error: 'Teacher unavailable for this slot.',
          user_message: payload.userMessage,
          conflict_summary: payload.summary,
          conflict_details: payload.details,
          suggestions: payload.suggestions,
          conflicts: [],
        },
        { status: 409 }
      );
    }

    const programCode = section.programs?.code || null;
    const venue = findAvailableVenue(
      subject,
      session_part,
      programCode,
      day,
      normalizedStart,
      normalizedEnd,
      venueRes.data || [],
      existingEntries
    );

    if (!venue) {
      const payload = buildUserFriendlyBlockPayload([
        {
          type: BLOCKER_TYPES.VENUE_UNAVAILABLE,
          description:
            `No compatible venue is available on ${day} at ${formatTimeLabel(normalizedStart)}-${formatTimeLabel(normalizedEnd)}.`,
        },
      ]);

      return NextResponse.json(
        {
          error: 'No suitable venue available.',
          user_message: payload.userMessage,
          conflict_summary: payload.summary,
          conflict_details: payload.details,
          suggestions: payload.suggestions,
          conflicts: [],
        },
        { status: 409 }
      );
    }

    const proposed = {
      teacher_id   : teacher.id,
      venue_id     : venue.id,
      section_id,
      day,
      start_time   : normalizedStart,
      end_time     : normalizedEnd,
      session_part,
      year_level   : section.year_level,
      program_code : programCode,
      subject,
      venue,
    };

    const conflicts = checkAllConflicts(proposed, existingEntries);
    if (conflicts.length > 0) {
      const payload = buildUserFriendlyBlockPayload(conflicts);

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

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('schedule_entries')
      .insert({
        term_id,
        section_id,
        subject_id,
        teacher_id: teacher.id,
        venue_id: venue.id,
        day,
        start_time: normalizedStart,
        end_time: normalizedEnd,
        session_part,
        status: 'manually_adjusted',
      })
      .select(ENTRY_RELATION_SELECT)
      .single();

    if (insertError) throw insertError;

    const entry = {
      ...inserted,
      subject      : inserted.subjects,
      section      : inserted.sections,
      teacher      : inserted.teachers,
      venue        : inserted.venues,
      program_code : inserted.sections?.programs?.code || null,
      program_name : inserted.sections?.programs?.name || null,
      program_id   : inserted.sections?.program_id || null,
    };

    return NextResponse.json(
      {
        message: 'Manual schedule entry created successfully.',
        data: entry,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/scheduling/entries] Error:', error);
    return NextResponse.json(
      { error: 'Failed to create schedule entry.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/scheduling/entries
 * Query params:
 *   - term_id (required)
 *   - scope: whole_term | program | section | year_level (required)
 *   - program_id (required if scope=program)
 *   - section_id (required if scope=section)
 *   - year_level (required if scope=year_level)
 */
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);

    const termId = searchParams.get('term_id');
    const scope = searchParams.get('scope');
    const programId = searchParams.get('program_id');
    const sectionId = searchParams.get('section_id');
    const yearLevel = searchParams.get('year_level');

    if (!termId) {
      return NextResponse.json(
        { error: 'term_id is required.' },
        { status: 400 }
      );
    }

    if (!scope) {
      return NextResponse.json(
        { error: 'scope is required.' },
        { status: 400 }
      );
    }

    const validScopes = ['whole_term', 'program', 'section', 'year_level'];
    if (!validScopes.includes(scope)) {
      return NextResponse.json(
        { error: `Invalid scope. Must be one of: ${validScopes.join(', ')}.` },
        { status: 400 }
      );
    }

    if (scope === 'program' && !programId) {
      return NextResponse.json(
        { error: 'program_id is required for program scope.' },
        { status: 400 }
      );
    }

    if (scope === 'section' && !sectionId) {
      return NextResponse.json(
        { error: 'section_id is required for section scope.' },
        { status: 400 }
      );
    }

    if (scope === 'year_level' && !yearLevel) {
      return NextResponse.json(
        { error: 'year_level is required for year_level scope.' },
        { status: 400 }
      );
    }

    if (scope === 'whole_term') {
      const { data: deletedEntries, error: deleteError } = await supabaseAdmin
        .from('schedule_entries')
        .delete()
        .eq('term_id', termId)
        .select('id');

      if (deleteError) throw deleteError;

      return NextResponse.json(
        {
          message: 'Whole term schedule entries deleted successfully.',
          deletedCount: deletedEntries?.length || 0,
        },
        { status: 200 }
      );
    }

    let targetSectionIds = [];

    if (scope === 'section') {
      targetSectionIds = [sectionId];
    } else {
      let sectionQuery = supabaseAdmin
        .from('sections')
        .select('id')
        .eq('term_id', termId);

      if (scope === 'program') {
        sectionQuery = sectionQuery.eq('program_id', programId);
      }

      if (scope === 'year_level') {
        sectionQuery = sectionQuery.eq('year_level', yearLevel);
      }

      const { data: sections, error: sectionError } = await sectionQuery;

      if (sectionError) throw sectionError;

      targetSectionIds = (sections || []).map((section) => section.id);
    }

    if (targetSectionIds.length === 0) {
      return NextResponse.json(
        { message: 'No schedule entries matched the selection.', deletedCount: 0 },
        { status: 200 }
      );
    }

    const { data: deletedEntries, error: deleteError } = await supabaseAdmin
      .from('schedule_entries')
      .delete()
      .eq('term_id', termId)
      .in('section_id', targetSectionIds)
      .select('id');

    if (deleteError) throw deleteError;

    return NextResponse.json(
      {
        message: 'Schedule entries deleted successfully.',
        deletedCount: deletedEntries?.length || 0,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/scheduling/entries] Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete schedule entries.' },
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

function getSessionSpecsForSubject(subject) {
  const creditUnits = Number(subject.credit_units || 0);

  if (subject.subject_type === 'lecture_lab') {
    if (subject.delivery_pattern === 'combined_lec_lab') {
      return [{ session_part: 'combined', count: 1, duration_hours: 5 }];
    }

    return [
      { session_part: 'lecture', count: 1, duration_hours: 2 },
      { session_part: 'lab', count: 1, duration_hours: 3 },
    ];
  }

  if (subject.subject_type === 'lecture_only') {
    if (subject.delivery_pattern === 'split_lecture_only') {
      return [{ session_part: 'lecture', count: 2, duration_hours: 1.5 }];
    }

    return [{ session_part: 'lecture', count: 1, duration_hours: 3 }];
  }

  if (subject.subject_type === 'pe') {
    return [{ session_part: 'lecture', count: 1, duration_hours: 2 }];
  }

  if (subject.subject_type === 'ojt') {
    return [{ session_part: 'ojt', count: 1, duration_hours: 6 }];
  }

  if (subject.subject_type === 'practicum') {
    if (creditUnits === 6) {
      return [{ session_part: 'practicum', count: 1, duration_hours: 6 }];
    }

    return [{ session_part: 'practicum', count: creditUnits >= 9 ? 3 : 2, duration_hours: 3 }];
  }

  if (subject.subject_type === 'internship') {
    return [{ session_part: 'internship', count: 2, duration_hours: 3 }];
  }

  if (subject.subject_type === 'field_study') {
    return [{ session_part: 'field_study', count: 2, duration_hours: 3 }];
  }

  return [{ session_part: 'lecture', count: 1, duration_hours: 3 }];
}

function isFlexibleLectureOnlySubject(subject) {
  return subject.subject_type === 'lecture_only' && subject.delivery_pattern === 'flexible';
}

function getEntryDurationMinutes(entry) {
  const start = normalizeTimeValue(entry.start_time);
  const end = normalizeTimeValue(entry.end_time);
  return Math.max(0, timeToMinutes(end) - timeToMinutes(start));
}

function validateFlexibleLectureManualRequest({
  subject,
  section,
  day,
  requestedDurationMins,
  sectionSubjectEntries,
}) {
  const lectureEntries = (sectionSubjectEntries || []).filter(
    (entry) => entry.session_part === 'lecture'
  );

  const totalScheduledMinutes = lectureEntries.reduce(
    (sum, entry) => sum + getEntryDurationMinutes(entry),
    0
  );

  const remainingMinutes = 180 - totalScheduledMinutes;

  if (remainingMinutes <= 0) {
    return {
      ok: false,
      type: BLOCKER_TYPES.ALREADY_SCHEDULED,
      description:
        `${subject.subject_code} lecture sessions are already complete for ${section.section_name}.`,
    };
  }

  if (![90, 180].includes(requestedDurationMins)) {
    return {
      ok: false,
      type: BLOCKER_TYPES.INVALID_FLEXIBLE_PATTERN,
      description:
        `${subject.subject_code} flexible lectures must be scheduled as either 3h once or 1.5h split blocks.`,
    };
  }

  if (requestedDurationMins > remainingMinutes) {
    return {
      ok: false,
      type: BLOCKER_TYPES.INVALID_FLEXIBLE_PATTERN,
      description:
        `${subject.subject_code} has only ${(remainingMinutes / 60).toFixed(1)}h remaining this week.`,
    };
  }

  if (totalScheduledMinutes === 90) {
    if (requestedDurationMins !== 90) {
      return {
        ok: false,
        type: BLOCKER_TYPES.INVALID_FLEXIBLE_PATTERN,
        description:
          `${subject.subject_code} already has one 1.5h session. Add one more 1.5h block to complete it.`,
      };
    }

    const firstSplitEntry = lectureEntries.find((entry) => getEntryDurationMinutes(entry) === 90);
    if (firstSplitEntry?.day && firstSplitEntry.day === day) {
      return {
        ok: false,
        type: BLOCKER_TYPES.INVALID_FLEXIBLE_PATTERN,
        description:
          `${subject.subject_code} split flexible sessions must be on different days.`,
      };
    }
  }

  return { ok: true };
}

function buildUserFriendlyBlockPayload(blockers) {
  const uniqueByType = new Map();

  blockers.forEach((blocker) => {
    if (!uniqueByType.has(blocker.type)) {
      uniqueByType.set(blocker.type, blocker);
    }
  });

  const details = Array.from(uniqueByType.values()).map((item) => {
    const copy = CONFLICT_COPY[item.type] || {};
    return {
      type: item.type,
      title: copy.title || 'Scheduling blocker',
      description: item.description,
      suggestion: copy.suggestion || 'Choose a different valid slot.',
    };
  });

  const summary = details
    .map((item, index) => `${index + 1}. [${item.title}] ${item.description}`)
    .join('\n');

  const suggestions = [...new Set(details.map((item) => item.suggestion))];
  const firstTitle = details[0]?.title || 'scheduling blocker';
  const userMessage =
    blockers.length === 1
      ? `This schedule block cannot be saved due to ${firstTitle.toLowerCase()}.`
      : `This schedule block cannot be saved because it creates ${blockers.length} validation issues.`;

  return {
    userMessage,
    summary,
    details,
    suggestions,
  };
}