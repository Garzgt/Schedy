// app/api/scheduling/conflicts/route.js
// ============================================================
// GET /api/scheduling/conflicts
// Fetch schedule conflicts with filters
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/scheduling/conflicts
 * Query params:
 *   - term_id    (required)
 *   - is_resolved (optional: true/false)
 *   - conflict_type (optional)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const termId       = searchParams.get('term_id');
    const isResolved   = searchParams.get('is_resolved');
    const conflictType = searchParams.get('conflict_type');

    // ── Validate Required Params ──────────────────────────────
    if (!termId) {
      return NextResponse.json(
        { error: 'term_id is required.' },
        { status: 400 }
      );
    }

    // ── Build Query ───────────────────────────────────────────
    let query = supabaseAdmin
      .from('schedule_conflicts')
      .select(`
        *,
        entry_a:entry_a_id (
          id,
          day,
          start_time,
          end_time,
          subjects:subject_id (subject_code, title),
          sections:section_id (section_name),
          teachers:teacher_id (name),
          venues:venue_id (name)
        ),
        entry_b:entry_b_id (
          id,
          day,
          start_time,
          end_time,
          subjects:subject_id (subject_code, title),
          sections:section_id (section_name),
          teachers:teacher_id (name),
          venues:venue_id (name)
        )
      `)
      .eq('term_id', termId)
      .order('created_at', { ascending: false });

    if (isResolved !== null && isResolved !== undefined) {
      const resolvedBool = isResolved === 'true';
      query = query.eq('is_resolved', resolvedBool);
    }

    if (conflictType) {
      query = query.eq('conflict_type', conflictType);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(
      { data: data || [] },
      { status: 200 }
    );

  } catch (error) {
    console.error('[GET /api/scheduling/conflicts] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conflicts.' },
      { status: 500 }
    );
  }
}