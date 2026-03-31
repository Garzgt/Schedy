import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/academic-terms/[id]
 * Get term details with optional reference counts
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const checkRefs = searchParams.get('check_refs') === 'true';

    // Fetch term
    const { data: term, error: termError } = await supabaseAdmin
      .from('academic_terms')
      .select('*')
      .eq('id', id)
      .single();

    if (termError) {
      if (termError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Academic term not found.' },
          { status: 404 }
        );
      }
      throw termError;
    }

    // If checking references, count them
    if (checkRefs) {
      const [sectionsRes, entriesRes, assignmentsRes, conflictsRes, logsRes] = await Promise.all([
        supabaseAdmin.from('sections').select('id', { count: 'exact', head: true }).eq('term_id', id),
        supabaseAdmin.from('schedule_entries').select('id', { count: 'exact', head: true }).eq('term_id', id),
        supabaseAdmin.from('teacher_subject_assignments').select('id', { count: 'exact', head: true }).eq('term_id', id),
        supabaseAdmin.from('schedule_conflicts').select('id', { count: 'exact', head: true }).eq('term_id', id),
        supabaseAdmin.from('schedule_generation_logs').select('id', { count: 'exact', head: true }).eq('term_id', id),
      ]);

      const references = {
        sections: sectionsRes.count || 0,
        schedules: entriesRes.count || 0,
        assignments: assignmentsRes.count || 0,
        conflicts: conflictsRes.count || 0,
        logs: logsRes.count || 0,
        total: (sectionsRes.count || 0) + (entriesRes.count || 0) + 
               (assignmentsRes.count || 0) + (conflictsRes.count || 0) + 
               (logsRes.count || 0)
      };

      return NextResponse.json({ data: term, references }, { status: 200 });
    }

    return NextResponse.json({ data: term }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/academic-terms/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to fetch academic term.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/academic-terms/[id]
 * Update a term
 */
export async function PUT(request, { params }) {
  try {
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

/**
 * DELETE /api/academic-terms/[id]
 * Delete a term (normal or force with password)
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';
    const password = searchParams.get('password');

    // --- If force delete, verify admin password ---
    if (force) {
      if (!password) {
        return NextResponse.json(
          { error: 'Admin password is required for force delete.' },
          { status: 400 }
        );
      }

      // Get admin email from admin_profile
      const { data: adminProfile } = await supabaseAdmin
        .from('admin_profile')
        .select('email')
        .limit(1)
        .single();

      if (!adminProfile?.email) {
        return NextResponse.json(
          { error: 'Admin profile not found. Cannot verify password.' },
          { status: 400 }
        );
      }

      // Verify password using Supabase Auth
      const { error: signInError } = await supabaseAdmin.auth.signInWithPassword({
        email: adminProfile.email,
        password: password
      });

      if (signInError) {
        return NextResponse.json(
          { error: 'Invalid admin password.' },
          { status: 401 }
        );
      }

      // --- Force delete: cascade delete all related records ---
      
      // Delete schedule conflicts first (may reference schedule_entries)
      await supabaseAdmin
        .from('schedule_conflicts')
        .delete()
        .eq('term_id', id);

      // Delete schedule generation logs
      await supabaseAdmin
        .from('schedule_generation_logs')
        .delete()
        .eq('term_id', id);

      // Delete schedule entries
      await supabaseAdmin
        .from('schedule_entries')
        .delete()
        .eq('term_id', id);

      // Delete teacher subject assignments
      await supabaseAdmin
        .from('teacher_subject_assignments')
        .delete()
        .eq('term_id', id);

      // Delete sections
      await supabaseAdmin
        .from('sections')
        .delete()
        .eq('term_id', id);

      // Finally delete the term
      const { error: deleteError } = await supabaseAdmin
        .from('academic_terms')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      return NextResponse.json(
        { message: 'Academic term and all related records deleted successfully.' },
        { status: 200 }
      );
    }

    // --- Normal delete: check references first ---
    const { data: sections } = await supabaseAdmin
      .from('sections')
      .select('id')
      .eq('term_id', id)
      .limit(1);

    if (sections && sections.length > 0) {
      return NextResponse.json(
        { error: 'This term cannot be deleted because it has sections linked to it.' },
        { status: 409 }
      );
    }

    const { data: entries } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('term_id', id)
      .limit(1);

    if (entries && entries.length > 0) {
      return NextResponse.json(
        { error: 'This term cannot be deleted because it has schedule entries linked to it.' },
        { status: 409 }
      );
    }

    const { data: assignments } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('id')
      .eq('term_id', id)
      .limit(1);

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