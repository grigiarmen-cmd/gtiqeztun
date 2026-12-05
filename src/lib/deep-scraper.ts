export interface DeepScrapeResult {
  images: string[];
  description: string;
  provider: 'native' | 'firecrawl' | 'apify';
}

function isGoodPropertyImage(url: string): boolean {
  const lower = url.toLowerCase();
  if (!lower.startsWith('http')) return false;
  const bad = [
    'logo',
    'favicon',
    'icon',
    'no-img',
    'placeholder',
    'avatar',
    'banner',
    '.svg',
    'sprite',
  ];
  return !bad.some((b) => lower.includes(b));
}

async function deepScrapeWithFirecrawl(
  url: string,
  apiKey: string
): Promise<DeepScrapeResult | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        formats: ['markdown', 'html'],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: { markdown?: string; html?: string };
    };
    const html = data.data?.html || '';
    const imgs = [
      ...new Set(
        [
          ...html.matchAll(
            /(?:src|data-src|href)="(https?:\/\/[^"]+\.(?:jpg|jpeg|webp|png))"/gi
          ),
        ]
          .map((m) => m[1])
          .filter(isGoodPropertyImage)
      ),
    ];
    return {
      images: imgs.slice(0, 20),
      description: (data.data?.markdown || '').slice(0, 1800),
      provider: 'firecrawl',
    };
  } catch {
    return null;
  }
}

async function deepScrapeWithApify(
  url: string,
  token: string
): Promise<DeepScrapeResult | null> {
  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/apify~website-content-crawler/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startUrls: [{ url }],
          maxCrawlPages: 1,
        }),
      }
    );
    if (!res.ok) return null;
    const items = (await res.json()) as Array<{ text?: string }>;
    const text = items?.[0]?.text || '';
    return {
      images: [],
      description: text.slice(0, 1800),
      provider: 'apify',
    };
  } catch {
    return null;
  }
}

export async function deepScrapePropertyPage(
  url: string
): Promise<DeepScrapeResult> {
  // 1. Optional Firecrawl adapter if key is configured
  if (process.env.FIRECRAWL_API_KEY) {
    const fc = await deepScrapeWithFirecrawl(url, process.env.FIRECRAWL_API_KEY);
    if (fc && (fc.images.length > 0 || fc.description.length > 40)) {
      return fc;
    }
  }

  // 2. Native direct HTML deep photo & description scraper (works out-of-the-box for myrealty.am & open portals!)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (res.ok) {
      const html = await res.text();

      // Extract all high-res images (myrealty.am uses /images/... in data-src, href, src)
      const allMatches = [
        ...html.matchAll(
          /(?:data-src|src|href)="(https?:\/\/[^"]+\.(?:jpg|jpeg|webp))"/gi
        ),
      ]
        .map((m) => m[1])
        .filter(isGoodPropertyImage);

      // Prefer full-res over thumbnails when myrealty.am has both
      const uniqueImages = [...new Set(allMatches)].slice(0, 20);

      // Extract meta description or main description block
      const descBlock =
        html.match(
          /<div[^>]+class="[^"]*description[^"]*"[^>]*>([\s\S]*?)<\/div>/i
        )?.[1] ||
        html.match(
          /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
        )?.[1] ||
        '';

      const cleanDesc = descBlock
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 1500);

      if (uniqueImages.length > 0 || cleanDesc.length > 20) {
        return {
          images: uniqueImages,
          description: cleanDesc,
          provider: 'native',
        };
      }
    }
  } catch {
    // fall through
  } finally {
    clearTimeout(timer);
  }

  // 3. Optional Apify adapter if token is configured
  if (process.env.APIFY_API_TOKEN) {
    const ap = await deepScrapeWithApify(url, process.env.APIFY_API_TOKEN);
    if (ap) return ap;
  }

  return {
    images: [],
    description: '',
    provider: 'native',
  };
}
