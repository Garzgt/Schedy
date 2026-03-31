import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * POST /api/teachers/availability/bulk
 * Create availability records for multiple days at once
 * Body: { teacher_id, days: [], start_time, end_time }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { teacher_id, days, start_time, end_time } = body;

    // ── Basic Validation ──────────────────────────────────
    if (!teacher_id) {
      return NextResponse.json(
        { error: 'Teacher is required.' },
        { status: 400 }
      );
    }

    if (!days || !Array.isArray(days) || days.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one day.' },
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

    // ── Fetch Teacher ─────────────────────────────────────
    const { data: teacher, error: teacherError } = await supabaseAdmin
      .from('teachers')
      .select('id, name, max_teaching_days')
      .eq('id', teacher_id)
      .single();

    if (teacherError || !teacher) {
      return NextResponse.json(
        { error: 'Teacher not found.' },
        { status: 404 }
      );
    }

    // ── Check Existing Availability ───────────────────────
    const { data: existing, error: existingError } = await supabaseAdmin
      .from('teacher_availability')
      .select('id, day')
      .eq('teacher_id', teacher_id);

    if (existingError) throw existingError;

    const existingDays = (existing || []).map((r) => r.day);
    const currentCount = existingDays.length;

    // Filter out days that already have availability
    const newDays = days.filter((d) => !existingDays.includes(d));

    if (newDays.length === 0) {
      return NextResponse.json(
        { error: 'All selected days already have availability set.' },
        { status: 409 }
      );
    }

    // ── Check max_teaching_days Limit ─────────────────────
    const totalAfter = currentCount + newDays.length;

    if (totalAfter > teacher.max_teaching_days) {
      const canAdd = teacher.max_teaching_days - currentCount;
      return NextResponse.json(
        {
          error: `Cannot add ${newDays.length} days. ${teacher.name} can only teach ${teacher.max_teaching_days} day${teacher.max_teaching_days > 1 ? 's' : ''} per week. You can add ${canAdd} more day${canAdd !== 1 ? 's' : ''}.`
        },
        { status: 400 }
      );
    }

    // ── Bulk Insert ───────────────────────────────────────
    const records = newDays.map((day) => ({
      teacher_id,
      day,
      start_time,
      end_time
    }));

    const { data, error: insertError } = await supabaseAdmin
      .from('teacher_availability')
      .insert(records)
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url, departments)
      `);

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: 'Some days already have availability set.' },
          { status: 409 }
        );
      }
      throw insertError;
    }

    return NextResponse.json(
      {
        data,
        message: `Successfully added availability for ${newDays.length} day${newDays.length !== 1 ? 's' : ''}.`,
        count: newDays.length,
        days: newDays
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/teachers/availability/bulk]', error);
    return NextResponse.json(
      { error: 'Failed to create availability records.' },
      { status: 500 }
    );
  }
}