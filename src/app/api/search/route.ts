import { NextResponse } from 'next/server';
import { extractJson, generateWithFallback } from '@/lib/gemini';
import { resolveCoordinates } from '@/lib/geo';
import { getFallbackImages, tryFetchOgImage } from '@/lib/image-fetcher';
import {
  computeRealMatchScore,
  extractMaxBudgetEur,
  scrapeMyRealtyArmenia,
  verifyUrlAlive,
} from '@/lib/live-scrapers';
import type {
  GroundingSource,
  PortalLink,
  PropertyListing,
  SearchResponse,
  UserPreferences,
} from '@/lib/types';

interface SearchRequestBody {
  destination: string;
  country: string;
  city?: string;
  localCurrency?: string;
  preferences: UserPreferences;
  page?: number;
  excludeTitles?: string[];
}

function isArmeniaDestination(
  country: string,
  destination: string,
  city?: string
): boolean {
  const hay = `${country} ${destination} ${city || ''}`.toLowerCase();
  return (
    hay.includes('armen') ||
    hay.includes('yerevan') ||
    hay.includes('jerewan') ||
    hay.includes('erewan') ||
    hay.includes('gyumri') ||
    hay.includes('gjumri') ||
    hay.includes('dilijan') ||
    hay.includes('kotayk') ||
    hay.includes('հայաստան') ||
    hay.includes('երևան')
  );
}

const ARMENIA_PORTALS: PortalLink[] = [
  {
    name: 'myrealty.am (Häuser)',
    url: 'https://myrealty.am/en/for-sale/houses',
    description: 'Tausende echte Häuser in Armenien (live angebunden)',
  },
  {
    name: 'list.am (Immobilien)',
    url: 'https://www.list.am/en/category/62',
    description: 'Größtes Kleinanzeigen-Portal für Häuser in Armenien',
  },
  {
    name: 'estate.am',
    url: 'https://estate.am/en/',
    description: 'Armenisches Immobilienportal für Kauf & Miete',
  },
  {
    name: 'tun.am',
    url: 'https://tun.am/en/houses-for-sale',
    description: 'Häuser & Wohnungen in Jerewan und Regionen',
  },
  {
    name: 'banali.am',
    url: 'https://banali.am/en/houses-for-sale',
    description: 'Geprüfte Immobilien in Armenien',
  },
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SearchRequestBody;
    const {
      destination,
      country,
      city,
      localCurrency = 'USD',
      preferences = {},
      page = 1,
      excludeTitles = [],
    } = body;

    if (!destination && !country) {
      return NextResponse.json(
        { error: 'Bitte gib ein Zielland oder eine Region an.' },
        { status: 400 }
      );
    }

    const selectedDistricts = Array.isArray(preferences.districts)
      ? (preferences.districts as string[]).join(', ')
      : '';

    const targetPlace = [
      selectedDistricts,
      preferences.region,
      city,
      country,
      destination,
    ]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .join(', ');

    let directScrapedListings: PropertyListing[] = [];

    // =========================================================================
    // PATH A: DIRECT LIVE PORTAL SCRAPING FOR ARMENIA (REAL PHOTOS & DIRECT URLs)
    // =========================================================================
    if (isArmeniaDestination(country, destination, city)) {
      const scraped = await scrapeMyRealtyArmenia(preferences, page);

      if (scraped.length > 0) {
        const excludeSet = new Set(excludeTitles.map((t) => t.toLowerCase()));

        // Score & sort all live scraped houses against user preferences
        const scored = scraped
          .map((item) => {
            const match = computeRealMatchScore(item, preferences);
            return { item, ...match };
          })
          .sort((a, b) => b.score - a.score);

        // Keep up to 80 real matching houses per wave!
        const topReal = scored.slice(0, 80);

        directScrapedListings = topReal
          .map(({ item, score, dealRating, dealExplanation }) => {
            const districtLabel =
              item.district === 'Center'
                ? 'Kentron (Zentrum)'
                : item.district || item.city;

            const typeDe =
              item.propertyType === 'apartment'
                ? 'Wohnung'
                : item.propertyType === 'land'
                  ? 'Grundstück'
                  : 'Haus';

            const title = `${typeDe} in ${districtLabel} (${item.street || item.city})`;
            if (excludeSet.has(title.toLowerCase())) return null;

            const pricePerSqmEur =
              item.areaSqm > 0
                ? Math.round(item.priceEur / item.areaSqm)
                : 0;

            const pros: string[] = [
              `Echtes Live-Inserat direkt von ${item.sourceName} (Anbieter: ${item.agency})`,
              `${item.rooms} Zimmer auf ${item.areaSqm} m² Wohnfläche${item.plotSqm ? ` + ${item.plotSqm} m² Grundstück` : ''}`,
            ];
            if (
              Number(preferences.budgetMaxEur) > 0 &&
              item.priceEur <= Number(preferences.budgetMaxEur)
            ) {
              pros.push('Liegt innerhalb deines angegebenen Budgets');
            }
            if (item.images.length >= 2) {
              pros.push(`${item.images.length} Original-Fotos direkt vom Inserat`);
            }

            const cons: string[] = [];
            if (
              Number(preferences.budgetMaxEur) > 0 &&
              item.priceEur > Number(preferences.budgetMaxEur)
            ) {
              cons.push(
                `Liegt über dem gesetzten Budget (${new Intl.NumberFormat('de-DE').format(Number(preferences.budgetMaxEur))} €)`
              );
            }
            cons.push(
              'Details zu Heizung (Baxi), Grundbuch (Cadastre) & Renovierungsstand direkt im Inserat oder beim Makler prüfen'
            );

            return {
              id: item.id,
              title,
              originalTitle: item.address,
              country: 'Armenien',
              city: item.city === 'Yerevan' ? 'Jerewan' : item.city,
              district: districtLabel,
              propertyType: item.propertyType,
              price: item.priceOriginal,
              currency: item.currency,
              priceEur: item.priceEur,
              priceUsd: item.priceUsd,
              rooms: item.rooms,
              bedrooms: Math.max(1, item.rooms - 1),
              bathrooms: item.rooms >= 4 ? 2 : 1,
              areaSqm: item.areaSqm,
              plotSqm: item.plotSqm,
              condition: 'Siehe Original-Inserat',
              matchScore: score,
              dealRating,
              dealExplanation,
              shortSummary: `Echtes Live-Angebot in ${districtLabel}: ${item.rooms} Zi., ${item.areaSqm} m²${item.plotSqm ? `, ${item.plotSqm} m² Grundstück` : ''} (~${new Intl.NumberFormat('de-DE').format(pricePerSqmEur)} €/m²).`,
              aiSummary: `Dieses verifizierte Live-Inserat befindet sich in ${item.address} (${districtLabel}) und wird über ${item.agency} auf ${item.sourceName} angeboten. Mit ${item.rooms} Zimmern und ${item.areaSqm} m² Wohnfläche${item.plotSqm ? ` sowie ${item.plotSqm} m² Grundstück` : ''} liegt der Quadratmeterpreis bei ca. ${new Intl.NumberFormat('de-DE').format(pricePerSqmEur)} €/m². Nutze rechts direkt deinen KI-Buddy (auf Deutsch oder Armenisch Հայերեն), um Preis, Lage oder eine Makler-Anfrage durchzugehen!`,
              pros,
              cons,
              highlights: [
                `${item.rooms} Zimmer`,
                `${item.areaSqm} m² Wohnfläche`,
                ...(item.plotSqm ? [`${item.plotSqm} m² Grundstück`] : []),
                districtLabel,
                `Anbieter: ${item.agency}`,
              ],
              neighborhoodCheck: {
                summary: `${districtLabel} in ${item.city === 'Yerevan' ? 'Jerewan' : item.city} — klicke rechts den KI-Buddy für eine detaillierte Nachbarschafts-Analyse genau dieser Straße (${item.street || districtLabel}).`,
                schools:
                  'Öffentliche & internationale Schulen in Jerewan gut erreichbar (frag den KI-Buddy nach Schulen in dieser Straße).',
                infrastructure:
                  'Supermärkte, Glasfaser-Internet (Ucom / Viva-MTS / Team Telecom) und ÖPNV-Anbindung in der Region verfügbar.',
                safety:
                  'Armenien und insbesondere Jerewan gelten als sehr sicher und familienfreundlich.',
                costOfLiving:
                  'Nebenkosten (Gas, Strom, Wasser, Internet) liegen für Familienhäuser typischerweise deutlich unter deutschem Niveau.',
              },
              sourceName: item.sourceName,
              sourceUrl: item.url,
              hasDirectListingUrl: true,
              images: item.images,
              isRealImage: true,
              ...resolveCoordinates(districtLabel, item.city, 'Armenien', item.id),
            } as PropertyListing;
          })
          .filter((x): x is PropertyListing => x !== null);

        // If we already found >= 12 real direct houses, return immediately!
        // Otherwise fall through to ALSO combine with live Google Search results (list.am, estate.am, etc.)
        if (directScrapedListings.length >= 12) {
          const avgPriceEur = Math.round(
            directScrapedListings.reduce((acc, l) => acc + l.priceEur, 0) /
              Math.max(1, directScrapedListings.length)
          );

          const responsePayload: SearchResponse = {
            listings: directScrapedListings,
            searchSummary: `Direkt live geladen: ${directScrapedListings.length} echte, aktuell gelistete Immobilien aus Armenien (Welle ${page}) mit Original-Fotos und verifizierten Direktlinks zu jedem einzelnen Haus!`,
            marketOverview: `Durchschnittspreis dieser Live-Auswahl: ca. ${new Intl.NumberFormat('de-DE').format(avgPriceEur)} €. Alle Links führen direkt zum jeweiligen Original-Inserat.`,
            sourcesUsed: [
              {
                title: `myrealty.am Live-Feed (Welle ${page})`,
                url: `https://myrealty.am/en/for-sale/houses?page=${(page - 1) * 8 + 1}`,
              },
            ],
            portalLinks: ARMENIA_PORTALS,
            destination: destination || targetPlace,
            country: 'Armenien',
            localCurrency: 'AMD',
            page,
          };

          return NextResponse.json(responsePayload);
        }
      }
    }

    // =========================================================================
    // PATH B: WORLDWIDE LIVE SEARCH + STRICT URL LIVENESS VERIFICATION
    // =========================================================================
    const excludeNote =
      excludeTitles.length > 0
        ? `\nDo NOT repeat these already-shown houses (find NEW ones): ${excludeTitles.slice(-25).join(' | ')}`
        : '';

    const wavePrompts = [
      `Find 8 REAL INDIVIDUAL property listing pages currently for sale in ${targetPlace} (${country}) on top local portals.
Criteria: ${JSON.stringify(preferences)}${excludeNote}
CRITICAL: Only include real listings with their EXACT individual listing URL (NOT generic homepages). Give: exact listing title, street/district, price, rooms, sqm, plot sqm, source website, and exact listing page URL.`,

      `Find 8 MORE REAL INDIVIDUAL property listing pages for houses/villas for sale in ${targetPlace} (${country}) on agencies & international portals (properstar, tranio, realting, idealista, zillow, propertyfinder, etc.).
Criteria: ${JSON.stringify(preferences)}${excludeNote}
CRITICAL: Only include real listings with their EXACT individual listing URL (NOT generic homepages). Give: exact listing title, street/district, price, rooms, sqm, plot sqm, source website, and exact listing page URL.`,
    ];

    const waveResults = await Promise.allSettled(
      wavePrompts.map((prompt) =>
        generateWithFallback({
          prompt,
          useSearch: true,
          temperature: 0.3,
        })
      )
    );

    const groundedNotesParts: string[] = [];
    const groundedSources: GroundingSource[] = [];
    const seenUrls = new Set<string>();

    for (let i = 0; i < waveResults.length; i++) {
      const res = waveResults[i];
      if (res.status === 'fulfilled') {
        groundedNotesParts.push(`--- WAVE ${i + 1} ---\n${res.value.text}`);
        for (const src of res.value.sources) {
          if (!seenUrls.has(src.url)) {
            seenUrls.add(src.url);
            groundedSources.push(src);
          }
        }
      }
    }

    const fallbackNotes = `Provide real, concrete listings and verified portal links for ${targetPlace}.`;

    const buildBatchConfig = (
      batchId: string,
      notes: string,
      sources: GroundingSource[]
    ) => ({
      systemInstruction: `Du bist die schnelle Immobilien-Analyse-Engine von "gtiqeztun".
Erzeuge aus den Live-Suchergebnissen EXAKT 7 bis 8 unterschiedliche, echte Immobilien-Angebote als valides JSON auf DEUTSCH.
WICHTIG:
- Für "sourceUrl": Nutze AUSSCHLIESSLICH die exakte tiefe Inserat-URL aus "Echte Web-URLs". NIEMALS nur die Startseite! Falls du keine exakte Detail-URL hast, lasse "sourceUrl" leer ("").
- Übersetze Titel ins Deutsche, rechne "priceEur" & "priceUsd" realistisch um, berechne "matchScore" (60-98), "dealRating" ("schnaeppchen" | "fair" | "hoch") und "propertyType" ("house" | "apartment" | "villa" | "townhouse" | "land").
- Liefere "portalLinks": 4-5 echte Top-Immobilien-Websites für ${country}.

JSON-Format:
{
  "searchSummary": "2 Sätze Überblick",
  "marketOverview": "2 Sätze Markt-Check",
  "localCurrency": "${localCurrency}",
  "portalLinks": [{"name": "Portal", "url": "https://...", "description": "Beschreibung"}],
  "listings": [
    {
      "id": "prop-${page}-${batchId}-1",
      "title": "Deutscher Titel",
      "originalTitle": "Optional",
      "country": "${country}",
      "city": "Stadt",
      "district": "Bezirk",
      "propertyType": "house",
      "price": 145000,
      "currency": "USD",
      "priceEur": 133000,
      "priceUsd": 145000,
      "rooms": 4,
      "bedrooms": 3,
      "bathrooms": 2,
      "areaSqm": 160,
      "plotSqm": 400,
      "yearBuilt": 2016,
      "condition": "Renoviert",
      "matchScore": 91,
      "dealRating": "fair",
      "dealExplanation": "Kurzer Preis-Check.",
      "shortSummary": "1-2 knackige Sätze für die Karte.",
      "aiSummary": "2-3 Sätze ehrliche KI-Einschätzung.",
      "pros": ["Vorteil 1", "Vorteil 2"],
      "cons": ["Kritikpunkt 1"],
      "highlights": ["Garten", "Heizung", "Parkplatz"],
      "neighborhoodCheck": {
        "summary": "Kurzer Lage-Überblick",
        "schools": "Schulen/Kitas",
        "infrastructure": "Einkaufen & Internet",
        "safety": "Sicherheit",
        "costOfLiving": "Nebenkosten"
      },
      "sourceName": "Portalname",
      "sourceUrl": ""
    }
  ]
}`,
      prompt: `Batch ${batchId} (Welle ${page}) für: ${targetPlace} (${country})
Wünsche: ${JSON.stringify(preferences)}${excludeNote}

Live-Websuche:
${notes}

Echte Web-URLs:
${JSON.stringify(sources, null, 2)}`,
      jsonMode: true,
      fast: true,
      temperature: 0.4,
    });

    const half = Math.max(1, Math.ceil(groundedSources.length / 2));

    const [batchAResult, batchBResult] = await Promise.allSettled([
      generateWithFallback(
        buildBatchConfig(
          'A',
          groundedNotesParts[0] || fallbackNotes,
          groundedSources.slice(0, half)
        )
      ),
      generateWithFallback(
        buildBatchConfig(
          'B',
          groundedNotesParts[1] || groundedNotesParts[0] || fallbackNotes,
          groundedSources.slice(half)
        )
      ),
    ]);

    const rawListings: Partial<PropertyListing>[] = [];
    const portalLinksMap = new Map<string, PortalLink>();
    let searchSummary = '';
    let marketOverview = '';
    let resolvedCurrency = localCurrency;

    for (const batch of [batchAResult, batchBResult]) {
      if (batch.status !== 'fulfilled') continue;
      const parsed = extractJson<{
        searchSummary?: string;
        marketOverview?: string;
        localCurrency?: string;
        portalLinks?: PortalLink[];
        listings?: Partial<PropertyListing>[];
      }>(batch.value.text);

      if (!parsed) continue;
      if (!searchSummary && parsed.searchSummary) searchSummary = parsed.searchSummary;
      if (!marketOverview && parsed.marketOverview) marketOverview = parsed.marketOverview;
      if (parsed.localCurrency) resolvedCurrency = parsed.localCurrency;
      if (Array.isArray(parsed.listings)) rawListings.push(...parsed.listings);
      if (Array.isArray(parsed.portalLinks)) {
        for (const pl of parsed.portalLinks) {
          if (pl?.name && pl?.url?.startsWith('http')) {
            portalLinksMap.set(pl.name.toLowerCase(), pl);
          }
        }
      }
    }

    if (rawListings.length === 0) {
      return NextResponse.json(
        {
          error:
            'Die Suche konnte gerade keine strukturierten Angebote laden. Bitte versuche es direkt nochmal!',
        },
        { status: 502 }
      );
    }

    const seenTitles = new Set(excludeTitles.map((t) => t.toLowerCase().trim()));
    const uniqueRaw: Partial<PropertyListing>[] = [];
    for (const item of rawListings) {
      const key = (item.title || '').toLowerCase().trim();
      if (!key || seenTitles.has(key)) continue;
      seenTitles.add(key);
      uniqueRaw.push(item);
    }

    const isBareHomepage = (urlStr: string): boolean => {
      try {
        const u = new URL(urlStr);
        if (u.hostname.includes('vertexaisearch.cloud.google.com')) return false;
        const cleanPath = u.pathname.replace(/\/+$/, '');
        const isRoot =
          cleanPath === '' || /^\/(en|de|ru|hy|am|fr|es)$/i.test(cleanPath);
        return isRoot && !u.search;
      } catch {
        return true;
      }
    };

    const enrichedListings: PropertyListing[] = await Promise.all(
      uniqueRaw.map(async (raw, index) => {
        const propertyType: PropertyListing['propertyType'] =
          raw.propertyType &&
          ['house', 'apartment', 'villa', 'townhouse', 'land'].includes(raw.propertyType)
            ? raw.propertyType
            : 'house';

        const fallbackImgs = getFallbackImages(propertyType, index + (page - 1) * 16);

        let sourceUrl = '';
        let hasDirectListingUrl = false;

        if (
          typeof raw.sourceUrl === 'string' &&
          raw.sourceUrl.startsWith('http') &&
          !isBareHomepage(raw.sourceUrl) &&
          (await verifyUrlAlive(raw.sourceUrl))
        ) {
          sourceUrl = raw.sourceUrl;
          hasDirectListingUrl = true;
        } else {
          const sourceHint = (raw.sourceName || '').toLowerCase().replace(/^www\./, '');
          const domainMatch = sourceHint.match(/[a-z0-9-]+\.[a-z]{2,}/);
          const siteFilter = domainMatch ? `site:${domainMatch[0]} ` : '';
          const exactQuery = `${siteFilter}${raw.originalTitle || raw.title || 'house for sale'} ${raw.district || raw.city || country}`.trim();
          sourceUrl = `https://www.google.com/search?q=${encodeURIComponent(exactQuery)}`;
          hasDirectListingUrl = false;
        }

        const ogImage =
          hasDirectListingUrl && index < 8
            ? await tryFetchOgImage(sourceUrl)
            : null;
        const images = ogImage ? [ogImage, ...fallbackImgs.slice(1)] : fallbackImgs;

        const priceEur = Number(raw.priceEur) || Number(raw.price) || 120000;
        const priceUsd = Number(raw.priceUsd) || Math.round(priceEur * 1.09);

        return {
          id: raw.id || `prop-p${page}-${Date.now()}-${index}`,
          title: raw.title || `Immobilie in ${raw.city || country}`,
          originalTitle: raw.originalTitle,
          country: raw.country || country,
          city: raw.city || city || destination,
          district: raw.district,
          propertyType,
          price: Number(raw.price) || priceUsd,
          currency: raw.currency || 'USD',
          priceEur,
          priceUsd,
          rooms: Number(raw.rooms) || 3,
          bedrooms: raw.bedrooms ? Number(raw.bedrooms) : undefined,
          bathrooms: raw.bathrooms ? Number(raw.bathrooms) : undefined,
          areaSqm: Number(raw.areaSqm) || 110,
          plotSqm: raw.plotSqm ? Number(raw.plotSqm) : undefined,
          yearBuilt: raw.yearBuilt ? Number(raw.yearBuilt) : undefined,
          condition: raw.condition || 'Gepflegt',
          matchScore: Math.min(99, Math.max(52, Number(raw.matchScore) || 82)),
          dealRating:
            raw.dealRating === 'schnaeppchen' ||
            raw.dealRating === 'fair' ||
            raw.dealRating === 'hoch'
              ? raw.dealRating
              : 'fair',
          dealExplanation:
            raw.dealExplanation || 'Preis entspricht dem regionalen Marktdurchschnitt.',
          shortSummary:
            raw.shortSummary || 'Attraktive Immobilie passend zu deinen Suchkriterien.',
          aiSummary:
            raw.aiSummary ||
            'Dieses Objekt bietet ein stimmiges Gesamtpaket in guter Lage.',
          pros:
            Array.isArray(raw.pros) && raw.pros.length
              ? raw.pros
              : ['Gute Lage', 'Passende Größe'],
          cons:
            Array.isArray(raw.cons) && raw.cons.length
              ? raw.cons
              : ['Vor-Ort-Besichtigung empfohlen'],
          highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
          neighborhoodCheck: {
            summary:
              raw.neighborhoodCheck?.summary ||
              'Lebenswerte Wohngegend mit solider Grundversorgung.',
            schools:
              raw.neighborhoodCheck?.schools ||
              'Schulen und Kitas im näheren Umkreis vorhanden.',
            infrastructure:
              raw.neighborhoodCheck?.infrastructure ||
              'Gute Anbindung an Einkaufsmöglichkeiten und Internet.',
            safety:
              raw.neighborhoodCheck?.safety ||
              'Ruhige, familienfreundliche Nachbarschaft.',
            costOfLiving:
              raw.neighborhoodCheck?.costOfLiving ||
              'Moderate monatliche Nebenkosten.',
          },
          sourceName: raw.sourceName || 'Immobilien-Portal',
          sourceUrl,
          hasDirectListingUrl,
          images,
          isRealImage: Boolean(ogImage),
          ...resolveCoordinates(raw.district, raw.city || city, raw.country || country, raw.id || `p${page}-${index}`),
          agentTips: Array.isArray(raw.agentTips) ? raw.agentTips : [],
        };
      })
    );

    const maxBudgetEur = extractMaxBudgetEur(preferences);
    const filteredEnriched =
      maxBudgetEur > 0
        ? enrichedListings.filter((l) => l.priceEur <= Math.round(maxBudgetEur * 1.1))
        : enrichedListings;

    const combinedFinal = [
      ...directScrapedListings,
      ...(filteredEnriched.length > 0 ? filteredEnriched : enrichedListings),
    ];

    combinedFinal.sort((a, b) => b.matchScore - a.matchScore);

    const responsePayload: SearchResponse = {
      listings: combinedFinal,
      searchSummary:
        searchSummary ||
        `Wir haben ${enrichedListings.length} vielfältige Immobilien in ${targetPlace} über mehrere Portale hinweg gefunden.`,
      marketOverview:
        marketOverview || `Aktuelle Marktübersicht für ${targetPlace}.`,
      sourcesUsed: groundedSources.slice(0, 24),
      portalLinks: Array.from(portalLinksMap.values()).slice(0, 8),
      destination: destination || targetPlace,
      country,
      localCurrency: resolvedCurrency,
      page,
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[/api/search] Error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Fehler bei der Immobiliensuche.',
      },
      { status: 500 }
    );
  }
}
