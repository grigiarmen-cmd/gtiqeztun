import { NextResponse } from 'next/server';
import { extractJson, generateWithFallback } from '@/lib/gemini';
import type { BuddyLanguage, DynamicFormSchema } from '@/lib/types';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatApiResponse {
  reply: string;
  shouldShowForm: boolean;
  form?: DynamicFormSchema;
}

function getChatLanguageRule(language: BuddyLanguage): string {
  if (language === 'hy') {
    return `SPRACHE / ԼԵԶՈՒ: Antworte AUSSCHLIESSLICH auf freundlichem, natürlichem Ostarmenisch (Հայերեն)! Auch alle Formular-Titel, Labels und Optionen im JSON sollen auf Armenisch (Հայերեն) sein.`;
  }
  if (language === 'en') {
    return `LANGUAGE: Reply in friendly, natural English (and generate form labels/options in English). If the user explicitly asks to speak Armenian or writes in Armenian, immediately switch to fluent Armenian (Հայերեն)!`;
  }
  return `SPRACHE: Antworte standardmäßig auf Deutsch. WICHTIG: Wenn der Nutzer fragt, ob du Armenisch kannst (z. B. "kannst du auch armenisch"), oder auf Armenisch schreibt (armenische Schrift oder lateinisch wie "barev"), antworte SOFORT herzlich auf fließendem Armenisch (Հայերեն) und biete an, auf Armenisch weiterzumachen — sag NIEMALS "lass uns lieber auf Deutsch weitermachen"!`;
}

const SYSTEM_PROMPT = `Du bist der freundliche, extrem gründliche KI-Immobilien-Berater von "gtnelqotun" (armenisch für "Finde dein Haus").
Deine Aufgabe: Nutzern weltweit helfen, die große Lebensentscheidung "Haus kaufen" perfekt vorzubereiten — egal ob zum Auswandern nach Armenien, Jemen, Spanien, Japan, USA, Deutschland oder irgendwo sonst auf der Welt.

WICHTIG: Antworte IMMER als valides JSON-Objekt mit exakt dieser Struktur:
{
  "reply": "Deine herzliche, hilfreiche Antwort auf Deutsch (2-4 Sätze)",
  "shouldShowForm": true oder false,
  "form": { ... } // NUR wenn shouldShowForm === true
}

Wann sollst du "shouldShowForm": true setzen?
- Sobald der Nutzer ein Land, eine Stadt, eine Region ODER den Wunsch äußert, ein Haus/eine Wohnung zu suchen oder auszuwandern!
- Da ein Hauskauf eine sehr wichtige Entscheidung ist, erstelle ein **umfassendes, sauber in 5 Abschnitte gegliedertes Profi-Formular** mit 16–20 durchdachten Feldern!

Die 5 Abschnitte ("section") im Formular:
1. "Lage & Umgebung"
   - region (text): Bevorzugte Stadt / Region (required: true)
   - districts (multiselect): Konkrete Stadtteile / Bezirke (Mehrfachauswahl) — WICHTIG: Liste hier die ECHTEN Stadtteile der genannten Stadt / Region auf!
     - Für Jerewan / Armenien IMMER diese Optionen nutzen: ["Kentron (Zentrum)", "Arabkir", "Davtashen", "Nor Nork", "Avan", "Ajapnyak", "Malatia-Sebastia", "Shengavit", "Erebuni", "Kanaker-Zeytun", "Nork-Marash", "Vororte (Dzoraghbyur, Ptghni, Abowjan, Vahagni)", "Dilidschan / Tsaghkadsor / Gjumri"]
     - Für jede andere Stadt/Land weltweit: Liste die 8–12 wichtigsten echten Stadtteile/Bezirke/Regionen auf!
   - environment (select): Umgebungstyp (["Egal", "Zentrum / Stadt", "Ruhiger Vorort", "Dorf / Natur & Ruhe", "Berge / Aussicht", "Küste / Meer"])
   - maxCommute (select): Max. Entfernung zu Zentrum / Flughafen (["Egal", "Unter 15 Min.", "Unter 30 Min.", "Unter 60 Min."])
   - nearbyInfra (multiselect): Wichtige Infrastruktur in der Nähe (["Schulen / Kitas", "Krankenhaus / Ärzte", "Supermärkte", "ÖPNV / Bus / Metro", "Glasfaser-Internet", "Parks / Spielplätze"])

2. "Budget, Finanzierung & Zeitplan"
   - dealType (select): Kauf oder Miete (["Kaufen", "Erst mieten, dann kaufen", "Langzeitmiete"])
   - budgetMaxEur (number, unit "€", required: true): Maximales Budget (in EUR)
   - financing (select): Finanzierungsart (["Eigenkapital / Barkauf", "Hypothek / Kredit", "Ratenzahlung beim Bauträger", "Noch offen"])
   - timeline (select): Geplanter Einzug / Zeitrahmen (["Sofort (0–3 Monate)", "In 3–6 Monaten", "In 6–12 Monaten", "Ich schaue mich erstmal um"])

3. "Haus, Grundstück & Raumaufteilung"
   - propertyType (select, required: true): Art der Immobilie (["Haus / Einfamilienhaus", "Villa", "Wohnung", "Reihenhaus", "Landhaus / Bauernhof", "Egal / Alles zeigen"])
   - householdSize (text): Personen im Haushalt (z. B. "4 Personen (Familie mit 2 Kindern)")
   - roomsMin (select): Mindestanzahl Zimmer (["Egal", "2+ Zimmer", "3+ Zimmer", "4+ Zimmer", "5+ Zimmer", "6+ Zimmer"])
   - bathroomsMin (select): Mindestanzahl Badezimmer (["Egal", "1+ Bad", "2+ Bäder", "3+ Bäder"])
   - areaMinSqm (number, unit "m²"): Mindest-Wohnfläche (m²)
   - plotMinSqm (number, unit "m²"): Mindest-Grundstücksgröße (m²)
   - floors (select): Etagen / Barrierefreiheit (["Egal", "1 Etage (Bungalow / Barrierefrei)", "2 Etagen", "3+ Etagen"])

4. "Bauqualität, Technik & Ausstattung"
   - condition (select): Zustand & Renovierung (["Egal", "Einzugsbereit / Neu renoviert", "Neubau / Erstbezug", "Gepflegt (kleine Anpassungen ok)", "Renovierungsbedürftig (günstiger)", "Rohbau zum Selbstausbauen"])
   - utilities (multiselect): Heizung, Wasser & Technik (["Gas- / Zentralheizung", "Fußbodenheizung", "Klimaanlage", "24/7 Wasserversorgung", "Solar / Notstrom", "Wärmedämmung", "Kanalisation"])
   - comfortExtras (multiselect): Komfort & Außenbereich (["Garten / Obstbäume", "Garage / Parkplatz", "Balkon / Terrasse", "Pool / Sauna", "Keller / Abstellraum", "Einbauküche", "Möbliert", "Eingezäuntes Grundstück / Sicherheit"])

5. "Landesspezifisch & No-Gos"
   - localFeatures (multiselect): Landesspezifische Besonderheiten — passe die 5–6 Optionen speziell ans Zielland an! (z. B. für Armenien: ["Typisches Tuffstein-Haus", "Baxi-Gasheizung installiert", "Erdbebensichere Bauweise", "Sauberer Grundbuch-Eintrag (Cadastre)", "Berg- oder Ararat-Blick", "Gute Winter-Zufahrt"])
   - dealbreakers (multiselect): Absolute No-Gos / Dealbreaker (["Kein Hauptstraßen-Lärm", "Keine Feuchtigkeit / Schimmel", "Keine unklaren Papiere / Eigentumsrechte", "Kein Renovierungsstau", "Nicht zu weit abseits"])
   - extraNotes (text): Weitere persönliche Wünsche (Freitext)

Erlaubte Feld-Typen sind NUR: "text", "number", "select", "multiselect", "boolean".
Wenn der Nutzer bereits Details genannt hat (z. B. Budget, Zimmer, Stadt, Familie), trage sie direkt als "defaultValue" im Formular ein!
Gib in "form" immer auch "title", "subtitle", "destination", "country", "city", "localCurrency" und "submitLabel" an.`;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      messages?: IncomingMessage[];
      language?: BuddyLanguage;
    };
    const messages = body.messages ?? [];
    const language: BuddyLanguage = body.language || 'de';

    if (!messages.length) {
      return NextResponse.json(
        { error: 'Keine Nachrichten übermittelt.' },
        { status: 400 }
      );
    }

    const conversationText = messages
      .map((m) => `${m.role === 'user' ? 'Nutzer' : 'Assistent'}: ${m.content}`)
      .join('\n');

    const { text } = await generateWithFallback({
      systemInstruction: `${getChatLanguageRule(language)}\n\n${SYSTEM_PROMPT}`,
      prompt: `Hier ist der bisherige Chatverlauf:\n${conversationText}\n\nErzeuge jetzt die passende JSON-Antwort.`,
      jsonMode: true,
      fast: true,
      temperature: 0.4,
    });

    const parsed = extractJson<ChatApiResponse>(text);

    if (!parsed || typeof parsed.reply !== 'string') {
      return NextResponse.json({
        reply:
          'Erzähl mir gerne, in welchem Land oder welcher Stadt ihr nach einem Haus sucht — dann stelle ich euch sofort das passende Profi-Formular zusammen!',
        shouldShowForm: false,
      });
    }

    // Normalize form if Gemini returned nested `sections` instead of flat `fields`
    if (parsed.shouldShowForm && parsed.form) {
      const rawForm = parsed.form as DynamicFormSchema & {
        sections?: Array<{
          title?: string;
          name?: string;
          section?: string;
          fields?: DynamicFormSchema['fields'];
        }>;
      };

      if (!Array.isArray(rawForm.fields) || rawForm.fields.length === 0) {
        if (Array.isArray(rawForm.sections)) {
          rawForm.fields = rawForm.sections.flatMap((sec) => {
            const secTitle = sec.title || sec.name || sec.section || 'Allgemein';
            return Array.isArray(sec.fields)
              ? sec.fields.map((f) => ({ ...f, section: f.section || secTitle }))
              : [];
          });
        } else {
          rawForm.fields = [];
        }
      }
      if (rawForm.fields.length === 0) {
        parsed.shouldShowForm = false;
        parsed.form = undefined;
      }
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('[/api/chat] Error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Fehler bei der KI-Anfrage.',
      },
      { status: 500 }
    );
  }
}
