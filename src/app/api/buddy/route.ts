import { NextResponse } from 'next/server';
import { generateWithFallback } from '@/lib/gemini';
import type {
  BuddyLanguage,
  PropertyListing,
  UserPreferences,
} from '@/lib/types';

interface BuddyRequestBody {
  mode: 'property' | 'compare';
  language?: BuddyLanguage;
  property?: PropertyListing;
  properties?: PropertyListing[];
  preferences?: UserPreferences;
  messages?: { role: 'user' | 'assistant'; content: string }[];
}

function getLanguageInstruction(language: BuddyLanguage): string {
  if (language === 'hy') {
    return `SPRACHE / ԼԵԶՈՒ: Antworte AUSSCHLIESSLICH auf 100 % reinem, grammatikalisch korrektem, natürlichem Ostarmenisch (Հայերեն, NUR armenisches Alphabet!).
SEHR WICHTIG:
- Mische NIEMALS lateinische oder kyrillische Buchstaben mitten in armenische Wörter (KEIN "ընտaniքիդ", KEIN "ԱրիИ").
- DU SELBST bist "gtnelqotun" (der KI-Assistent). Nenne NIEMALS den Nutzer "gtnelqotun"! Begrüße den Nutzer einfach freundlich (z. B. "Բարև՛" oder "Բարև Ձեզ").`;
  }
  if (language === 'en') {
    return `LANGUAGE: Respond in friendly, clear English. YOU are "gtnelqotun" — never call the user "gtnelqotun". If the user writes in Armenian, reply in 100% pure, clean Eastern Armenian (Հայերեն) without mixing Latin or Cyrillic letters.`;
  }
  return `SPRACHE: Antworte standardmäßig auf Deutsch. DU SELBST bist "gtnelqotun" — nenne NIEMALS den Nutzer "gtnelqotun"!
WICHTIG: Wenn der Nutzer dir auf Armenisch schreibt (armenische Schrift oder lateinisch), antworte ihm automatisch auf 100 % reinem, fehlerfreiem Ostarmenisch (Հայերեն) ohne kyrillische oder lateinische Buchstaben mitten in armenischen Wörtern!`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as BuddyRequestBody;
    const {
      mode = 'property',
      language = 'de',
      property,
      properties = [],
      preferences = {},
      messages = [],
    } = body;

    const langRule = getLanguageInstruction(language);

    if (mode === 'compare') {
      if (properties.length < 2) {
        return NextResponse.json(
          { error: 'Wähle mindestens 2 Häuser zum Vergleichen aus.' },
          { status: 400 }
        );
      }

      const { text } = await generateWithFallback({
        systemInstruction: `Du bist der persönliche Immobilien-KI-Buddy von "gtnelqotun".
${langRule}
Vergleiche die ausgewählten Immobilien ehrlich, direkt und klar strukturiert.
Nenne am Ende einen klaren Favoriten passend zu den Nutzer-Wünschen.
Nutze kurze Absätze und übersichtliche Stichpunkte.`,
        prompt: `Nutzer-Wünsche aus dem Formular:
${JSON.stringify(preferences, null, 2)}

Ausgewählte Immobilien zum Vergleich:
${JSON.stringify(
  properties.map((p) => ({
    title: p.title,
    city: p.city,
    district: p.district,
    priceEur: p.priceEur,
    rooms: p.rooms,
    areaSqm: p.areaSqm,
    plotSqm: p.plotSqm,
    matchScore: p.matchScore,
    dealRating: p.dealRating,
    pros: p.pros,
    cons: p.cons,
    neighborhood: p.neighborhoodCheck.summary,
  })),
  null,
  2
)}

Gib eine ehrliche, praxisnahe Vergleichs-Analyse und eine klare Kauf- bzw. Besichtigungsempfehlung.`,
        temperature: 0.5,
      });

      return NextResponse.json({ reply: text });
    }

    if (!property) {
      return NextResponse.json(
        { error: 'Kein Haus-Kontext übergeben.' },
        { status: 400 }
      );
    }

    const historyText = messages
      .map((m) => `${m.role === 'user' ? 'Nutzer' : 'KI-Buddy'}: ${m.content}`)
      .join('\n');

    const { text } = await generateWithFallback({
      systemInstruction: `Du bist der persönliche Immobilien-KI-Buddy von "gtnelqotun" und schaust dir gerade GEMEINSAM mit dem Nutzer dieses konkrete Haus an.
${langRule}
Sei locker, kompetent, ehrlich und konkret — wie ein erfahrener Freund, der sich weltweit mit Immobilien und Auswandern auskennt.
Wenn der Nutzer nach einer Nachricht an den Makler/Verkäufer fragt, schreibe sie in der passenden Landessprache (z. B. Armenisch / Russisch / Englisch) plus Übersetzung.
Halte Antworten kompakt, strukturiert und direkt nützlich.

AKTUELLES HAUS:
${JSON.stringify(
  {
    title: property.title,
    originalTitle: property.originalTitle,
    country: property.country,
    city: property.city,
    district: property.district,
    price: `${property.price} ${property.currency} (~${property.priceEur} €)`,
    rooms: property.rooms,
    areaSqm: property.areaSqm,
    plotSqm: property.plotSqm,
    yearBuilt: property.yearBuilt,
    condition: property.condition,
    matchScore: property.matchScore,
    dealRating: property.dealRating,
    dealExplanation: property.dealExplanation,
    aiSummary: property.aiSummary,
    pros: property.pros,
    cons: property.cons,
    highlights: property.highlights,
    neighborhoodCheck: property.neighborhoodCheck,
    sourceName: property.sourceName,
    sourceUrl: property.sourceUrl,
  },
  null,
  2
)}

WÜNSCHE DES NUTZERS:
${JSON.stringify(preferences, null, 2)}`,
      prompt:
        historyText ||
        'Stell mir dieses Haus kurz vor und sag mir, worauf ich achten sollte.',
      temperature: language === 'hy' ? 0.25 : 0.45,
    });

    return NextResponse.json({ reply: text });
  } catch (error) {
    console.error('[/api/buddy] Error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Fehler beim KI-Buddy.',
      },
      { status: 500 }
    );
  }
}
