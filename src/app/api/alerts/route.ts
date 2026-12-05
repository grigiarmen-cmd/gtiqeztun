import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  addUserAlert,
  deleteUserAlert,
  getUserById,
  SESSION_COOKIE_NAME,
  updateAlertCheckStats,
  verifySessionToken,
} from '@/lib/auth-store';
import {
  computeRealMatchScore,
  scrapeMyRealtyArmenia,
} from '@/lib/live-scrapers';
import { sendPriceAlertEmail } from '@/lib/mailer';
import type { PropertyListing } from '@/lib/types';

async function getCurrentUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ alerts: [] });
  }
  const data = getUserById(userId);
  return NextResponse.json({ alerts: data?.alerts || [] });
}

export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json(
      { error: 'Bitte melde dich an, um Preis-Alerts zu speichern.' },
      { status: 401 }
    );
  }

  const userData = getUserById(userId);
  if (!userData) {
    return NextResponse.json({ error: 'Konto nicht gefunden.' }, { status: 404 });
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      destination?: string;
      country?: string;
      maxPriceEur?: number;
      minRooms?: number;
      propertyType?: string;
    };

    const alerts = addUserAlert(userId, {
      email: (body.email || userData.user.email).trim(),
      destination: body.destination || 'Armenien (Jerewan)',
      country: body.country || 'Armenien',
      maxPriceEur: Number(body.maxPriceEur) || 150000,
      minRooms: Number(body.minRooms) || 3,
      propertyType: body.propertyType || 'Haus',
    });

    return NextResponse.json({ alerts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Fehler beim Erstellen.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Alert-ID fehlt.' }, { status: 400 });
  }

  const alerts = deleteUserAlert(userId, id);
  return NextResponse.json({ alerts });
}

// PUT: Run an immediate live check for an alert and send E-Mail notification
export async function PUT(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  }

  const userData = getUserById(userId);
  const body = (await request.json()) as { alertId?: string };
  const alert = userData?.alerts.find((a) => a.id === body.alertId);
  if (!alert) {
    return NextResponse.json({ error: 'Alert nicht gefunden.' }, { status: 404 });
  }

  const scraped = await scrapeMyRealtyArmenia(
    {
      budgetMaxEur: alert.maxPriceEur,
      roomsMin: `${alert.minRooms}+`,
      propertyType: alert.propertyType,
    },
    1
  );

  const matchedListings: PropertyListing[] = scraped
    .filter((s) => s.priceEur <= alert.maxPriceEur)
    .slice(0, 10)
    .map((item) => {
      const m = computeRealMatchScore(item, { budgetMaxEur: alert.maxPriceEur });
      return {
        id: item.id,
        title: `Haus in ${item.district || item.city} (${item.street || item.city})`,
        country: item.country,
        city: item.city,
        district: item.district,
        propertyType: item.propertyType,
        price: item.priceOriginal,
        currency: item.currency,
        priceEur: item.priceEur,
        priceUsd: item.priceUsd,
        rooms: item.rooms,
        areaSqm: item.areaSqm,
        plotSqm: item.plotSqm,
        matchScore: m.score,
        dealRating: m.dealRating,
        dealExplanation: m.dealExplanation,
        shortSummary: `${item.rooms} Zi., ${item.areaSqm} m² in ${item.address}`,
        aiSummary: m.dealExplanation,
        pros: [],
        cons: [],
        highlights: [],
        neighborhoodCheck: {
          summary: '',
          schools: '',
          infrastructure: '',
          safety: '',
          costOfLiving: '',
        },
        sourceName: item.sourceName,
        sourceUrl: item.url,
        images: item.images,
      };
    });

  const emailResult = await sendPriceAlertEmail(
    alert.email,
    alert.destination,
    alert.maxPriceEur,
    matchedListings
  );

  const alerts = updateAlertCheckStats(userId, alert.id, matchedListings.length);

  return NextResponse.json({
    alerts,
    matchedCount: matchedListings.length,
    emailResult,
  });
}
