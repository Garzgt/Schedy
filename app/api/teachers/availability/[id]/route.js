import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * PUT /api/teachers/availability/[id]
 * Update an availability record
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { day, start_time, end_time } = body;

    // Validation
    if (!day) {
      return NextResponse.json(
        { error: 'Day is required.' },
        { status: 400 }
      );
    }

    if (!start_time || !end_time) {
      return NextResponse.json(
        { error: 'Start time and end time are required.' },
        { status: 400 }
      );
    }

    if (start_time >= end_time) {
      return NextResponse.json(
        { error: 'End time must be after start time.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('teacher_availability')
      .update({ day, start_time, end_time })
      .eq('id', id)
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url)
      `)
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'This teacher already has availability set for that day.' },
          { status: 409 }
        );
      }
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Availability record not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/teachers/availability/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to update availability record.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/teachers/availability/[id]
 * Delete an availability record
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    const { error } = await supabaseAdmin
      .from('teacher_availability')
      .delete()
      .eq('id', id);

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Availability record not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json(
      { message: 'Availability record deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/teachers/availability/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to delete availability record.' },
      { status: 500 }
    );
  }
}