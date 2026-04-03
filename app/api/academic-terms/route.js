import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabaseAdmin
      .from('academic_terms')
      .select('id, academic_year, semester, status, created_at, updated_at')
      .order('academic_year', { ascending: false })
      .order('semester', { ascending: true });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/academic-terms]', error);
    return NextResponse.json(
      { error: 'Failed to fetch academic terms.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { academic_year, semester, status } = body;

    // --- Validation ---
    if (!academic_year || !semester || !status) {
      return NextResponse.json(
        { error: 'Academic year, semester, and status are required.' },
        { status: 400 }
      );
    }

    const yearPattern = /^\d{4}-\d{4}$/;
    if (!yearPattern.test(academic_year)) {
      return NextResponse.json(
        { error: 'Academic year must follow the format 2025-2026.' },
        { status: 400 }
      );
    }

    if (!['1st', '2nd'].includes(semester)) {
      return NextResponse.json(
        { error: 'Semester must be 1st or 2nd.' },
        { status: 400 }
      );
    }

    if (!['active', 'inactive'].includes(status)) {
      return NextResponse.json(
        { error: 'Status must be active or inactive.' },
        { status: 400 }
      );
    }

    // --- If setting active, deactivate all others first ---
    if (status === 'active') {
      const { error: deactivateError } = await supabaseAdmin
        .from('academic_terms')
        .update({ status: 'inactive' })
        .eq('status', 'active');

      if (deactivateError) throw deactivateError;
    }

    // --- Insert new term ---
    const { data, error } = await supabaseAdmin
      .from('academic_terms')
      .insert([{ academic_year, semester, status }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'This academic year and semester combination already exists.' },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/academic-terms]', error);
    return NextResponse.json(
      { error: 'Failed to create academic term.' },
      { status: 500 }
    );
  }
}