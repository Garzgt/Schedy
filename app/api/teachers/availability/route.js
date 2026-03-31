import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/availability
 * Fetch all availability records with optional teacher filter
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacher_id = searchParams.get('teacher_id');

    let query = supabaseAdmin
      .from('teacher_availability')
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url)
      `)
      .order('teacher_id', { ascending: true });

    if (teacher_id) {
      query = query.eq('teacher_id', teacher_id);
    }

    // Order by day of week properly
    const DAY_ORDER = [
      'Monday', 'Tuesday', 'Wednesday',
      'Thursday', 'Friday', 'Saturday'
    ];

    const { data, error } = await query;
    if (error) throw error;

    // Sort by day order
    const sorted = (data || []).sort((a, b) => {
      return DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
    });

    return NextResponse.json({ data: sorted }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/teachers/availability]', error);
    return NextResponse.json(
      { error: 'Failed to fetch availability records.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teachers/availability
 * Create a new availability record
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { teacher_id, day, start_time, end_time } = body;

    // Validation
    if (!teacher_id) {
      return NextResponse.json(
        { error: 'Teacher is required.' },
        { status: 400 }
      );
    }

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
      .insert([{ teacher_id, day, start_time, end_time }])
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
      throw error;
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/teachers/availability]', error);
    return NextResponse.json(
      { error: 'Failed to create availability record.' },
      { status: 500 }
    );
  }
}