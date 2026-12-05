import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  getUserById,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/auth-store';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(token);

  if (!userId) {
    return NextResponse.json({ user: null, favorites: [], alerts: [] });
  }

  const data = getUserById(userId);
  if (!data) {
    return NextResponse.json({ user: null, favorites: [], alerts: [] });
  }

  return NextResponse.json(data);
}
