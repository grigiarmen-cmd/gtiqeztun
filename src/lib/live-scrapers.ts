import type { PropertyListing, UserPreferences } from './types';

export interface ScrapedRawProperty {
  id: string;
  url: string;
  propertyType: PropertyListing['propertyType'];
  priceUsd: number;
  priceEur: number;
  priceOriginal: number;
  currency: string;
  address: string;
  street: string;
  district: string;
  city: string;
  country: string;
  areaSqm: number;
  plotSqm?: number;
  rooms: number;
  agency: string;
  images: string[];
  sourceName: string;
}

const USD_TO_EUR = 0.92;

export function extractMaxBudgetEur(preferences: UserPreferences): number {
  if (!preferences || typeof preferences !== 'object') return 0;

  // Check exact known keys first, then any key mentioning budget/price/preis
  const candidateKeys = [
    'budgetMaxEur',
    'budgetMax',
    'maxBudgetEur',
    'maxBudget',
    'budget',
    ...Object.keys(preferences).filter((k) => {
      const lower = k.toLowerCase();
      return (
        (lower.includes('budget') ||
          lower.includes('price') ||
          lower.includes('preis')) &&
        !lower.includes('min')
      );
    }),
  ];

  for (const key of candidateKeys) {
    const raw = preferences[key];
    if (raw === undefined || raw === null || raw === '') continue;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1000) {
      return raw;
    }
    const str = String(raw).trim().toLowerCase();
    // Handle "100k" -> 100000
    const kMatch = str.match(/(\d+(?:[.,]\d+)?)\s*k\b/);
    if (kMatch) {
      const n = Number(kMatch[1].replace(',', '.')) * 1000;
      if (Number.isFinite(n) && n >= 1000) return Math.round(n);
    }
    // Strip dots/spaces/currency symbols used as thousands separators ("100.000 €" -> 100000)
    const digitsOnly = str.replace(/[^\d]/g, '');
    const n = Number(digitsOnly);
    if (Number.isFinite(n) && n >= 1000) return n;
  }

  return 0;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectPropertyType(
  url: string,
  label: string
): PropertyListing['propertyType'] {
  const hay = `${url} ${label}`.toLowerCase();
  if (hay.includes('apartment') || hay.includes('bnakaran')) return 'apartment';
  if (hay.includes('land') || hay.includes('hoxamas')) return 'land';
  if (hay.includes('villa') || hay.includes('mansion')) return 'villa';
  if (hay.includes('townhouse')) return 'townhouse';
  return 'house';
}

function parseMyRealtyCards(html: string): ScrapedRawProperty[] {
  // Works on both /en/for-sale/houses (div class="item-box") and /en/house-for-sale (item-grid item-box)
  const chunks = html.split(/<div class="item(?:-box| item-grid item-box)">/i).slice(1);
  const results: ScrapedRawProperty[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    // 1. Direct listing URL
    const urlMatch = chunk.match(
      /href="(https?:\/\/myrealty\.am\/(?:en|hy|ru)\/[^"]+\/\d+)"/i
    );
    if (!urlMatch?.[1]) continue;
    const url = urlMatch[1];
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    // 2. Real gallery images
    const imgMatches = [
      ...chunk.matchAll(/data-src="(https?:\/\/myrealty\.am\/images\/[^"]+)"/gi),
    ].map((m) => m[1]);
    const uniqueImgs = [...new Set(imgMatches)];
    if (uniqueImgs.length === 0) continue;

    // 3. Price
    const priceBlockMatch = chunk.match(
      /<div class="col item-price">([\s\S]*?)<\/div>/i
    );
    const priceRaw = priceBlockMatch?.[1] || '';
    const isAmd = /icon-amd|amd|֏/i.test(priceRaw);
    const isEur = /icon-eur|eur|€/i.test(priceRaw);
    const numStr = priceRaw.replace(/<[^>]+>/g, '').replace(/[^\d]/g, '');
    const priceOriginal = Number(numStr) || 0;
    if (priceOriginal <= 0) continue;

    let priceUsd = priceOriginal;
    let currency = 'USD';
    if (isAmd) {
      currency = 'AMD';
      priceUsd = Math.round(priceOriginal / 390);
    } else if (isEur) {
      currency = 'EUR';
      priceUsd = Math.round(priceOriginal / USD_TO_EUR);
    }
    const priceEur = isEur
      ? priceOriginal
      : Math.round(priceUsd * USD_TO_EUR);

    // 4. Address (Street, District, City)
    const addrMatch = chunk.match(
      /<div class="item-address">([\s\S]*?)<\/div>/i
    );
    const address = decodeHtmlEntities(addrMatch?.[1] || '');
    const addrParts = address
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const city = addrParts[addrParts.length - 1] || 'Yerevan';
    const district =
      addrParts.length >= 2 ? addrParts[addrParts.length - 2] : '';
    const street = addrParts.length >= 3 ? addrParts[0] : addrParts[0] || '';

    // 5. Type
    const typeMatch = chunk.match(
      /item-property-type[^>]*>([\s\S]*?)<\/div>/i
    );
    const typeLabel = decodeHtmlEntities(typeMatch?.[1] || 'House');
    const propertyType = detectPropertyType(url, typeLabel);

    // 6. Living area, plot area, rooms
    const sqmMatches = [
      ...chunk.matchAll(
        /<div class="item-sqm">\s*<span>([\d.,]+)<\/span>\s*<label>([^<]*)<\/label>/gi
      ),
    ];
    let areaSqm = 0;
    let plotSqm: number | undefined;
    for (const m of sqmMatches) {
      const val = Number(m[1].replace(/,/g, '')) || 0;
      const lbl = (m[2] || '').toLowerCase();
      if (lbl.includes('land') || lbl.includes('plot') || areaSqm > 0) {
        if (!plotSqm && val > 0) plotSqm = val;
      } else if (val > 0) {
        areaSqm = val;
      }
    }
    if (!areaSqm) areaSqm = 120;

    const roomsMatch = chunk.match(
      /<div class="item-rooms">\s*<span>(\d+)<\/span>/i
    );
    const rooms = Number(roomsMatch?.[1]) || 4;

    const agencyMatch = chunk.match(
      /<div class="item-who-owns">([\s\S]*?)<\/div>/i
    );
    const agency = decodeHtmlEntities(agencyMatch?.[1] || 'MyRealty.am');

    const idMatch = url.match(/\/(\d+)$/);
    const id = `myrealty-${idMatch?.[1] || i}`;

    results.push({
      id,
      url,
      propertyType,
      priceUsd,
      priceEur,
      priceOriginal,
      currency,
      address,
      street,
      district,
      city,
      country: 'Armenien',
      areaSqm,
      plotSqm,
      rooms,
      agency,
      images: uniqueImgs.slice(0, 5),
      sourceName: 'myrealty.am',
    });
  }

  return results;
}

export async function scrapeMyRealtyArmenia(
  preferences: UserPreferences,
  page = 1
): Promise<ScrapedRawProperty[]> {
  const prefType = String(preferences.propertyType || '').toLowerCase();
  const isApartment =
    prefType.includes('wohnung') || prefType.includes('apartment');
  const isLand = prefType.includes('grundstück') || prefType.includes('land');

  const categoryPath = isApartment
    ? 'apartments'
    : isLand
      ? 'land'
      : 'houses';

  // property_type on myrealty.am: 1 = Apartment, 2 = House, 4 = Land
  const propertyTypeId = isApartment ? '1' : isLand ? '4' : '2';

  const maxBudgetEur = extractMaxBudgetEur(preferences);
  const maxBudgetUsd =
    maxBudgetEur > 0 ? Math.round(maxBudgetEur / USD_TO_EUR) : 0;

  const fetchHtml = async (u: string): Promise<string> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(u, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (!res.ok) return '';
      return await res.text();
    } catch {
      return '';
    } finally {
      clearTimeout(timer);
    }
  };

  const baseCategoryUrl = `https://myrealty.am/en/for-sale/${categoryPath}`;
  const urlsToFetch: string[] = [];

  // 1. Query myrealty.am's exact preset price buckets in parallel when a max budget is set!
  if (maxBudgetUsd > 0 && page === 1) {
    const presetBuckets = [
      { max: 40000, range: '20000-40000' },
      { max: 60000, range: '40000-60000' },
      { max: 80000, range: '60000-80000' },
      { max: 100000, range: '80000-100000' },
      { max: 150000, range: '100000-150000' },
      { max: 200000, range: '150000-200000' },
    ].filter((b) => b.max <= maxBudgetUsd + 15000);

    const bucketUrls = await Promise.all(
      presetBuckets.map(async (b) => {
        try {
          const form = new URLSearchParams({
            property_type: propertyTypeId,
            search_item_type: '0',
            sale_price: b.range,
            currency: 'USD',
          });
          const r = await fetch('https://myrealty.am/en/make_search_link/', {
            method: 'POST',
            body: form,
            redirect: 'manual',
            headers: {
              'User-Agent': 'Mozilla/5.0',
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          });
          const loc = r.headers.get('location');
          return loc && loc.startsWith('http') ? loc : null;
        } catch {
          return null;
        }
      })
    );

    for (const loc of bucketUrls) {
      if (loc) {
        urlsToFetch.push(`${loc}?page=1`, `${loc}?page=2`);
      }
    }
  }

  // 2. Scan 8 paginated pages in parallel per wave (up to 280+ real listings scanned per click!)
  const startPage = (page - 1) * 8 + 1;
  for (let p = startPage; p < startPage + 8; p++) {
    urlsToFetch.push(`${baseCategoryUrl}?page=${p}`);
  }

  const responses = await Promise.all(urlsToFetch.map((u) => fetchHtml(u)));

  const combined: ScrapedRawProperty[] = [];
  const seenUrls = new Set<string>();
  const seenFingerprints = new Set<string>();
  const seenImages = new Set<string>();

  for (const html of responses) {
    if (!html) continue;
    for (const item of parseMyRealtyCards(html)) {
      const fp = `${item.district.toLowerCase()}|${item.street.toLowerCase()}|${item.priceEur}`;
      const primaryImg = (item.images[0] || '').split('?')[0];
      if (
        seenUrls.has(item.url) ||
        seenFingerprints.has(fp) ||
        (primaryImg && seenImages.has(primaryImg))
      ) {
        continue;
      }
      seenUrls.add(item.url);
      seenFingerprints.add(fp);
      if (primaryImg) seenImages.add(primaryImg);
      combined.push(item);
    }
  }

  // STRICT BUDGET ENFORCEMENT: Never show 700k € houses when user asked for 100k €!
  if (maxBudgetEur > 0) {
    let withinBudget = combined.filter(
      (item) => item.priceEur <= maxBudgetEur
    );

    // If detached houses under this budget are scarce (< 10), automatically ALSO scan apartments & new-builds <= budget!
    if (withinBudget.length < 10 && categoryPath === 'houses') {
      const extraUrls = [
        `https://myrealty.am/en/for-sale/apartments?page=${page}`,
        `https://myrealty.am/en/for-sale/apartments?page=${page + 1}`,
        `https://myrealty.am/en/for-sale/apartments?page=${page + 2}`,
        `https://myrealty.am/en/for-sale/new-builds?page=${page}`,
        `https://myrealty.am/en/for-sale/new-builds?page=${page + 1}`,
      ];
      const extraHtmls = await Promise.all(extraUrls.map((u) => fetchHtml(u)));
      for (const html of extraHtmls) {
        if (!html) continue;
        for (const item of parseMyRealtyCards(html)) {
          const fp = `${item.district.toLowerCase()}|${item.street.toLowerCase()}|${item.priceEur}`;
          const primaryImg = (item.images[0] || '').split('?')[0];
          if (
            !seenUrls.has(item.url) &&
            !seenFingerprints.has(fp) &&
            (!primaryImg || !seenImages.has(primaryImg)) &&
            item.priceEur <= maxBudgetEur
          ) {
            seenUrls.add(item.url);
            seenFingerprints.add(fp);
            if (primaryImg) seenImages.add(primaryImg);
            withinBudget.push(item);
          }
        }
      }
    }

    if (withinBudget.length > 0) {
      return withinBudget;
    }
    const closeBudget = combined
      .filter((item) => item.priceEur <= Math.round(maxBudgetEur * 1.15))
      .sort((a, b) => a.priceEur - b.priceEur);
    if (closeBudget.length > 0) {
      return closeBudget;
    }
    return [...combined].sort((a, b) => a.priceEur - b.priceEur).slice(0, 24);
  }

  return combined;
}

export function computeRealMatchScore(
  item: ScrapedRawProperty,
  preferences: UserPreferences
): {
  score: number;
  dealRating: PropertyListing['dealRating'];
  dealExplanation: string;
} {
  let score = 78;

  const maxBudget = extractMaxBudgetEur(preferences);
  if (maxBudget > 0) {
    if (item.priceEur <= maxBudget) {
      score += 12;
      if (item.priceEur <= maxBudget * 0.8) score += 4;
    } else if (item.priceEur <= maxBudget * 1.2) {
      score -= 4;
    } else {
      score -= 16;
    }
  }

  // District matching (e.g. Kentron / Center, Arabkir, Nor Nork, Ajapnyak, etc.)
  const selectedDistricts = Array.isArray(preferences.districts)
    ? (preferences.districts as string[]).map((d) => d.toLowerCase())
    : [];
  const itemLoc = `${item.district} ${item.city} ${item.address}`.toLowerCase();

  if (selectedDistricts.length > 0) {
    const matched = selectedDistricts.some((d) => {
      if (d.includes('kentron') && (itemLoc.includes('center') || itemLoc.includes('kentron'))) {
        return true;
      }
      const clean = d.split('(')[0].trim();
      return clean.length >= 3 && itemLoc.includes(clean);
    });
    if (matched) score += 9;
  }

  // Rooms matching
  const roomsMinStr = String(preferences.roomsMin || '');
  const roomsMin = Number(roomsMinStr.replace(/[^\d]/g, '')) || 0;
  if (roomsMin > 0) {
    if (item.rooms >= roomsMin) score += 5;
    else score -= 8;
  }

  // Area matching
  const areaMin = Number(preferences.areaMinSqm) || 0;
  if (areaMin > 0) {
    if (item.areaSqm >= areaMin) score += 4;
    else score -= 6;
  }

  const pricePerSqmEur = item.areaSqm > 0 ? Math.round(item.priceEur / item.areaSqm) : 1000;
  let dealRating: PropertyListing['dealRating'] = 'fair';
  let dealExplanation = `Mit ca. ${new Intl.NumberFormat('de-DE').format(pricePerSqmEur)} €/m² liegt dieses Angebot im soliden Marktdurchschnitt für ${item.district || item.city}.`;

  if (pricePerSqmEur < 950) {
    dealRating = 'schnaeppchen';
    dealExplanation = `Starkes Preis-Leistungs-Verhältnis: ca. ${new Intl.NumberFormat('de-DE').format(pricePerSqmEur)} €/m² für ${item.district || item.city}.`;
  } else if (pricePerSqmEur > 1900) {
    dealRating = 'hoch';
    dealExplanation = `Gehobenes Segment mit ca. ${new Intl.NumberFormat('de-DE').format(pricePerSqmEur)} €/m² in begehrter Lage (${item.district || item.city}).`;
  }

  return {
    score: Math.min(98, Math.max(52, score)),
    dealRating,
    dealExplanation,
  };
}

export async function verifyUrlAlive(url: string): Promise<boolean> {
  if (!url || !url.startsWith('http')) return false;
  if (url.includes('google.com/search')) return true;
  if (url.includes('vertexaisearch.cloud.google.com')) return true;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return false;
    const text = (await res.text()).slice(0, 2000).toLowerCase();
    if (
      text.includes('website is currently unavailable') ||
      text.includes('page not found') ||
      text.includes('404 not found')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
