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

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const { data: subject, error } = await supabaseAdmin
      .from('subjects')
      .select(SUBJECT_SELECT)
      .eq('id', id)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: subject });
  } catch (error) {
    console.error('Error fetching subject:', error);
    return NextResponse.json(
      { error: 'Subject not found' },
      { status: 404 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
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

    // Check duplicate subject code in same curriculum (exclude self)
    const { data: existing } = await supabaseAdmin
      .from('subjects')
      .select('id')
      .eq('curriculum_version_id', curriculum_version_id)
      .eq('subject_code', subject_code)
      .neq('id', id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Subject code already exists in this curriculum version' },
        { status: 409 }
      );
    }

    // Update subject
    const { error: updateError } = await supabaseAdmin
      .from('subjects')
      .update({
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
      })
      .eq('id', id);

    if (updateError) throw updateError;

    // Delete existing prerequisites and re-insert
    const { error: deletePrereqError } = await supabaseAdmin
      .from('subject_prerequisites')
      .delete()
      .eq('subject_id', id);

    if (deletePrereqError) throw deletePrereqError;

    // Insert new prerequisites
    if (prerequisites && prerequisites.length > 0) {
      const prereqRows = prerequisites.map((prereqId) => ({
        subject_id: id,
        prerequisite_subject_id: prereqId
      }));

      const { error: prereqError } = await supabaseAdmin
        .from('subject_prerequisites')
        .insert(prereqRows);

      if (prereqError) throw prereqError;
    }

    // Fetch updated subject
    const { data: updatedSubject, error: fetchError } = await supabaseAdmin
      .from('subjects')
      .select(SUBJECT_SELECT)
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    return NextResponse.json({ data: updatedSubject });
  } catch (error) {
    console.error('Error updating subject:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Subject code already exists in this curriculum version' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update subject' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    // Check if subject is used in schedule entries
    const { data: scheduleEntries } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('subject_id', id)
      .limit(1);

    if (scheduleEntries && scheduleEntries.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete subject that is used in schedule entries' },
        { status: 409 }
      );
    }

    // Check if subject is used as prerequisite by other subjects
    const { data: dependents } = await supabaseAdmin
      .from('subject_prerequisites')
      .select('id')
      .eq('prerequisite_subject_id', id)
      .limit(1);

    if (dependents && dependents.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete subject that is a prerequisite of another subject' },
        { status: 409 }
      );
    }

    // Check teacher assignments
    const { data: assignments, error: assignError } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select(`
        id,
        teacher:teachers(id, name)
      `)
      .eq('subject_id', id);

    if (assignError) throw assignError;

    // If has assignments and NOT force delete, return warning with teacher list
    if (assignments && assignments.length > 0 && !force) {
      const teacherNames = assignments.map(a => a.teacher.name);
      return NextResponse.json(
        {
          error: 'Subject has teacher assignments',
          assignments: {
            count: assignments.length,
            teachers: teacherNames
          }
        },
        { status: 409 }
      );
    }

    // FORCE DELETE: Remove all assignments first
    if (force && assignments && assignments.length > 0) {
      const { error: deleteAssignError } = await supabaseAdmin
        .from('teacher_subject_assignments')
        .delete()
        .eq('subject_id', id);

      if (deleteAssignError) throw deleteAssignError;
    }

    // Delete prerequisites of this subject
    await supabaseAdmin
      .from('subject_prerequisites')
      .delete()
      .eq('subject_id', id);

    // Delete subject
    const { error: deleteError } = await supabaseAdmin
      .from('subjects')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    return NextResponse.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    console.error('Error deleting subject:', error);
    return NextResponse.json(
      { error: 'Failed to delete subject' },
      { status: 500 }
    );
  }
}