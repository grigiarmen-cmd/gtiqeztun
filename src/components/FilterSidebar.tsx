'use client';

import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { PropertyListing } from '@/lib/types';

export interface FilterState {
  query: string;
  maxPriceEur: number;
  minRooms: number;
  minMatchScore: number;
  propertyType: 'all' | PropertyListing['propertyType'];
  sortBy: 'match' | 'price-asc' | 'price-desc' | 'area-desc';
}

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  maxPriceEur: 2000000,
  minRooms: 0,
  minMatchScore: 0,
  propertyType: 'all',
  sortBy: 'match',
};

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  totalCount: number;
  filteredCount: number;
}

export function FilterSidebar({
  filters,
  onChange,
  totalCount,
  filteredCount,
}: FilterSidebarProps) {
  return (
    <aside className="w-full lg:w-72 shrink-0 space-y-5 bg-white dark:bg-zinc-900/90 border border-stone-200/80 dark:border-zinc-800 rounded-2xl p-5 h-fit lg:sticky lg:top-20 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-sm">
          <SlidersHorizontal className="w-4 h-4 text-[#D96B43]" />
          <span>Filter & Sortierung</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-[#D96B43] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      <p className="text-xs text-stone-500 dark:text-zinc-400">
        Zeige <strong>{filteredCount}</strong> von {totalCount} Häusern
      </p>

      {/* Keyword Search */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
          Stichwort / Bezirk
        </label>
        <input
          type="text"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          placeholder="z. B. Garten, Jerewan, Pool..."
          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
        />
      </div>

      {/* Sort */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
          Sortieren nach
        </label>
        <select
          value={filters.sortBy}
          onChange={(e) =>
            onChange({
              ...filters,
              sortBy: e.target.value as FilterState['sortBy'],
            })
          }
          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
        >
          <option value="match">KI-Match-Score (Beste zuerst)</option>
          <option value="price-asc">Preis: Niedrig → Hoch</option>
          <option value="price-desc">Preis: Hoch → Niedrig</option>
          <option value="area-desc">Größte Wohnfläche zuerst</option>
        </select>
      </div>

      {/* Property Type */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
          Immobilientyp
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'Alle'],
              ['house', 'Haus'],
              ['villa', 'Villa'],
              ['apartment', 'Wohnung'],
              ['townhouse', 'Reihenhaus'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange({ ...filters, propertyType: val })}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                filters.propertyType === val
                  ? 'bg-[#D96B43] text-white border-[#D96B43]'
                  : 'bg-[#FAF9F6] dark:bg-zinc-950 text-stone-600 dark:text-zinc-300 border-stone-200 dark:border-zinc-700 hover:border-[#D96B43]/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Max Price */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
            Max. Preis (€)
          </span>
          <span className="font-bold text-[#D96B43]">
            {filters.maxPriceEur >= 2000000
              ? 'Alle'
              : `${new Intl.NumberFormat('de-DE').format(filters.maxPriceEur)} €`}
          </span>
        </div>
        <input
          type="range"
          min={30000}
          max={2000000}
          step={10000}
          value={filters.maxPriceEur}
          onChange={(e) =>
            onChange({ ...filters, maxPriceEur: Number(e.target.value) })
          }
          className="w-full accent-[#D96B43]"
        />
      </div>

      {/* Min Rooms */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
          Mindestzimmer
        </label>
        <div className="grid grid-cols-5 gap-1">
          {[0, 2, 3, 4, 5].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChange({ ...filters, minRooms: r })}
              className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                filters.minRooms === r
                  ? 'bg-[#141413] dark:bg-[#D96B43] text-white border-transparent'
                  : 'bg-[#FAF9F6] dark:bg-zinc-950 text-stone-600 dark:text-zinc-300 border-stone-200 dark:border-zinc-700'
              }`}
            >
              {r === 0 ? 'Alle' : `${r}+`}
            </button>
          ))}
        </div>
      </div>

      {/* Min Match Score */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wide text-stone-500 dark:text-zinc-400">
            Min. KI-Match
          </span>
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {filters.minMatchScore === 0 ? 'Alle' : `${filters.minMatchScore}%+`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={95}
          step={5}
          value={filters.minMatchScore}
          onChange={(e) =>
            onChange({ ...filters, minMatchScore: Number(e.target.value) })
          }
          className="w-full accent-emerald-600"
        />
      </div>
    </aside>
  );
}
