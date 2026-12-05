'use client';

import { useState } from 'react';
import {
  Bot,
  ExternalLink,
  Loader2,
  Scale,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatPrice, formatPricePerSqm } from '@/lib/format';
import type {
  CurrencyCode,
  PropertyListing,
  UserPreferences,
} from '@/lib/types';

interface CompareDrawerProps {
  properties: PropertyListing[];
  currency: CurrencyCode;
  preferences: UserPreferences;
  onRemove: (id: string) => void;
  onSelectProperty: (property: PropertyListing) => void;
  onClose: () => void;
}

export function CompareDrawer({
  properties,
  currency,
  preferences,
  onRemove,
  onSelectProperty,
  onClose,
}: CompareDrawerProps) {
  const [aiVerdict, setAiVerdict] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const runAiCompare = async () => {
    if (properties.length < 2 || loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/buddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'compare',
          properties,
          preferences,
        }),
      });
      const data = await res.json();
      setAiVerdict(data.reply || data.error || 'Kein Vergleich möglich.');
    } catch {
      setAiVerdict('Fehler beim Laden der KI-Kaufempfehlung.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden shadow-2xl border border-stone-200 dark:border-zinc-800 flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-lg">
                Haus-Vergleich ({properties.length}/3)
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Vergleiche deine Favoriten direkt nebeneinander im Amazon-Style
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-zinc-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {properties.length === 0 ? (
            <p className="text-center text-sm text-stone-500 py-10">
              Noch keine Häuser zum Vergleichen ausgewählt.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {properties.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950 overflow-hidden flex flex-col"
                >
                  <div className="relative h-36 bg-stone-200 dark:bg-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.images[0]}
                      alt={p.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      title="Aus Vergleich entfernen"
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-rose-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-xs font-extrabold bg-emerald-500 text-white">
                      {p.matchScore}% Match
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5 flex-1 flex flex-col text-xs">
                    <h3 className="font-bold text-sm line-clamp-2">{p.title}</h3>
                    <div className="text-lg font-extrabold text-[#D96B43]">
                      {formatPrice(p, currency)}
                    </div>

                    <div className="space-y-1.5 border-t border-stone-200 dark:border-zinc-800 pt-2.5 text-stone-600 dark:text-zinc-300">
                      <Row label="Ort" val={`${p.city}, ${p.country}`} />
                      <Row label="Preis/m²" val={formatPricePerSqm(p, currency)} />
                      <Row label="Zimmer" val={`${p.rooms}`} />
                      <Row label="Wohnfläche" val={`${p.areaSqm} m²`} />
                      <Row
                        label="Grundstück"
                        val={p.plotSqm ? `${p.plotSqm} m²` : '—'}
                      />
                      <Row label="Quelle" val={p.sourceName} />
                    </div>

                    <div className="pt-2 mt-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProperty(p);
                        }}
                        className="flex-1 py-2 rounded-xl bg-[#141413] dark:bg-[#D96B43] text-white font-bold cursor-pointer"
                      >
                        Details
                      </button>
                      <a
                        href={p.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-xl border border-stone-200 dark:border-zinc-700 flex items-center justify-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AI Comparison Button & Result */}
          {properties.length >= 2 && (
            <div className="rounded-2xl border border-[#D96B43]/30 bg-[#D96B43]/5 p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-[#D96B43]" />
                  <h3 className="font-extrabold text-sm sm:text-base">
                    KI-Buddy Kaufempfehlung
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={runAiCompare}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Vergleiche Häuser...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Welches Haus empfiehlt mein KI-Buddy?</span>
                    </>
                  )}
                </button>
              </div>

              {aiVerdict && (
                <div className="pt-2 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap text-stone-800 dark:text-zinc-200 border-t border-[#D96B43]/20">
                  {aiVerdict}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, val }: { label: string; val: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-stone-400 dark:text-zinc-500">{label}</span>
      <span className="font-semibold text-right truncate">{val}</span>
    </div>
  );
}
