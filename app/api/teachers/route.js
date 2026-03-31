import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers
 * Fetch all teachers with optional filters
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const employment_type = searchParams.get('employment_type');
    const department = searchParams.get('department');
    const search = searchParams.get('search');

    let query = supabaseAdmin
      .from('teachers')
      .select('*')
      .order('created_at', { ascending: false });

    // Apply filters if provided
    if (status) {
      query = query.eq('status', status);
    }
    if (employment_type) {
      query = query.eq('employment_type', employment_type);
    }
    if (department) {
      query = query.contains('departments', [department]);
    }
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/teachers]', error);
    return NextResponse.json(
      { error: 'Failed to fetch teachers.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teachers
 * Create a new teacher
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      employment_type,
      status,
      max_teaching_days,
      max_load_units,
      avatar_url,
      departments
    } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Teacher name is required.' },
        { status: 400 }
      );
    }

    if (!employment_type || !['full_time', 'part_time'].includes(employment_type)) {
      return NextResponse.json(
        { error: 'Valid employment type is required.' },
        { status: 400 }
      );
    }

    if (max_teaching_days && (max_teaching_days < 1 || max_teaching_days > 6)) {
      return NextResponse.json(
        { error: 'Max teaching days must be between 1 and 6.' },
        { status: 400 }
      );
    }

    // Validate departments if provided
    const validDepartments = ['BSIT', 'BSBA', 'BEED', 'BSHM'];
    if (departments && Array.isArray(departments)) {
      const invalidDepts = departments.filter(d => !validDepartments.includes(d));
      if (invalidDepts.length > 0) {
        return NextResponse.json(
          { error: `Invalid departments: ${invalidDepts.join(', ')}` },
          { status: 400 }
        );
      }
    }

    // Insert teacher
    const { data, error } = await supabaseAdmin
      .from('teachers')
      .insert([
        {
          name: name.trim(),
          employment_type,
          status: status || 'active',
          max_teaching_days: max_teaching_days || 6,
          max_load_units: max_load_units || 24,
          avatar_url: avatar_url || null,
          departments: departments || []
        }
      ])
      .select()
      .single();

    if (error) {
      // Check for duplicate constraint
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'A teacher with this name already exists.' },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/teachers]', error);
    return NextResponse.json(
      { error: 'Failed to create teacher.' },
      { status: 500 }
    );
  }
}