'use client';

import { useState } from 'react';
import {
  BedDouble,
  Bot,
  ExternalLink,
  Heart,
  MapPin,
  Maximize2,
  Scale,
  Sparkles,
  Trees,
} from 'lucide-react';
import {
  dealBadgeInfo,
  formatPrice,
  formatPricePerSqm,
  propertyTypeLabel,
} from '@/lib/format';
import type { CurrencyCode, PropertyListing } from '@/lib/types';

interface PropertyCardProps {
  property: PropertyListing;
  currency: CurrencyCode;
  isFavorite: boolean;
  isCompared: boolean;
  onToggleFavorite: (property: PropertyListing) => void;
  onToggleCompare: (property: PropertyListing) => void;
  onSelect: (property: PropertyListing) => void;
}

export function PropertyCard({
  property,
  currency,
  isFavorite,
  isCompared,
  onToggleFavorite,
  onToggleCompare,
  onSelect,
}: PropertyCardProps) {
  const [imgSrc, setImgSrc] = useState(property.images[0]);
  const deal = dealBadgeInfo(property.dealRating);

  const matchColor =
    property.matchScore >= 85
      ? 'bg-emerald-500 text-white'
      : property.matchScore >= 72
        ? 'bg-amber-500 text-white'
        : 'bg-stone-700 text-white';

  return (
    <article className="group bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-[#D96B43]/50 transition-all duration-200 flex flex-col">
      {/* Image Header */}
      <div
        onClick={() => onSelect(property)}
        className="relative aspect-[16/10] bg-stone-200 dark:bg-zinc-800 overflow-hidden cursor-pointer"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={property.title}
          onError={() => {
            if (property.images[1] && imgSrc !== property.images[1]) {
              setImgSrc(property.images[1]);
            }
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Left: Match Score + Type */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold shadow-sm ${matchColor}`}
          >
            <Sparkles className="w-3 h-3" />
            {property.matchScore}% Match
          </span>
          <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-black/60 text-white backdrop-blur-xs">
            {propertyTypeLabel(property.propertyType)}
          </span>
        </div>

        {/* Top Right: Favorite + Compare */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onToggleCompare(property)}
            title="Zum Vergleich hinzufügen"
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer ${
              isCompared
                ? 'bg-[#D96B43] text-white shadow-sm'
                : 'bg-black/45 text-white hover:bg-black/70'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(property)}
            title="Auf Merkliste speichern"
            className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-xs transition-all cursor-pointer ${
              isFavorite
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-black/45 text-white hover:bg-black/70'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom Left: Source Portal Badge */}
        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/90 dark:bg-zinc-900/90 text-stone-800 dark:text-zinc-200 backdrop-blur-xs shadow-xs">
            <ExternalLink className="w-3 h-3 text-[#D96B43]" />
            {property.sourceName}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Price + Deal Badge */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[#141413] dark:text-white">
              {formatPrice(property, currency)}
            </div>
            <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              {formatPricePerSqm(property, currency)}
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${deal.className}`}
          >
            {deal.label}
          </span>
        </div>

        {/* Title & Location */}
        <h3
          onClick={() => onSelect(property)}
          className="mt-2.5 font-bold text-sm sm:text-[15px] leading-snug text-[#141413] dark:text-white line-clamp-2 group-hover:text-[#D96B43] transition-colors cursor-pointer"
        >
          {property.title}
        </h3>

        <div className="mt-1.5 flex items-center gap-1 text-xs text-stone-500 dark:text-zinc-400">
          <MapPin className="w-3.5 h-3.5 text-[#D96B43] shrink-0" />
          <span className="truncate">
            {[property.district, property.city, property.country]
              .filter(Boolean)
              .join(', ')}
          </span>
        </div>

        {/* Metrics Row */}
        <div className="mt-3 py-2.5 border-y border-stone-100 dark:border-zinc-800 flex items-center gap-3 text-xs font-semibold text-stone-700 dark:text-zinc-300">
          <span className="inline-flex items-center gap-1">
            <BedDouble className="w-3.5 h-3.5 text-stone-400" />
            {property.rooms} Zi.
          </span>
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="w-3.5 h-3.5 text-stone-400" />
            {property.areaSqm} m²
          </span>
          {property.plotSqm ? (
            <span className="inline-flex items-center gap-1">
              <Trees className="w-3.5 h-3.5 text-stone-400" />
              {property.plotSqm} m² Grd.
            </span>
          ) : null}
        </div>

        {/* KI Summary */}
        <p className="mt-2.5 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed line-clamp-2 flex-1">
          {property.shortSummary}
        </p>

        {/* Action Button */}
        <div className="mt-4 pt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(property)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141413] dark:bg-[#D96B43] hover:bg-[#D96B43] dark:hover:bg-[#C25730] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Details & KI-Buddy</span>
          </button>
          <a
            href={property.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Original-Inserat öffnen"
            className="w-9 h-9 rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-[#D96B43] flex items-center justify-center text-stone-600 dark:text-zinc-300 hover:text-[#D96B43] transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </article>
  );
}
