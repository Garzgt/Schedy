import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Reusable select query
const SUBJECT_SELECT = `
  id,
  subject_code,
  title,
  lec_units,
  lab_units,
  credit_units,
  year_level,
  semester,
  subject_type,
  delivery_pattern,
  required_venue_type,
  required_venue_subtype,
  duration_override_hours,
  color,
  text_color,
  notes,
  created_at,
  updated_at,
  curriculum_version:curriculum_versions(
    id,
    curriculum_name,
    version_code,
    program:programs(id, code, name)
  ),
  prerequisites:subject_prerequisites!subject_prerequisites_subject_id_fkey(
    id,
    prerequisite:subjects!subject_prerequisites_prerequisite_subject_id_fkey(
      id,
      subject_code,
      title
    )
  )
`;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const curriculumVersionId = searchParams.get('curriculum_version_id');
    const yearLevel           = searchParams.get('year_level');
    const semester            = searchParams.get('semester');
    const programCode         = searchParams.get('program_code');

    let query = supabaseAdmin
      .from('subjects')
      .select(SUBJECT_SELECT)
      .order('year_level', { ascending: true })
      .order('semester', { ascending: true })
      .order('subject_code', { ascending: true });

    // Filter by specific curriculum version
    if (curriculumVersionId) {
      query = query.eq('curriculum_version_id', curriculumVersionId);
    }

    // Filter by year level
    if (yearLevel) {
      query = query.eq('year_level', yearLevel);
    }

    // Filter by semester
    if (semester) {
      query = query.eq('semester', semester);
    }

    const { data: subjects, error } = await query;
    if (error) throw error;

    let filtered = subjects || [];

    // ✅ Filter by program_code via curriculum_version → program
    // We do this client-side after fetch because Supabase doesn't
    // support deep nested filtering on joined tables directly
    if (programCode) {
      filtered = filtered.filter(
        (s) => s.curriculum_version?.program?.code === programCode
      );
    }

    return NextResponse.json({ data: filtered });
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subjects' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      curriculum_version_id,
      subject_code,
      title,
      lec_units,
      lab_units,
      credit_units,
      year_level,
      semester,
      subject_type,
      delivery_pattern,
      required_venue_type,
      required_venue_subtype,
      duration_override_hours,
      color,
      text_color,
      notes,
      prerequisites
    } = body;

    // Validation
    if (
      !curriculum_version_id ||
      !subject_code ||
      !title ||
      !year_level ||
      !semester ||
      !subject_type ||
      !delivery_pattern
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check duplicate subject code in same curriculum version
    const { data: existing } = await supabaseAdmin
      .from('subjects')
      .select('id')
      .eq('curriculum_version_id', curriculum_version_id)
      .eq('subject_code', subject_code)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Subject code already exists in this curriculum version' },
        { status: 409 }
      );
    }

    // Insert subject
    const { data: newSubject, error } = await supabaseAdmin
      .from('subjects')
      .insert([{
        curriculum_version_id,
        subject_code,
        title,
        lec_units: parseFloat(lec_units) || 0,
        lab_units: parseFloat(lab_units) || 0,
        credit_units: parseFloat(credit_units),
        year_level,
        semester,
        subject_type,
        delivery_pattern,
        required_venue_type: required_venue_type || null,
        required_venue_subtype: required_venue_subtype || null,
        duration_override_hours: duration_override_hours
          ? parseFloat(duration_override_hours)
          : null,
        color: color || '#90CAF9',
        text_color: text_color || '#000000',
        notes: notes || null
      }])
      .select('id')
      .single();

    if (error) throw error;

    // Insert prerequisites if any
    if (prerequisites && prerequisites.length > 0) {
      const prereqRows = prerequisites.map((prereqId) => ({
        subject_id: newSubject.id,
        prerequisite_subject_id: prereqId
      }));

      const { error: prereqError } = await supabaseAdmin
        .from('subject_prerequisites')
        .insert(prereqRows);

      if (prereqError) throw prereqError;
    }

    // Fetch full subject with relations
    const { data: fullSubject, error: fetchError } = await supabaseAdmin
      .from('subjects')
      .select(SUBJECT_SELECT)
      .eq('id', newSubject.id)
      .single();

    if (fetchError) throw fetchError;

    return NextResponse.json({ data: fullSubject }, { status: 201 });
  } catch (error) {
    console.error('Error creating subject:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Subject code already exists in this curriculum version' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create subject' },
      { status: 500 }
    );
  }
}