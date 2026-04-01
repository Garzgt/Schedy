import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const venue_type = searchParams.get('venue_type');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    let query = supabaseAdmin
      .from('venues')
      .select('*')
      .order('name', { ascending: true });

    // Apply filters
    if (venue_type) {
      query = query.eq('venue_type', venue_type);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (search) {
      query = query.ilike('name', `%${search}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/venues] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch venues' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, venue_type, venue_subtype, status, notes } = body;

    // Validation
    if (!name || !venue_type || !venue_subtype) {
      return NextResponse.json(
        { error: 'Name, venue type, and venue subtype are required' },
        { status: 400 }
      );
    }

    // Check if venue name already exists
    const { data: existing } = await supabaseAdmin
      .from('venues')
      .select('id')
      .eq('name', name)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Venue name already exists' },
        { status: 409 }
      );
    }

    // Create venue
    const { data: newVenue, error } = await supabaseAdmin
      .from('venues')
      .insert({
        name: name.trim(),
        venue_type,
        venue_subtype,
        status: status || 'active',
        notes: notes || null
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data: newVenue }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/venues] Error:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Venue name already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create venue' },
      { status: 500 }
    );
  }
}