import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const SECTION_SELECT = `
  id,
  section_name,
  year_level,
  status,
  saturday_blocked,
  created_at,
  updated_at,
  term:academic_terms(id, academic_year, semester, status),
  program:programs(id, code, name),
  curriculum_version:curriculum_versions(id, curriculum_name, version_code)
`;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const termId = searchParams.get('term_id');
    const programId = searchParams.get('program_id');
    const yearLevel = searchParams.get('year_level');
    const status = searchParams.get('status');

    let query = supabaseAdmin
      .from('sections')
      .select(SECTION_SELECT)
      .order('program_id', { ascending: true })
      .order('year_level', { ascending: true })
      .order('section_name', { ascending: true });

    if (termId) query = query.eq('term_id', termId);
    if (programId) query = query.eq('program_id', programId);
    if (yearLevel) query = query.eq('year_level', yearLevel);
    if (status) query = query.eq('status', status);

    const { data: sections, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data: sections });
  } catch (error) {
    console.error('Error fetching sections:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sections' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      term_id,
      program_id,
      curriculum_version_id,
      year_level,
      section_name,
      status
    } = body;

    // Validation
    if (!term_id || !program_id || !curriculum_version_id || !year_level || !section_name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check duplicate section name in same term
    const { data: existing } = await supabaseAdmin
      .from('sections')
      .select('id')
      .eq('term_id', term_id)
      .eq('section_name', section_name)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Section name already exists in this term' },
        { status: 409 }
      );
    }

    // Auto-set saturday_blocked based on year level
    const saturday_blocked = year_level === '1';

    const { data: newSection, error } = await supabaseAdmin
      .from('sections')
      .insert([{
        term_id,
        program_id,
        curriculum_version_id,
        year_level,
        section_name: section_name.trim().toUpperCase(),
        status: status || 'active',
        saturday_blocked
      }])
      .select(SECTION_SELECT)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: newSection }, { status: 201 });
  } catch (error) {
    console.error('Error creating section:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Section name already exists in this term' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create section' },
      { status: 500 }
    );
  }
}