import { NextResponse } from 'next/server';
import { deepScrapePropertyPage } from '@/lib/deep-scraper';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    if (!body.url || !body.url.startsWith('http')) {
      return NextResponse.json(
        { error: 'Keine gültige Inserat-URL übergeben.' },
        { status: 400 }
      );
    }

    const result = await deepScrapePropertyPage(body.url);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Deep-Scrape fehlgeschlagen.',
      },
      { status: 500 }
    );
  }
}
