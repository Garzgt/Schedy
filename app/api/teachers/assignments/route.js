import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/assignments
 * Fetch all assignments with optional filters
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const term_id = searchParams.get('term_id');
    const teacher_id = searchParams.get('teacher_id');
    const program_scope = searchParams.get('program_scope');

    let query = supabaseAdmin
      .from('teacher_subject_assignments')
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url),
        subject:subjects(
          id, subject_code, title, lec_units, lab_units,
          credit_units, year_level, semester, subject_type,
          color, text_color,
          curriculum_version:curriculum_versions(
            id, curriculum_name, version_code,
            program:programs(id, code, name)
          )
        ),
        term:academic_terms(id, academic_year, semester, status)
      `)
      .order('created_at', { ascending: false });

    if (term_id) query = query.eq('term_id', term_id);
    if (teacher_id) query = query.eq('teacher_id', teacher_id);
    if (program_scope) query = query.eq('program_scope', program_scope);

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/teachers/assignments]', error);
    return NextResponse.json(
      { error: 'Failed to fetch assignments.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/teachers/assignments
 * Create a new assignment
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { term_id, teacher_id, subject_id, program_scope } = body;

    // Validation
    if (!term_id) {
      return NextResponse.json(
        { error: 'Academic term is required.' },
        { status: 400 }
      );
    }

    if (!teacher_id) {
      return NextResponse.json(
        { error: 'Teacher is required.' },
        { status: 400 }
      );
    }

    if (!subject_id) {
      return NextResponse.json(
        { error: 'Subject is required.' },
        { status: 400 }
      );
    }

    if (!program_scope) {
      return NextResponse.json(
        { error: 'Program scope is required.' },
        { status: 400 }
      );
    }

    const validPrograms = ['BSIT', 'BSBA', 'BEED', 'BSHM'];
    if (!validPrograms.includes(program_scope)) {
      return NextResponse.json(
        { error: 'Invalid program scope.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .insert([{ term_id, teacher_id, subject_id, program_scope }])
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url),
        subject:subjects(
          id, subject_code, title, lec_units, lab_units,
          credit_units, year_level, semester, subject_type,
          color, text_color,
          curriculum_version:curriculum_versions(
            id, curriculum_name, version_code,
            program:programs(id, code, name)
          )
        ),
        term:academic_terms(id, academic_year, semester, status)
      `)
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'This teacher is already assigned to this subject for the selected term and program.' },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/teachers/assignments]', error);
    return NextResponse.json(
      { error: 'Failed to create assignment.' },
      { status: 500 }
    );
  }
}