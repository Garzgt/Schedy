import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/availability
 * Fetch all availability records with optional filters:
 * - teacher_id: specific teacher
 * - search: filter by teacher name
 * - department: filter by department (BSIT, BSBA, BEED, BSHM)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacher_id = searchParams.get('teacher_id');
    const search = searchParams.get('search');
    const department = searchParams.get('department');

    let query = supabaseAdmin
      .from('teacher_availability')
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url, departments)
      `)
      .order('teacher_id', { ascending: true });

    // Filter by specific teacher
    if (teacher_id) {
      query = query.eq('teacher_id', teacher_id);
    }

    const { data, error } = await query;
    if (error) throw error;

    let filtered = data || [];

    // Filter by search (teacher name)
    if (search && search.trim() !== '') {
      const searchLower = search.toLowerCase().trim();
      filtered = filtered.filter(record => 
        record.teacher?.name?.toLowerCase().includes(searchLower)
      );
    }

    // Filter by department
    if (department && department !== 'all') {
      filtered = filtered.filter(record => 
        record.teacher?.departments?.includes(department)
      );
    }

    // Order by day of week properly
    const DAY_ORDER = [
      'Monday', 'Tuesday', 'Wednesday',
      'Thursday', 'Friday', 'Saturday'
    ];

    // Sort by day order
    const sorted = filtered.sort((a, b) => {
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
 * VALIDATES: max_teaching_days limit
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

    // ✅ Check max_teaching_days limit
    const { data: teacher, error: teacherError } = await supabaseAdmin
      .from('teachers')
      .select('max_teaching_days')
      .eq('id', teacher_id)
      .single();

    if (teacherError || !teacher) {
      return NextResponse.json(
        { error: 'Teacher not found.' },
        { status: 404 }
      );
    }

    // Count current availability days for this teacher
    const { data: existingAvailability, error: countError } = await supabaseAdmin
      .from('teacher_availability')
      .select('id')
      .eq('teacher_id', teacher_id);

    if (countError) throw countError;

    const currentDayCount = existingAvailability?.length || 0;

    // Check if adding this day would exceed the limit
    if (currentDayCount >= teacher.max_teaching_days) {
      return NextResponse.json(
        { 
          error: `This teacher can only teach ${teacher.max_teaching_days} day${teacher.max_teaching_days > 1 ? 's' : ''} per week. They already have ${currentDayCount} day${currentDayCount > 1 ? 's' : ''} set.`
        },
        { status: 400 }
      );
    }

    // Insert the new availability record
    const { data, error } = await supabaseAdmin
      .from('teacher_availability')
      .insert([{ teacher_id, day, start_time, end_time }])
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url, departments)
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