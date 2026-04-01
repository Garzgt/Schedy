// app/api/scheduling/conflicts/[id]/route.js
// ============================================================
// PUT /api/scheduling/conflicts/:id
// Mark conflict as resolved
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * PUT /api/scheduling/conflicts/:id
 * Body: { is_resolved: true }
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const { is_resolved } = body;

    // Validate
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('schedule_conflicts')
      .select('id')
      .eq('id', id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: 'Conflict not found.' },
        { status: 404 }
      );
    }

    // Update
    const updates = {
      is_resolved: is_resolved === true,
    };

    if (is_resolved === true) {
      updates.resolved_at = new Date().toISOString();
    }

    const { data, error } = await supabaseAdmin
      .from('schedule_conflicts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(
      {
        message: 'Conflict updated successfully.',
        data,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[PUT /api/scheduling/conflicts/:id] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update conflict.' },
      { status: 500 }
    );
  }
}