'use client';

import {
  Globe2,
  Heart,
  Home,
  Languages,
  MessageSquareText,
  Moon,
  Scale,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { BuddyLanguage, CurrencyCode } from '@/lib/types';

export type ActiveTab = 'chat' | 'results' | 'favorites';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  resultsCount: number;
  favoritesCount: number;
  compareCount: number;
  onOpenCompare: () => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  localCurrencyLabel?: string;
  language: BuddyLanguage;
  onLanguageChange: (lang: BuddyLanguage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  resultsCount,
  favoritesCount,
  compareCount,
  onOpenCompare,
  currency,
  onCurrencyChange,
  localCurrencyLabel,
  language,
  onLanguageChange,
  isDark,
  onToggleTheme,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 dark:border-zinc-800/90 bg-[#FAF9F6]/90 dark:bg-[#0F1115]/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => onTabChange('chat')}
          className="flex items-center gap-2.5 group text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D96B43] to-[#B84E28] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Home className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight">
                gtnelqotun
              </span>
              <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#D96B43]/15 text-[#D96B43]">
                <Sparkles className="w-2.5 h-2.5" /> KI
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-zinc-400 hidden sm:block">
              Weltweiter Immobilienfinder
            </p>
          </div>
        </button>

        {/* Center Tabs */}
        <nav className="flex items-center gap-1 bg-stone-200/60 dark:bg-zinc-900 p-1 rounded-xl border border-stone-200/70 dark:border-zinc-800">
          <button
            onClick={() => onTabChange('chat')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white'
            }`}
          >
            <MessageSquareText className="w-4 h-4 text-[#D96B43]" />
            <span>KI-Assistent</span>
          </button>

          <button
            onClick={() => onTabChange('results')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'results'
                ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white'
            }`}
          >
            <Globe2 className="w-4 h-4 text-[#D96B43]" />
            <span>Häuser</span>
            {resultsCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-[#D96B43] text-white font-bold">
                {resultsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onTabChange('favorites')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'favorites'
                ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white'
            }`}
          >
            <Heart className="w-4 h-4 text-[#D96B43]" />
            <span className="hidden md:inline">Merkliste</span>
            {favoritesCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-stone-800 dark:bg-zinc-700 text-white font-bold">
                {favoritesCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {compareCount > 0 && (
            <button
              onClick={onOpenCompare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              <span className="hidden sm:inline">Vergleichen</span>
              <span className="px-1.5 py-0.2 bg-white/20 rounded-full text-xs">
                {compareCount}
              </span>
            </button>
          )}

          {/* Global Language Switcher (DE / ՀԱՅ / EN) */}
          <div
            className="flex items-center bg-stone-200/60 dark:bg-zinc-900 rounded-xl p-0.5 border border-stone-200/70 dark:border-zinc-800 text-xs font-bold"
            title="Sprache für KI-Assistent & KI-Buddy"
          >
            <Languages className="w-3.5 h-3.5 text-[#D96B43] ml-1.5 mr-1 hidden md:block" />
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
                onClick={() => onLanguageChange(code)}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                  language === code
                    ? 'bg-[#D96B43] text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Currency Switcher */}
          <div className="hidden sm:flex items-center bg-stone-200/60 dark:bg-zinc-900 rounded-xl p-0.5 border border-stone-200/70 dark:border-zinc-800 text-xs font-semibold">
            {(['EUR', 'USD', 'LOCAL'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                onClick={() => onCurrencyChange(code)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  currency === code
                    ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                    : 'text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white'
                }`}
              >
                {code === 'LOCAL' ? localCurrencyLabel || 'Lokal' : code}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleTheme}
            aria-label="Theme wechseln"
            className="w-9 h-9 rounded-xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-center text-stone-600 dark:text-zinc-300 hover:border-[#D96B43]/60 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
