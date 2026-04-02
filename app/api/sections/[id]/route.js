import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

const SECTION_SELECT = `
  id,
  term_id,
  program_id,
  curriculum_version_id,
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

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const { data: section, error } = await supabaseAdmin
      .from('sections')
      .select(SECTION_SELECT)
      .eq('id', id)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: section });
  } catch (error) {
    console.error('Error fetching section:', error);
    return NextResponse.json(
      { error: 'Section not found' },
      { status: 404 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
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

    // Check duplicate section name in same term (exclude self)
    const { data: existing } = await supabaseAdmin
      .from('sections')
      .select('id')
      .eq('term_id', term_id)
      .eq('section_name', section_name)
      .neq('id', id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Section name already exists in this term' },
        { status: 409 }
      );
    }

    // Auto-set saturday_blocked based on year level
    const saturday_blocked = year_level === '1';

    const { data: updatedSection, error } = await supabaseAdmin
      .from('sections')
      .update({
        term_id,
        program_id,
        curriculum_version_id,
        year_level,
        section_name: section_name.trim().toUpperCase(),
        status: status || 'active',
        saturday_blocked
      })
      .eq('id', id)
      .select(SECTION_SELECT)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: updatedSection });
  } catch (error) {
    console.error('Error updating section:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Section name already exists in this term' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update section' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Check if section has schedule entries
    const { data: scheduleEntries } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('section_id', id)
      .limit(1);

    if (scheduleEntries && scheduleEntries.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete section with existing schedule entries' },
        { status: 409 }
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from('sections')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    return NextResponse.json({ message: 'Section deleted successfully' });
  } catch (error) {
    console.error('Error deleting section:', error);
    return NextResponse.json(
      { error: 'Failed to delete section' },
      { status: 500 }
    );
  }
}