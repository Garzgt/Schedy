import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/[id]
 * Fetch a single teacher by ID
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise

    const { data, error } = await supabaseAdmin
      .from('teachers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to fetch teacher.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/teachers/[id]
 * Update a teacher
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise
    const body = await request.json();
    const {
      name,
      employment_type,
      status,
      max_teaching_days,
      max_load_units,
      avatar_url
    } = body;

    // Validation
    if (name && !name.trim()) {
      return NextResponse.json(
        { error: 'Teacher name cannot be empty.' },
        { status: 400 }
      );
    }

    if (employment_type && !['full_time', 'part_time'].includes(employment_type)) {
      return NextResponse.json(
        { error: 'Invalid employment type.' },
        { status: 400 }
      );
    }

    if (max_teaching_days && (max_teaching_days < 1 || max_teaching_days > 6)) {
      return NextResponse.json(
        { error: 'Max teaching days must be between 1 and 6.' },
        { status: 400 }
      );
    }

    // Build update object
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (employment_type !== undefined) updateData.employment_type = employment_type;
    if (status !== undefined) updateData.status = status;
    if (max_teaching_days !== undefined) updateData.max_teaching_days = max_teaching_days;
    if (max_load_units !== undefined) updateData.max_load_units = max_load_units;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

    const { data, error } = await supabaseAdmin
      .from('teachers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to update teacher.' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/teachers/[id]
 * Delete a teacher (check references first)
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise

    // Check if teacher has availability records
    const { data: availability, error: availError } = await supabaseAdmin
      .from('teacher_availability')
      .select('id')
      .eq('teacher_id', id)
      .limit(1);

    if (availError) throw availError;

    if (availability && availability.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete teacher. Remove availability records first.' },
        { status: 409 }
      );
    }

    // Check if teacher has subject assignments
    const { data: assignments, error: assignError } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('id')
      .eq('teacher_id', id)
      .limit(1);

    if (assignError) throw assignError;

    if (assignments && assignments.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete teacher. Remove subject assignments first.' },
        { status: 409 }
      );
    }

    // Check if teacher has schedule entries
    const { data: schedules, error: schedError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('teacher_id', id)
      .limit(1);

    if (schedError) throw schedError;

    if (schedules && schedules.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete teacher. Remove schedule entries first.' },
        { status: 409 }
      );
    }

    // Delete teacher
    const { error: deleteError } = await supabaseAdmin
      .from('teachers')
      .delete()
      .eq('id', id);

    if (deleteError) {
      if (deleteError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw deleteError;
    }

    return NextResponse.json(
      { message: 'Teacher deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to delete teacher.' },
      { status: 500 }
    );
  }
}