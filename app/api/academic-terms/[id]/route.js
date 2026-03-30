import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

export async function PUT(request, { params }) {
  try {
    // ✅ Await params first (Next.js 15+)
    const { id } = await params;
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
        .eq('status', 'active')
        .neq('id', id);

      if (deactivateError) throw deactivateError;
    }

    // --- Update term ---
    const { data, error } = await supabaseAdmin
      .from('academic_terms')
      .update({ academic_year, semester, status })
      .eq('id', id)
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

    if (!data) {
      return NextResponse.json(
        { error: 'Academic term not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/academic-terms/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to update academic term.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    // ✅ Await params first (Next.js 15+)
    const { id } = await params;

    // --- Check if term is referenced by sections ---
    const { data: sections, error: sectionError } = await supabaseAdmin
      .from('sections')
      .select('id')
      .eq('term_id', id)
      .limit(1);

    if (sectionError) throw sectionError;

    if (sections && sections.length > 0) {
      return NextResponse.json(
        { error: 'This term cannot be deleted because it has sections linked to it.' },
        { status: 409 }
      );
    }

    // --- Check if term is referenced by schedule entries ---
    const { data: entries, error: entryError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('term_id', id)
      .limit(1);

    if (entryError) throw entryError;

    if (entries && entries.length > 0) {
      return NextResponse.json(
        { error: 'This term cannot be deleted because it has schedule entries linked to it.' },
        { status: 409 }
      );
    }

    // --- Check if term is referenced by teacher subject assignments ---
    const { data: assignments, error: assignmentError } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('id')
      .eq('term_id', id)
      .limit(1);

    if (assignmentError) throw assignmentError;

    if (assignments && assignments.length > 0) {
      return NextResponse.json(
        { error: 'This term cannot be deleted because it has teacher assignments linked to it.' },
        { status: 409 }
      );
    }

    // --- Delete term ---
    const { error } = await supabaseAdmin
      .from('academic_terms')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json(
      { message: 'Academic term deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/academic-terms/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to delete academic term.' },
      { status: 500 }
    );
  }
}