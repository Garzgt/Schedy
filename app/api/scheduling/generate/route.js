// app/api/scheduling/generate/route.js
// ============================================================
// POST /api/scheduling/generate
// Trigger schedule generation
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';
import { generateSchedule } from '@/lib/scheduling/engine';

/**
 * POST /api/scheduling/generate
 * Body: {
 *   termId           : string,
 *   scope            : string,
 *   scopeTarget      : object,
 *   regenerationMode : string,
 *   strategy         : string
 * }
 */
export async function POST(request) {
  try {
    const body = await request.json();

    const {
      termId,
      scope             = 'program',
      scopeTarget       = {},
      regenerationMode  = 'generate_unscheduled',
      strategy          = 'auto_best',
    } = body;

    // ── Validate Input ────────────────────────────────────────
    if (!termId) {
      return NextResponse.json(
        { error: 'termId is required.' },
        { status: 400 }
      );
    }

    const validScopes = [
      'single_section',
      'multiple_sections',
      'year_level',
      'program',
      'whole_term',
    ];

    if (!validScopes.includes(scope)) {
      return NextResponse.json(
        { error: `Invalid scope. Must be one of: ${validScopes.join(', ')}` },
        { status: 400 }
      );
    }

    const validModes = [
      'generate_unscheduled',
      'replace_section',
      'full_regeneration',
    ];

    if (!validModes.includes(regenerationMode)) {
      return NextResponse.json(
        { error: `Invalid regenerationMode. Must be one of: ${validModes.join(', ')}` },
        { status: 400 }
      );
    }

    if (regenerationMode === 'full_regeneration' && scope !== 'whole_term') {
      return NextResponse.json(
        {
          error:
            'full_regeneration can only be used with whole_term scope. ' +
            'Use replace_section for scoped regeneration.',
        },
        { status: 400 }
      );
    }

    const validStrategies = [
      'auto_best',
      'year_desc_constraints',
      'constraints_only',
      'year_asc_constraints',
      'year_desc_reverse_subjects',
    ];

    if (!validStrategies.includes(strategy)) {
      return NextResponse.json(
        { error: `Invalid strategy. Must be one of: ${validStrategies.join(', ')}` },
        { status: 400 }
      );
    }

    // ── Verify Term Exists ────────────────────────────────────
    const { data: term, error: termError } = await supabaseAdmin
      .from('academic_terms')
      .select('id, academic_year, semester, status')
      .eq('id', termId)
      .single();

    if (termError || !term) {
      return NextResponse.json(
        { error: 'Term not found.' },
        { status: 404 }
      );
    }

    // ── Validate Scope Target ─────────────────────────────────
    if (scope === 'single_section' && !scopeTarget.section_id) {
      return NextResponse.json(
        { error: 'section_id required for single_section scope.' },
        { status: 400 }
      );
    }

    if (scope === 'multiple_sections' && (!scopeTarget.section_ids || scopeTarget.section_ids.length === 0)) {
      return NextResponse.json(
        { error: 'section_ids array required for multiple_sections scope.' },
        { status: 400 }
      );
    }

    if (scope === 'year_level' && (!scopeTarget.year_level || !scopeTarget.program_id)) {
      return NextResponse.json(
        { error: 'year_level and program_id required for year_level scope.' },
        { status: 400 }
      );
    }

    if (scope === 'program' && !scopeTarget.program_id) {
      return NextResponse.json(
        { error: 'program_id required for program scope.' },
        { status: 400 }
      );
    }

    // ── Run Generation Engine ─────────────────────────────────
    console.log('[POST /api/scheduling/generate] Starting generation...');
    console.log('  Term ID:', termId);
    console.log('  Scope:', scope);
    console.log('  Scope Target:', scopeTarget);
    console.log('  Regeneration Mode:', regenerationMode);
    console.log('  Strategy:', strategy);

    const result = await generateSchedule({
      termId,
      scope,
      scopeTarget,
      regenerationMode,
      strategy,
    });

    console.log('[POST /api/scheduling/generate] Generation complete.');
    console.log('  Entries Generated:', result.total_entries_generated);
    console.log('  Conflicts Detected:', result.total_conflicts_detected);
    console.log('  Unassigned:', result.total_unassigned);

    return NextResponse.json(
      {
        message: 'Schedule generation complete.',
        data: result,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('[POST /api/scheduling/generate] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate schedule.' },
      { status: 500 }
    );
  }
}