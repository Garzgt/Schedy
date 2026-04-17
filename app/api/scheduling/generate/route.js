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

function normalizeSectionDayCapRules(rawRules = []) {
  if (rawRules == null) {
    return { rules: [], error: null };
  }

  if (!Array.isArray(rawRules)) {
    return {
      rules: [],
      error: 'sectionDayCapRules must be an array when provided.',
    };
  }

  const deduped = new Map();

  for (let index = 0; index < rawRules.length; index += 1) {
    const rule = rawRules[index] || {};
    const programId = String(rule.program_id || rule.programId || '').trim();
    const programCode = String(rule.program_code || rule.programCode || '').trim();
    const yearLevel = Number(rule.year_level ?? rule.yearLevel);
    const maxDays = Number(rule.max_days_per_week ?? rule.maxDaysPerWeek);

    if (!programId) {
      return {
        rules: [],
        error: `sectionDayCapRules[${index}] requires program_id.`,
      };
    }

    if (!Number.isFinite(yearLevel) || !Number.isInteger(yearLevel) || yearLevel < 1) {
      return {
        rules: [],
        error: `sectionDayCapRules[${index}] year_level must be a positive integer.`,
      };
    }

    if (
      !Number.isFinite(maxDays) ||
      !Number.isInteger(maxDays) ||
      maxDays < 1 ||
      maxDays > 6
    ) {
      return {
        rules: [],
        error:
          `sectionDayCapRules[${index}] max_days_per_week must be an integer ` +
          'between 1 and 6.',
      };
    }

    const key = `${programId}|${yearLevel}`;

    deduped.set(key, {
      program_id: programId,
      program_code: programCode || null,
      year_level: String(yearLevel),
      max_days_per_week: maxDays,
    });
  }

  return {
    rules: [...deduped.values()],
    error: null,
  };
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
 *   sectionDayCapRules: Array<{ program_id, year_level, max_days_per_week }>,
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
      sectionDayCapRules: rawSectionDayCapRules = [],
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
      'day_cap_tightest_first',
      'session_density_first',
      'bottleneck_rescue',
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

    const {
      rules: sectionDayCapRules,
      error: sectionDayCapRuleError,
    } = normalizeSectionDayCapRules(rawSectionDayCapRules);

    if (sectionDayCapRuleError) {
      return NextResponse.json(
        { error: sectionDayCapRuleError },
        { status: 400 }
      );
    }

    await registerGenerationRun(generationRunId, {
      termId,
      scope,
      regenerationMode,
      strategy,
      executionProfile,
      variationIteration,
      sectionDayCapRulesCount: sectionDayCapRules.length,
    });

    if (await isGenerationRunCancelRequested(generationRunId)) {
      const cancelledEntry = await completeGenerationRun(generationRunId, 'cancelled', {
        cancelledBeforeStart: true,
      });

      return NextResponse.json(
        {
          error: 'Generation cancelled before start.',
          cancelled: true,
          generationRunId,
          cancelMetrics: {
            cancelRequestedAt: cancelledEntry?.cancelRequestedAt || null,
            cancelAcknowledgedAt: cancelledEntry?.cancelAcknowledgedAt || null,
            cancelLatencyMs: cancelledEntry?.cancelLatencyMs ?? null,
          },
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
    console.log('  Section Day Cap Rules:', sectionDayCapRules.length);
    console.log('  Generation Run ID:', generationRunId);

    const result = await generateSchedule({
      termId,
      scope,
      scopeTarget,
      regenerationMode,
      strategy,
      executionProfile,
      variationIteration,
      sectionDayCapRules,
      cancellation: {
        jobId: generationRunId,
        checkCancelled: async () => isGenerationRunCancelRequested(generationRunId),
      },
    });

    await completeGenerationRun(generationRunId, 'completed', {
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
      const cancelledEntry = await completeGenerationRun(generationRunId, 'cancelled', {
        cancelledAtStage: error.stage || 'runtime',
      });

      return NextResponse.json(
        {
          error: 'Generation cancelled.',
          cancelled: true,
          generationRunId,
          cancelMetrics: {
            cancelRequestedAt: cancelledEntry?.cancelRequestedAt || null,
            cancelAcknowledgedAt: cancelledEntry?.cancelAcknowledgedAt || null,
            cancelLatencyMs: cancelledEntry?.cancelLatencyMs ?? null,
          },
        },
        { status: 409 }
      );
    }

    if (generationRunId) {
      await completeGenerationRun(generationRunId, 'failed', {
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