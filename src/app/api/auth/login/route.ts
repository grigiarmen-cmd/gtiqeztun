import { NextResponse } from 'next/server';
import {
  authenticateUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-store';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const result = authenticateUser(body.email || '', body.password || '');
    const token = signSessionToken(result.user.id);

    const res = NextResponse.json(result);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen.',
      },
      { status: 401 }
    );
  }
}
