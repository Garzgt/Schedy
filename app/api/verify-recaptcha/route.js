import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json({ success: false, error: 'Token missing' }, { status: 400 });
    }

    const secretKey = process.env.RECAPTCHA_SECRET_KEY;

    // verify with Google
    const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${secretKey}&response=${token}`;
    const res = await fetch(verifyUrl, { method: 'POST' });
    const data = await res.json();

    // check score (v3 returns score 0.0 to 1.0)
    // threshold: 0.5 or higher = likely human
    if (data.success && data.score >= 0.5) {
      return NextResponse.json({ success: true, score: data.score });
    } else {
      return NextResponse.json({ success: false, score: data.score ?? 0 });
    }

  } catch (err) {
    console.error('[verify-recaptcha]', err);
    return NextResponse.json({ success: false, error: 'Verification failed' }, { status: 500 });
  }
}