import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/assignments
 * Fetch all assignments with optional filters
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const term_id      = searchParams.get('term_id');
    const teacher_id   = searchParams.get('teacher_id');
    const program_scope = searchParams.get('program_scope');
    const search       = searchParams.get('search');
    const department   = searchParams.get('department');

    let query = supabaseAdmin
      .from('teacher_subject_assignments')
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url, departments),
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

    if (term_id)       query = query.eq('term_id', term_id);
    if (teacher_id)    query = query.eq('teacher_id', teacher_id);
    if (program_scope) query = query.eq('program_scope', program_scope);

    const { data, error } = await query;
    if (error) throw error;

    let filtered = data || [];

    // Filter by teacher name search
    if (search && search.trim() !== '') {
      const searchLower = search.toLowerCase().trim();
      filtered = filtered.filter((record) =>
        record.teacher?.name?.toLowerCase().includes(searchLower)
      );
    }

    // Filter by department
    if (department && department !== 'all') {
      filtered = filtered.filter((record) =>
        record.teacher?.departments?.includes(department)
      );
    }

    return NextResponse.json({ data: filtered }, { status: 200 });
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
 * Create one or multiple assignments at once
 * Body: { term_id, teacher_id, subject_ids: [], program_scope }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { term_id, teacher_id, subject_ids, program_scope } = body;

    // ── Validation ────────────────────────────────────────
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

    if (!subject_ids || !Array.isArray(subject_ids) || subject_ids.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one subject.' },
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

    // ── Check for existing assignments ────────────────────
    const { data: existing } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('subject_id')
      .eq('term_id', term_id)
      .eq('teacher_id', teacher_id)
      .eq('program_scope', program_scope)
      .in('subject_id', subject_ids);

    const alreadyAssigned = (existing || []).map((e) => e.subject_id);
    const newSubjectIds = subject_ids.filter(
      (id) => !alreadyAssigned.includes(id)
    );

    if (newSubjectIds.length === 0) {
      return NextResponse.json(
        { error: 'All selected subjects are already assigned to this teacher.' },
        { status: 409 }
      );
    }

    // ── Bulk Insert ───────────────────────────────────────
    const records = newSubjectIds.map((subject_id) => ({
      term_id,
      teacher_id,
      subject_id,
      program_scope
    }));

    const { data, error } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .insert(records)
      .select(`
        *,
        teacher:teachers(id, name, employment_type, status, avatar_url, departments),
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
      `);

    if (error) throw error;

    // Warn if some were skipped
    const skippedCount = alreadyAssigned.length;
    const addedCount   = data?.length || 0;

    return NextResponse.json(
      {
        data,
        message: skippedCount > 0
          ? `Assigned ${addedCount} subject${addedCount !== 1 ? 's' : ''}. ${skippedCount} already existed and were skipped.`
          : `Successfully assigned ${addedCount} subject${addedCount !== 1 ? 's' : ''}.`,
        count: addedCount,
        skipped: skippedCount
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/teachers/assignments]', error);
    return NextResponse.json(
      { error: 'Failed to create assignments.' },
      { status: 500 }
    );
  }
}