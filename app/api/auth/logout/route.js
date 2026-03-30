import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (token) {
      // invalidate session server-side
      await supabaseAdmin.auth.admin.signOut(token);
    }

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error('[auth/logout]', err);
    // still return success — client clears session regardless
    return NextResponse.json({ success: true });
  }
}