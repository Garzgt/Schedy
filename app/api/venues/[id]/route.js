import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const { data: venue, error } = await supabaseAdmin
      .from('venues')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: venue }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/venues/[id]] Error:', error);
    return NextResponse.json(
      { error: 'Venue not found' },
      { status: 404 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, venue_type, venue_subtype, status, notes } = body;

    // Validation
    if (!name || !venue_type || !venue_subtype) {
      return NextResponse.json(
        { error: 'Name, venue type, and venue subtype are required' },
        { status: 400 }
      );
    }

    // Check if name exists for other venues
    const { data: existing } = await supabaseAdmin
      .from('venues')
      .select('id')
      .eq('name', name)
      .neq('id', id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Venue name already exists' },
        { status: 409 }
      );
    }

    // Update venue
    const { data: updatedVenue, error } = await supabaseAdmin
      .from('venues')
      .update({
        name: name.trim(),
        venue_type,
        venue_subtype,
        status: status || 'active',
        notes: notes || null
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data: updatedVenue }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/venues/[id]] Error:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Venue name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update venue' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Check if venue is used in schedule_entries
    const { data: scheduleEntries, error: checkError } = await supabaseAdmin
      .from('schedule_entries')
      .select('id')
      .eq('venue_id', id)
      .limit(1);

    if (checkError) throw checkError;

    if (scheduleEntries && scheduleEntries.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete venue that is used in schedule entries' },
        { status: 409 }
      );
    }

    // Delete venue
    const { error: deleteError } = await supabaseAdmin
      .from('venues')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    return NextResponse.json(
      { message: 'Venue deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[DELETE /api/venues/[id]] Error:', error);
    return NextResponse.json(
      { error: 'Failed to delete venue' },
      { status: 500 }
    );
  }
}