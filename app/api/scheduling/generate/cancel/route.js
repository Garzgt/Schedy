// app/api/scheduling/generate/cancel/route.js
// ============================================================
// POST /api/scheduling/generate/cancel
// Request cancellation for an active generation run.
// ============================================================

import { NextResponse } from 'next/server';
import { requestGenerationRunCancel } from '@/lib/scheduling/generationCancellation';

export async function POST(request) {
  try {
    const body = await request.json();
    const generationRunId = String(body?.generationRunId || '').trim();

    if (!generationRunId) {
      return NextResponse.json(
        { error: 'generationRunId is required.' },
        { status: 400 }
      );
    }

    const entry = await requestGenerationRunCancel(generationRunId);

    if (!entry) {
      return NextResponse.json(
        { error: 'Unable to register cancellation request.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'Cancel request registered.',
        generationRunId,
        status: entry.status,
        cancelRequested: true,
        cancelRequestedAt: entry.cancelRequestedAt || null,
        cancelLatencyMs: entry.cancelLatencyMs ?? null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[POST /api/scheduling/generate/cancel] Error:', error);

    return NextResponse.json(
      { error: error.message || 'Failed to request generation cancellation.' },
      { status: 500 }
    );
  }
}
