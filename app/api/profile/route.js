
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

// Helper to get authenticated user
async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) {
    return null;
  }
  
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { data: profile, error } = await supabaseAdmin
      .from('admin_profile')
      .select('id, full_name, email, avatar_url, updated_at')
      .eq('id', user.id)
      .single();

    if (error) throw error;

    return NextResponse.json({ data: profile }, { status: 200 });
  } catch (error) {
    console.error('[GET /api/profile] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const user = await getAuthenticatedUser();
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { full_name, email, avatar_url } = body;

    // Validation
    if (!full_name || !full_name.trim()) {
      return NextResponse.json(
        { error: 'Full name is required' },
        { status: 400 }
      );
    }

    if (!email || !email.trim()) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Update profile
    const { data: updatedProfile, error } = await supabaseAdmin
      .from('admin_profile')
      .update({
        full_name: full_name.trim(),
        email: email.trim(),
        avatar_url: avatar_url || null
      })
      .eq('id', user.id)
      .select('id, full_name, email, avatar_url, updated_at')
      .single();

    if (error) throw error;

    return NextResponse.json({ data: updatedProfile }, { status: 200 });
  } catch (error) {
    console.error('[PUT /api/profile] Error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}