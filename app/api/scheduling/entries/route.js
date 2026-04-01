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