import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * GET /api/teachers/[id]
 * Fetch a single teacher by ID
 */
export async function GET(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise

    const { data, error } = await supabaseAdmin
      .from('teachers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to fetch teacher.' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/teachers/[id]
 * Update a teacher
 */
export async function PUT(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise
    const body = await request.json();
    const {
      name,
      employment_type,
      status,
      max_teaching_days,
      max_load_units,
      avatar_url,
      departments
    } = body;

    // Validation
    if (name && !name.trim()) {
      return NextResponse.json(
        { error: 'Teacher name cannot be empty.' },
        { status: 400 }
      );
    }

    if (employment_type && !['full_time', 'part_time'].includes(employment_type)) {
      return NextResponse.json(
        { error: 'Invalid employment type.' },
        { status: 400 }
      );
    }

    if (max_teaching_days && (max_teaching_days < 1 || max_teaching_days > 6)) {
      return NextResponse.json(
        { error: 'Max teaching days must be between 1 and 6.' },
        { status: 400 }
      );
    }

    // Validate departments if provided
    const validDepartments = ['BSIT', 'BSBA', 'BEED', 'BSHM'];
    if (departments && Array.isArray(departments)) {
      const invalidDepts = departments.filter(d => !validDepartments.includes(d));
      if (invalidDepts.length > 0) {
        return NextResponse.json(
          { error: `Invalid departments: ${invalidDepts.join(', ')}` },
          { status: 400 }
        );
      }
    }

    // Build update object
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (employment_type !== undefined) updateData.employment_type = employment_type;
    if (status !== undefined) updateData.status = status;
    if (max_teaching_days !== undefined) updateData.max_teaching_days = max_teaching_days;
    if (max_load_units !== undefined) updateData.max_load_units = max_load_units;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;
    if (departments !== undefined) updateData.departments = departments;

    const { data, error } = await supabaseAdmin
      .from('teachers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to update teacher.' },
      { status: 500 }
    );
  }
}
/**
 * DELETE /api/teachers/[id]
 * Delete a teacher (with optional cascade delete)
 * Query param: ?force=true to cascade delete all related records
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params; // Next.js 15+ - params is a Promise
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    // Get teacher details first
    const { data: teacher, error: teacherError } = await supabaseAdmin
      .from('teachers')
      .select('name')
      .eq('id', id)
      .single();

    if (teacherError) {
      if (teacherError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw teacherError;
    }

    // Count all related records
    const { count: availabilityCount } = await supabaseAdmin
      .from('teacher_availability')
      .select('*', { count: 'exact', head: true })
      .eq('teacher_id', id);

    const { count: assignmentsCount } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .select('*', { count: 'exact', head: true })
      .eq('teacher_id', id);

    const { count: schedulesCount } = await supabaseAdmin
      .from('schedule_entries')
      .select('*', { count: 'exact', head: true })
      .eq('teacher_id', id);

    const totalRecords = (availabilityCount || 0) + (assignmentsCount || 0) + (schedulesCount || 0);

    // If there are related records and force=false, return details
    if (totalRecords > 0 && !force) {
      return NextResponse.json(
        {
          hasReferences: true,
          teacher: teacher.name,
          references: {
            availability: availabilityCount || 0,
            assignments: assignmentsCount || 0,
            schedules: schedulesCount || 0,
            total: totalRecords
          }
        },
        { status: 409 }
      );
    }

    // If force=true, cascade delete all related records
    if (force && totalRecords > 0) {
      // Delete availability records
      if (availabilityCount > 0) {
        const { error: availDelError } = await supabaseAdmin
          .from('teacher_availability')
          .delete()
          .eq('teacher_id', id);
        if (availDelError) throw availDelError;
      }

      // Delete subject assignments
      if (assignmentsCount > 0) {
        const { error: assignDelError } = await supabaseAdmin
          .from('teacher_subject_assignments')
          .delete()
          .eq('teacher_id', id);
        if (assignDelError) throw assignDelError;
      }

      // Delete schedule entries
      if (schedulesCount > 0) {
        const { error: schedDelError } = await supabaseAdmin
          .from('schedule_entries')
          .delete()
          .eq('teacher_id', id);
        if (schedDelError) throw schedDelError;
      }
    }

    // Delete the teacher
    const { error: deleteError } = await supabaseAdmin
      .from('teachers')
      .delete()
      .eq('id', id);

    if (deleteError) {
      if (deleteError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Teacher not found.' },
          { status: 404 }
        );
      }
      throw deleteError;
    }

    return NextResponse.json(
      {
        message: force
          ? `Teacher and ${totalRecords} related record(s) deleted successfully.`
          : 'Teacher deleted successfully.'
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/teachers/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to delete teacher.' },
      { status: 500 }
    );
  }
}