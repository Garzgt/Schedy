import { NextResponse } from 'next/server';

export async function POST(request) {
  console.log('==================== VERIFY RECAPTCHA API ====================');
  console.log('[verify-recaptcha] 📥 Request received');

  try {
    const body = await request.json();
    console.log('[verify-recaptcha] 📦 Request body:', body);

    const { token } = body;

    if (!token) {
      console.error('❌ [verify-recaptcha] Token missing');
      return NextResponse.json(
        { success: false, error: 'Token missing' },
        { status: 400 }
      );
    }

    console.log('[verify-recaptcha] 🤖 Token preview:', token.substring(0, 30) + '...');

    const secretKey = process.env.RECAPTCHA_SECRET_KEY;

    console.log('[verify-recaptcha] 🔑 Secret key exists:', !!secretKey);
    console.log('[verify-recaptcha] 🔑 Secret key preview:', secretKey?.substring(0, 10) + '...');

    if (!secretKey) {
      console.error('❌ [verify-recaptcha] RECAPTCHA_SECRET_KEY not set');
      return NextResponse.json(
        { success: false, error: 'Server configuration error' },
        { status: 500 }
      );
    }

    console.log('[verify-recaptcha] 🔄 Calling Google reCAPTCHA API...');
    const startTime = Date.now();

    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${secretKey}&response=${token}`,
    });

    const duration = Date.now() - startTime;
    console.log('[verify-recaptcha] ⏱️ Google API duration:', duration + 'ms');
    console.log('[verify-recaptcha] 📡 Response status:', res.status);

    const data = await res.json();
    console.log('[verify-recaptcha] 📦 Google response:', data);

    if (data.success && data.score >= 0.5) {
      console.log('✅ [verify-recaptcha] Verification successful');
      console.log('[verify-recaptcha] 🎯 Score:', data.score);
      console.log('==============================================================');
      return NextResponse.json({ success: true, score: data.score });
    } else {
      console.warn('⚠️ [verify-recaptcha] Verification failed or low score');
      console.warn('[verify-recaptcha] Success:', data.success);
      console.warn('[verify-recaptcha] Score:', data.score);
      console.warn('[verify-recaptcha] Error codes:', data['error-codes']);
      console.log('==============================================================');
      return NextResponse.json({
        success: false,
        score: data.score ?? 0,
        errors: data['error-codes'] ?? [],
      });
    }

  } catch (err) {
    console.error('==================== RECAPTCHA ERROR ====================');
    console.error('❌ [verify-recaptcha] Error:', err);
    console.error('[verify-recaptcha] Error name:', err?.name);
    console.error('[verify-recaptcha] Error message:', err?.message);
    console.error('[verify-recaptcha] Error stack:', err?.stack);
    console.error('==============================================================');
    return NextResponse.json(
      { success: false, error: 'Verification failed' },
      { status: 500 }
    );
  }
}