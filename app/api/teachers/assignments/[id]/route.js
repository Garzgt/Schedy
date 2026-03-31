import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

/**
 * DELETE /api/teachers/assignments/[id]
 * Delete an assignment
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Check if assignment is used in schedule entries
    const { data: scheduleEntries, error: scheduleError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('teacher_id', (
        await supabaseAdmin
          .from('teacher_subject_assignments')
          .select('teacher_id')
          .eq('id', id)
          .single()
      ).data?.teacher_id)
      .limit(1);

    if (scheduleError) throw scheduleError;

    // Delete the assignment
    const { error: deleteError } = await supabaseAdmin
      .from('teacher_subject_assignments')
      .delete()
      .eq('id', id);

    if (deleteError) {
      if (deleteError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Assignment not found.' },
          { status: 404 }
        );
      }
      throw deleteError;
    }

    return NextResponse.json(
      { message: 'Assignment deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/teachers/assignments/[id]]', error);
    return NextResponse.json(
      { error: 'Failed to delete assignment.' },
      { status: 500 }
    );
  }
}