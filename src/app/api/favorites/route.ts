import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  syncUserFavorites,
  verifySessionToken,
} from '@/lib/auth-store';
import type { PropertyListing } from '@/lib/types';

export async function PUT(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(token);

  if (!userId) {
    return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { favorites?: PropertyListing[] };
    const saved = syncUserFavorites(userId, body.favorites || []);
    return NextResponse.json({ favorites: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Sync fehlgeschlagen.' },
      { status: 400 }
    );
  }
}
