import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const { data: version, error } = await supabaseAdmin
      .from('curriculum_versions')
      .select(`
        id,
        curriculum_name,
        version_code,
        effective_year,
        is_active,
        created_at,
        updated_at,
        program:programs(id, code, name)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: version });
  } catch (error) {
    console.error('Error fetching curriculum version:', error);
    return NextResponse.json(
      { error: 'Curriculum version not found' },
      { status: 404 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { program_id, curriculum_name, version_code, effective_year, is_active } = body;

    // Validation
    if (!program_id || !curriculum_name || !version_code || !effective_year) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if version_code exists for other records
    const { data: existing } = await supabaseAdmin
      .from('curriculum_versions')
      .select('id')
      .eq('version_code', version_code)
      .neq('id', id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Version code already exists' },
        { status: 409 }
      );
    }

    // Update version
    const { data: updatedVersion, error } = await supabaseAdmin
      .from('curriculum_versions')
      .update({
        program_id,
        curriculum_name,
        version_code,
        effective_year: parseInt(effective_year),
        is_active: is_active !== undefined ? is_active : true
      })
      .eq('id', id)
      .select(`
        id,
        curriculum_name,
        version_code,
        effective_year,
        is_active,
        created_at,
        updated_at,
        program:programs(id, code, name)
      `)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: updatedVersion });
  } catch (error) {
    console.error('Error updating curriculum version:', error);
    
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Version code already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update curriculum version' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Check if version has subjects
    const { data: subjects, error: checkError } = await supabaseAdmin
      .from('subjects')
      .select('id')
      .eq('curriculum_version_id', id)
      .limit(1);

    if (checkError) throw checkError;

    if (subjects && subjects.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete curriculum version with existing subjects' },
        { status: 409 }
      );
    }

    // Check if version has sections
    const { data: sections, error: sectionCheckError } = await supabaseAdmin
      .from('sections')
      .select('id')
      .eq('curriculum_version_id', id)
      .limit(1);

    if (sectionCheckError) throw sectionCheckError;

    if (sections && sections.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete curriculum version linked to sections' },
        { status: 409 }
      );
    }

    // Delete version
    const { error: deleteError } = await supabaseAdmin
      .from('curriculum_versions')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    return NextResponse.json({ message: 'Curriculum version deleted successfully' });
  } catch (error) {
    console.error('Error deleting curriculum version:', error);
    return NextResponse.json(
      { error: 'Failed to delete curriculum version' },
      { status: 500 }
    );
  }
}