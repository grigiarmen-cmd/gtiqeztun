'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Languages, Loader2, Sparkles, User } from 'lucide-react';
import type {
  BuddyLanguage,
  BuddyMessage,
  PropertyListing,
  UserPreferences,
} from '@/lib/types';

interface AiBuddyPanelProps {
  property: PropertyListing;
  preferences: UserPreferences;
  defaultLanguage?: BuddyLanguage;
}

const QUICK_PROMPTS_BY_LANG: Record<BuddyLanguage, string[]> = {
  de: [
    'Ist der Preis für diese Gegend fair?',
    'Welche versteckten Risiken sollte ich checken?',
    'Schreib eine höfliche Nachricht an den Makler (DE + Landessprache)',
    'Passt dieses Haus gut für eine Familie zum Auswandern?',
  ],
  hy: [
    'Արդյո՞ք գինը արդար է այս տարածքի համար։',
    'Ի՞նչ թաքնված ռիսկեր կամ խնդիրներ պետք է ստուգել։',
    'Գրիր քաղաքավարի հաղորդագրություն վաճառողին կամ բրոքերին։',
    'Այս տունը լա՞վ է ընտանիքով տեղափոխվելու համար։',
  ],
  en: [
    'Is this price fair for this area?',
    'What hidden risks should I check before buying?',
    'Draft a polite message to the agent in the local language',
    'Is this house a good fit for a relocating family?',
  ],
};

const WELCOME_BY_LANG = (lang: BuddyLanguage, title: string, city: string) => {
  if (lang === 'hy') {
    return `Բարև՛։ Ես քո **gtnelqotun** ԱԲ ընկերն եմ՝ **${title}** (${city}) տան համար։ Հարցրու ինձ ամեն ինչ՝ գնի, թաղամասի, ռիսկերի մասին, կամ ես կարող եմ անմիջապես նամակ գրել վաճառողին։`;
  }
  if (lang === 'en') {
    return `Hey! I'm your **gtnelqotun** AI Buddy for **${title}** (${city}). Ask me anything about price fairness, risks, neighborhood, or let me draft a message to the seller!`;
  }
  return `Hey! Ich bin dein **gtnelqotun** KI-Buddy für **${title}** (${city}). Frag mich alles auf Deutsch oder Armenisch (Հայերեն) zu Preis, Lage, Risiken oder Makler-Nachrichten!`;
};

const PLACEHOLDER_BY_LANG: Record<BuddyLanguage, string> = {
  de: 'Frag deinen KI-Buddy (Deutsch oder Armenisch)...',
  hy: 'Հարցրու քո ԱԲ ընկերոջը հայերենով (կամ լատինատառ)...',
  en: 'Ask your AI Buddy about this house...',
};

function renderRichText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const cleanLine = line.replace(/^\s*[\*\-]\s+/, '• ');
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className="block">
        {parts.map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={i} className="font-bold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  });
}

export function AiBuddyPanel({
  property,
  preferences,
  defaultLanguage = 'de',
}: AiBuddyPanelProps) {
  const [language, setLanguage] = useState<BuddyLanguage>(defaultLanguage);
  const [messages, setMessages] = useState<BuddyMessage[]>([
    {
      id: `buddy-welcome-${property.id}-${defaultLanguage}`,
      role: 'assistant',
      content: WELCOME_BY_LANG(defaultLanguage, property.title, property.city),
      timestamp: 0,
    },
  ]);

  useEffect(() => {
    setLanguage(defaultLanguage);
  }, [defaultLanguage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: `buddy-welcome-${property.id}-${language}`,
        role: 'assistant',
        content: WELCOME_BY_LANG(language, property.title, property.city),
        timestamp: Date.now(),
      },
    ]);
  }, [property.id, property.title, property.city, language]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: BuddyMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/buddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'property',
          language,
          property,
          preferences,
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content:
            data.reply ||
            data.error ||
            'Entschuldigung, da gab es gerade ein Verbindungsproblem.',
          timestamp: Date.now(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Konnte den KI-Buddy gerade nicht erreichen. Bitte versuche es gleich noch einmal.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FAF9F6] dark:bg-zinc-950 border-t lg:border-t-0 lg:border-l border-stone-200 dark:border-zinc-800">
      {/* Header with Language Switcher (DE / ՀԱՅ / EN) */}
      <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#D96B43] to-[#B84E28] text-white flex items-center justify-center shadow-xs shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-extrabold truncate">
                {language === 'hy' ? 'Քո ԱԲ ընկերը' : 'Dein KI-Buddy'}
              </h3>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                <Sparkles className="w-2.5 h-2.5" /> Live
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
              {language === 'hy'
                ? 'Խոսում է հայերեն և գիտի տան բոլոր տվյալները'
                : 'Deutsch · Հայերեն · English'}
            </p>
          </div>
        </div>

        {/* Language Toggle */}
        <div
          className="flex items-center bg-stone-100 dark:bg-zinc-800 rounded-xl p-0.5 border border-stone-200/80 dark:border-zinc-700 text-[11px] font-bold shrink-0"
          title="Buddy-Sprache wählen"
        >
          <Languages className="w-3 h-3 text-stone-400 ml-1.5 mr-1 hidden sm:block" />
          {(
            [
              ['de', 'DE'],
              ['hy', 'ՀԱՅ'],
              ['en', 'EN'],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setLanguage(code)}
              className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                language === code
                  ? 'bg-[#D96B43] text-white shadow-2xs'
                  : 'text-stone-600 dark:text-zinc-300 hover:text-[#141413] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5" />
              </div>
            )}
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed space-y-1 ${
                msg.role === 'user'
                  ? 'bg-[#141413] dark:bg-[#D96B43] text-white rounded-br-sm'
                  : 'bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 text-stone-800 dark:text-zinc-100 rounded-bl-sm shadow-2xs'
              }`}
            >
              {renderRichText(msg.content)}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-lg bg-stone-200 dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400 pl-9">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D96B43]" />
            <span>
              {language === 'hy'
                ? 'ԱԲ ընկերը վերլուծում է...'
                : 'KI-Buddy analysiert...'}
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-3 py-2 border-t border-stone-200/70 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/60 flex flex-wrap gap-1.5 shrink-0">
        {QUICK_PROMPTS_BY_LANG[language].map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(q)}
            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-zinc-800 hover:bg-[#D96B43]/15 hover:text-[#D96B43] text-stone-700 dark:text-zinc-300 transition-colors cursor-pointer text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={PLACEHOLDER_BY_LANG[language]}
          disabled={loading}
          className="flex-1 px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200 dark:border-zinc-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="An KI-Buddy senden"
          className="w-9 h-9 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
