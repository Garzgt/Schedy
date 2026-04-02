// app/api/scheduling/entries/route.js
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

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
      .select(`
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
      `)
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
 * DELETE /api/scheduling/entries
 * Query params:
 *   - term_id (required)
 *   - scope: program | section | year_level (required)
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