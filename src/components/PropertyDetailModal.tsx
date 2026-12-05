'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  Scale,
  ShieldCheck,
  Sparkles,
  Trees,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import {
  dealBadgeInfo,
  formatPrice,
  formatPricePerSqm,
  propertyTypeLabel,
} from '@/lib/format';
import type {
  BuddyLanguage,
  CurrencyCode,
  PropertyListing,
  UserPreferences,
} from '@/lib/types';
import { AiBuddyPanel } from './AiBuddyPanel';

interface PropertyDetailModalProps {
  property: PropertyListing;
  currency: CurrencyCode;
  language: BuddyLanguage;
  preferences: UserPreferences;
  isFavorite: boolean;
  isCompared: boolean;
  onToggleFavorite: (property: PropertyListing) => void;
  onToggleCompare: (property: PropertyListing) => void;
  onClose: () => void;
}

export function PropertyDetailModal({
  property,
  currency,
  language,
  preferences,
  isFavorite,
  isCompared,
  onToggleFavorite,
  onToggleCompare,
  onClose,
}: PropertyDetailModalProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [galleryImages, setGalleryImages] = useState<string[]>(property.images);
  const [deepDescription, setDeepDescription] = useState<string>(
    property.fullDescription || ''
  );
  const [deepLoading, setDeepLoading] = useState(false);
  const [deepStatus, setDeepStatus] = useState<string | null>(null);
  const deal = dealBadgeInfo(property.dealRating);

  const runDeepScrape = async () => {
    if (deepLoading) return;
    setDeepLoading(true);
    setDeepStatus(null);
    try {
      const res = await fetch('/api/deep-scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: property.sourceUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        const merged = [
          ...new Set([...galleryImages, ...(data.images || [])]),
        ];
        setGalleryImages(merged);
        if (data.description) setDeepDescription(data.description);
        setDeepStatus(
          `${merged.length} Original-Fotos geladen (${data.provider || 'native'})`
        );
      }
    } finally {
      setDeepLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1320px] h-[94vh] bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden shadow-2xl border border-stone-200 dark:border-zinc-800 flex flex-col lg:flex-row"
      >
        {/* LEFT: Property Details (62%) */}
        <div className="flex-1 lg:w-[62%] overflow-y-auto">
          {/* Sticky Top Action Bar */}
          <div className="sticky top-0 z-20 px-5 py-3.5 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-zinc-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500 text-white shrink-0">
                <Sparkles className="w-3 h-3" />
                {property.matchScore}% Match
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${deal.className}`}
              >
                {deal.label}
              </span>
              <span className="text-xs text-stone-500 dark:text-zinc-400 truncate hidden sm:inline">
                Quelle: {property.sourceName}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleCompare(property)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  isCompared
                    ? 'bg-[#D96B43] text-white border-[#D96B43]'
                    : 'border-stone-200 dark:border-zinc-700 hover:border-[#D96B43]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isCompared ? 'Im Vergleich' : 'Vergleichen'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(property)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'border-stone-200 dark:border-zinc-700 hover:border-rose-500'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`}
                />
                <span className="hidden sm:inline">
                  {isFavorite ? 'Gemerkt' : 'Merken'}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Schließen"
                className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Gallery + Deep-Scraper Button */}
            <div className="space-y-2.5">
              <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-stone-200 dark:bg-zinc-800 relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryImages[activeImage] || galleryImages[0]}
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  disabled={deepLoading}
                  onClick={runDeepScrape}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/70 hover:bg-[#D96B43] text-white text-xs font-bold backdrop-blur-xs transition-colors cursor-pointer"
                >
                  {deepLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {deepLoading
                      ? 'Lade alle Fotos...'
                      : deepStatus || `Mehr Original-Fotos laden (${galleryImages.length})`}
                  </span>
                </button>
              </div>
              {galleryImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {galleryImages.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        activeImage === i
                          ? 'border-[#D96B43] shadow-sm'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={`Ansicht ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              {deepDescription && (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-zinc-950 border border-stone-200/80 dark:border-zinc-800 p-3 text-xs text-stone-600 dark:text-zinc-300 leading-relaxed">
                  <strong className="text-[#D96B43] block mb-1">
                    Original-Beschreibung (Deep-Scraper):
                  </strong>
                  {deepDescription}
                </div>
              )}
            </div>

            {/* Title, Location & Price */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141413] dark:text-white">
                  {property.title}
                </h2>
                {property.originalTitle &&
                  property.originalTitle !== property.title && (
                    <p className="text-xs text-stone-400 dark:text-zinc-500 mt-0.5">
                      Original: {property.originalTitle}
                    </p>
                  )}
                <div className="mt-2 flex items-center gap-1.5 text-sm text-stone-600 dark:text-zinc-400">
                  <MapPin className="w-4 h-4 text-[#D96B43]" />
                  <span>
                    {[property.district, property.city, property.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              </div>

              <div className="sm:text-right shrink-0 bg-[#FAF9F6] dark:bg-zinc-950 px-4 py-3 rounded-2xl border border-stone-200/80 dark:border-zinc-800">
                <div className="text-2xl font-extrabold text-[#D96B43]">
                  {formatPrice(property, currency)}
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400">
                  {formatPricePerSqm(property, currency)} · Original:{' '}
                  {new Intl.NumberFormat('de-DE').format(property.price)}{' '}
                  {property.currency}
                </div>
              </div>
            </div>

            {/* Key Facts Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              <FactTile
                icon={<Building2 className="w-4 h-4 text-[#D96B43]" />}
                label="Typ"
                value={propertyTypeLabel(property.propertyType)}
              />
              <FactTile
                icon={<BedDouble className="w-4 h-4 text-[#D96B43]" />}
                label="Zimmer"
                value={`${property.rooms} Zi.`}
              />
              <FactTile
                icon={<Maximize2 className="w-4 h-4 text-[#D96B43]" />}
                label="Wohnfläche"
                value={`${property.areaSqm} m²`}
              />
              <FactTile
                icon={<Trees className="w-4 h-4 text-[#D96B43]" />}
                label="Grundstück"
                value={property.plotSqm ? `${property.plotSqm} m²` : '—'}
              />
              <FactTile
                icon={<Bath className="w-4 h-4 text-[#D96B43]" />}
                label="Bäder"
                value={property.bathrooms ? `${property.bathrooms}` : '1+'}
              />
              <FactTile
                icon={<Calendar className="w-4 h-4 text-[#D96B43]" />}
                label="Baujahr"
                value={property.yearBuilt ? `${property.yearBuilt}` : 'k. A.'}
              />
            </div>

            {/* AI Summary & Deal Check */}
            <div className="rounded-2xl bg-gradient-to-br from-[#D96B43]/10 via-[#D96B43]/5 to-transparent border border-[#D96B43]/25 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#D96B43]">
                <Sparkles className="w-4 h-4" />
                <span>gtnelqotun KI-Einschätzung & Deal-Check</span>
              </div>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-zinc-200">
                {property.aiSummary}
              </p>
              <p className="text-xs font-semibold text-stone-600 dark:text-zinc-400 pt-1">
                💡 Preis-Check: {property.dealExplanation}
              </p>
            </div>

            {/* Highlights */}
            {property.highlights.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {property.highlights.map((h) => (
                  <span
                    key={h}
                    className="px-3 py-1 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300"
                  >
                    ✦ {h}
                  </span>
                ))}
              </div>
            )}

            {/* Pros & Cons */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Was richtig gut passt
                </h3>
                <ul className="space-y-1.5 text-sm text-stone-700 dark:text-zinc-200">
                  {property.pros.map((pro) => (
                    <li key={pro} className="flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">•</span>
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Worauf du achten solltest
                </h3>
                <ul className="space-y-1.5 text-sm text-stone-700 dark:text-zinc-200">
                  {property.cons.map((con) => (
                    <li key={con} className="flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Neighborhood / Expat Check */}
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950 p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold">
                  Auswanderer- & Nachbarschafts-Check
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-400 mt-1">
                  {property.neighborhoodCheck.summary}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <NeighborhoodTile
                  icon={<GraduationCap className="w-4 h-4 text-[#D96B43]" />}
                  title="Schulen & Familie"
                  text={property.neighborhoodCheck.schools}
                />
                <NeighborhoodTile
                  icon={<Wifi className="w-4 h-4 text-[#D96B43]" />}
                  title="Infrastruktur & Internet"
                  text={property.neighborhoodCheck.infrastructure}
                />
                <NeighborhoodTile
                  icon={<ShieldCheck className="w-4 h-4 text-[#D96B43]" />}
                  title="Sicherheit & Umgebung"
                  text={property.neighborhoodCheck.safety}
                />
                <NeighborhoodTile
                  icon={<Wallet className="w-4 h-4 text-[#D96B43]" />}
                  title="Lebenshaltungskosten"
                  text={property.neighborhoodCheck.costOfLiving}
                />
              </div>
            </div>

            {/* External Source CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 pb-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">
                Gefunden über <strong>{property.sourceName}</strong> · Zustand:{' '}
                <strong>{property.condition || 'Siehe Inserat'}</strong>
              </div>
              <a
                href={property.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] text-white text-sm font-bold shadow-sm transition-colors"
              >
                <span>
                  {property.hasDirectListingUrl
                    ? `Direkt zum Inserat auf ${property.sourceName}`
                    : `Exaktes Inserat auf ${property.sourceName} finden`}
                </span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* RIGHT: Sticky AI Buddy (38%) */}
        <div className="lg:w-[38%] h-[420px] lg:h-full shrink-0">
          <AiBuddyPanel
            property={property}
            preferences={preferences}
            defaultLanguage={language}
          />
        </div>
      </div>
    </div>
  );
}

function FactTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-stone-200/80 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950 p-3 flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-zinc-400 font-semibold">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-sm font-extrabold">{value}</div>
    </div>
  );
}

function NeighborhoodTile({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200/70 dark:border-zinc-800 p-3.5 space-y-1">
      <div className="flex items-center gap-1.5 font-bold text-xs text-[#141413] dark:text-white">
        {icon}
        <span>{title}</span>
      </div>
      <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
        {text}
      </p>
    </div>
  );
}
