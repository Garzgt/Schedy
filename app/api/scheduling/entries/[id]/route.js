// app/api/scheduling/entries/[id]/route.js
// ============================================================
// PUT /api/scheduling/entries/:id   (update entry)
// DELETE /api/scheduling/entries/:id (delete entry)
// ============================================================

import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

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
      .select('id')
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
    if (teacher_id || venue_id || day || start_time || end_time) {
      updates.status = 'manually_adjusted';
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