import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    const { data: versions, error } = await supabaseAdmin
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
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data: versions });
  } catch (error) {
    console.error('Error fetching curriculum versions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch curriculum versions' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { program_id, curriculum_name, version_code, effective_year, is_active } = body;

    // Validation
    if (!program_id || !curriculum_name || !version_code || !effective_year) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if version_code already exists
    const { data: existing } = await supabaseAdmin
      .from('curriculum_versions')
      .select('id')
      .eq('version_code', version_code)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Version code already exists' },
        { status: 409 }
      );
    }

    // Insert new version
    const { data: newVersion, error } = await supabaseAdmin
      .from('curriculum_versions')
      .insert([{
        program_id,
        curriculum_name,
        version_code,
        effective_year: parseInt(effective_year),
        is_active: is_active || true
      }])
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

    return NextResponse.json({ data: newVersion }, { status: 201 });
  } catch (error) {
    console.error('Error creating curriculum version:', error);
    
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Version code already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create curriculum version' },
      { status: 500 }
    );
  }
}