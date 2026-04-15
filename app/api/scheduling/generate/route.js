// app/api/scheduling/generate/route.js
// ============================================================
// POST /api/scheduling/generate
// Trigger schedule generation
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {
  generateSchedule,
  GENERATION_CANCELLED_CODE,
} from '@/lib/scheduling/engine';
import {
  registerGenerationRun,
  isGenerationRunCancelRequested,
  completeGenerationRun,
} from '@/lib/scheduling/generationCancellation';

function isTransientDatabaseConnectionError(error) {
  const message = String(error?.message || '').toLowerCase();
  const details = String(error?.details || '').toLowerCase();
  const causeMessage = String(error?.cause?.message || '').toLowerCase();
  const fullText = `${message} ${details} ${causeMessage}`;

  return (
    fullText.includes('fetch failed') ||
    fullText.includes('und_err_socket') ||
    fullText.includes('socketerror') ||
    fullText.includes('other side closed') ||
    fullText.includes('econnreset') ||
    fullText.includes('etimedout')
  );
}

/**
 * POST /api/scheduling/generate
 * Body: {
 *   termId           : string,
 *   scope            : string,
 *   scopeTarget      : object,
 *   regenerationMode : string,
 *   strategy         : string,
 *   executionProfile : 'standard' | 'fast_auto_retry',
 *   variationIteration: number,
 *   generationRunId  : string
 * }
 */
export async function POST(request) {
  let generationRunId = null;

  try {
    const body = await request.json();

    const {
      termId,
      scope             = 'program',
      scopeTarget       = {},
      regenerationMode  = 'generate_unscheduled',
      strategy          = 'auto_best',
      executionProfile  = 'standard',
      variationIteration: rawVariationIteration = 0,
      generationRunId: rawGenerationRunId,
    } = body;

    const variationIteration = Number(rawVariationIteration);

    generationRunId = String(rawGenerationRunId || '').trim() || randomUUID();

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
      'venue_pressure_constraints',
      'year_desc_constraints',
      'constraints_only',
      'constraints_reverse_subjects',
      'year_asc_constraints',
      'year_asc_reverse_subjects',
      'year_desc_reverse_subjects',
    ];

    if (!validStrategies.includes(strategy)) {
      return NextResponse.json(
        { error: `Invalid strategy. Must be one of: ${validStrategies.join(', ')}` },
        { status: 400 }
      );
    }

    const validExecutionProfiles = [
      'standard',
      'fast_auto_retry',
    ];

    if (!validExecutionProfiles.includes(executionProfile)) {
      return NextResponse.json(
        {
          error:
            `Invalid executionProfile. Must be one of: ` +
            `${validExecutionProfiles.join(', ')}`,
        },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(variationIteration) ||
      !Number.isInteger(variationIteration) ||
      variationIteration < 0
    ) {
      return NextResponse.json(
        { error: 'variationIteration must be a non-negative integer.' },
        { status: 400 }
      );
    }

    registerGenerationRun(generationRunId, {
      termId,
      scope,
      regenerationMode,
      strategy,
      executionProfile,
      variationIteration,
    });

    if (isGenerationRunCancelRequested(generationRunId)) {
      completeGenerationRun(generationRunId, 'cancelled', {
        cancelledBeforeStart: true,
      });

      return NextResponse.json(
        {
          error: 'Generation cancelled before start.',
          cancelled: true,
          generationRunId,
        },
        { status: 409 }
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
    console.log('  Execution Profile:', executionProfile);
    console.log('  Variation Iteration:', variationIteration);
    console.log('  Generation Run ID:', generationRunId);

    const result = await generateSchedule({
      termId,
      scope,
      scopeTarget,
      regenerationMode,
      strategy,
      executionProfile,
      variationIteration,
      cancellation: {
        jobId: generationRunId,
        checkCancelled: async () => isGenerationRunCancelRequested(generationRunId),
      },
    });

    completeGenerationRun(generationRunId, 'completed', {
      totalEntriesGenerated: result.total_entries_generated,
      totalConflictsDetected: result.total_conflicts_detected,
      totalUnassigned: result.total_unassigned,
    });

    console.log('[POST /api/scheduling/generate] Generation complete.');
    console.log('  Entries Generated:', result.total_entries_generated);
    console.log('  Conflicts Detected:', result.total_conflicts_detected);
    console.log('  Unassigned:', result.total_unassigned);

    return NextResponse.json(
      {
        message: 'Schedule generation complete.',
        data: {
          ...result,
          generation_run_id: generationRunId,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    if (error?.code === GENERATION_CANCELLED_CODE) {
      completeGenerationRun(generationRunId, 'cancelled', {
        cancelledAtStage: error.stage || 'runtime',
      });

      return NextResponse.json(
        {
          error: 'Generation cancelled.',
          cancelled: true,
          generationRunId,
        },
        { status: 409 }
      );
    }

    if (generationRunId) {
      completeGenerationRun(generationRunId, 'failed', {
        error: error?.message || 'Unknown generation error',
      });
    }

    if (isTransientDatabaseConnectionError(error)) {
      console.error(
        '[POST /api/scheduling/generate] Transient DB connection error:',
        error
      );

      return NextResponse.json(
        {
          error:
            'Temporary database connection interruption while generating. ' +
            'Please run Generate again. Teacher 5-day/6-day limits remain enforced.',
          transient: true,
        },
        { status: 503 }
      );
    }

    console.error('[POST /api/scheduling/generate] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate schedule.' },
      { status: 500 }
    );
  }
}