'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Globe2,
  Heart,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  PlusCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AlertsPanel } from '@/components/AlertsPanel';
import { AuthModal } from '@/components/AuthModal';
import { CompareDrawer } from '@/components/CompareDrawer';
import {
  DEFAULT_FILTERS,
  FilterSidebar,
  type FilterState,
} from '@/components/FilterSidebar';
import { Navbar, type ActiveTab } from '@/components/Navbar';
import { OnboardingChat } from '@/components/OnboardingChat';
import { PropertyCard } from '@/components/PropertyCard';
import { PropertyDetailModal } from '@/components/PropertyDetailModal';
import type {
  BuddyLanguage,
  ChatMessage,
  CurrencyCode,
  DynamicFormSchema,
  PriceAlert,
  PropertyListing,
  SearchResponse,
  UserPreferences,
  UserProfile,
} from '@/lib/types';

const PropertyMap = dynamic(
  () => import('@/components/PropertyMap').then((m) => m.PropertyMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[580px] rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-center text-sm text-stone-500">
        Lade interaktive Weltkarte...
      </div>
    ),
  }
);

const WELCOME_MESSAGES: Record<BuddyLanguage, string> = {
  de: 'Willkommen bei gtnelqotun! 🏡 Sag mir einfach, in welchem Land oder welcher Stadt ihr ein Haus sucht (z. B. Armenien, Spanien, Jemen, Japan oder irgendwo sonst auf der Welt) — ich schicke dir sofort ein maßgeschneidertes Profi-Formular und lade dir echte, aktuell gelistete Häuser mit Original-Fotos & Direktlinks.',
  hy: 'Բարի գալուստ gtnelqotun։ 🏡 Պարզապես գրիր, թե որ երկրում կամ քաղաքում եք տուն փնտրում (օրինակ՝ Հայաստան, Երևան, Կենտրոն, Արաբկիր կամ աշխարհի ցանկացած վայր) — ես անմիջապես կուղարկեմ մանրամասն ձևաթուղթ և կբեռնեմ իրական, ակտիվ տների հայտարարություններ՝ իրական նկարներով ու ուղիղ հղումներով։',
  en: 'Welcome to gtnelqotun! 🏡 Just tell me which country or city you are looking for a home in — I will send you a tailored house-buying form and load real, active listings with original photos & direct links.',
};

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'assistant',
  content: WELCOME_MESSAGES.de,
  timestamp: 0,
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [resultsView, setResultsView] = useState<'grid' | 'map'>('grid');
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');
  const [language, setLanguage] = useState<BuddyLanguage>('de');
  const [isDark, setIsDark] = useState(false);

  // User account & synced data
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);

  // Chat & Form state
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [isThinking, setIsThinking] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastPreferences, setLastPreferences] = useState<UserPreferences>({});
  const [lastForm, setLastForm] = useState<DynamicFormSchema | null>(null);

  // Search results state
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Selected property, Favorites, Compare
  const [selectedProperty, setSelectedProperty] =
    useState<PropertyListing | null>(null);
  const [favorites, setFavorites] = useState<PropertyListing[]>([]);
  const [compareList, setCompareList] = useState<PropertyListing[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Restore theme, local favorites, and logged-in user session
  useEffect(() => {
    try {
      const savedFavs = localStorage.getItem('gtnelqotun_favorites');
      if (savedFavs) {
        setFavorites(JSON.parse(savedFavs));
      }
      const savedTheme = localStorage.getItem('gtnelqotun_theme');
      if (savedTheme === 'dark') {
        setIsDark(true);
        document.documentElement.classList.add('dark');
      }
    } catch {
      // ignore storage errors
    }

    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          if (Array.isArray(data.alerts)) setAlerts(data.alerts);
          if (Array.isArray(data.favorites) && data.favorites.length > 0) {
            setFavorites(data.favorites);
          }
        }
      })
      .catch(() => {});
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('gtnelqotun_theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const persistFavorites = (next: PropertyListing[]) => {
    try {
      localStorage.setItem('gtnelqotun_favorites', JSON.stringify(next));
    } catch {
      // ignore
    }
    if (user) {
      fetch('/api/favorites', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites: next }),
      }).catch(() => {});
    }
  };

  const toggleFavorite = (property: PropertyListing) => {
    setFavorites((prev) => {
      const exists = prev.some((p) => p.id === property.id);
      const next = exists
        ? prev.filter((p) => p.id !== property.id)
        : [property, ...prev];
      persistFavorites(next);
      return next;
    });
  };

  const toggleCompare = (property: PropertyListing) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === property.id);
      if (exists) return prev.filter((p) => p.id !== property.id);
      if (prev.length >= 3) {
        return [...prev.slice(1), property];
      }
      return [...prev, property];
    });
  };

  const handleAuthSuccess = (payload: {
    user: UserProfile;
    favorites: PropertyListing[];
    alerts: PriceAlert[];
  }) => {
    setUser(payload.user);
    setAlerts(payload.alerts || []);

    // Merge local favorites with cloud-synced favorites
    const mergedMap = new Map<string, PropertyListing>();
    for (const f of [...(payload.favorites || []), ...favorites]) {
      mergedMap.set(f.id, f);
    }
    const merged = Array.from(mergedMap.values());
    setFavorites(merged);

    fetch('/api/favorites', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ favorites: merged }),
    }).catch(() => {});
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setAlerts([]);
  };

  const handleLanguageChange = (nextLang: BuddyLanguage) => {
    setLanguage(nextLang);
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome-1'
        ? [{ ...prev[0], content: WELCOME_MESSAGES[nextLang] }]
        : prev
    );
  };

  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsThinking(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply ||
          data.error ||
          'Sag mir gerne nochmal, wo ihr sucht — dann erstelle ich sofort euer Formular!',
        form: data.shouldShowForm ? data.form : undefined,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'Ups, da gab es kurz einen Verbindungsfehler. Versuch es bitte direkt nochmal!',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSubmitForm = async (
    values: UserPreferences,
    form: DynamicFormSchema
  ) => {
    setLastPreferences(values);
    setLastForm(form);
    setIsSearching(true);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: form.destination,
          country: form.country,
          city: form.city,
          localCurrency: form.localCurrency,
          preferences: values,
          page: 1,
          excludeTitles: [],
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.listings) {
        throw new Error(data.error || 'Suche fehlgeschlagen.');
      }

      setSearchResult(data as SearchResponse);
      setFilters(DEFAULT_FILTERS);
      setMessages((prev) =>
        prev.map((m) =>
          m.form?.title === form.title ? { ...m, formSubmitted: true } : m
        )
      );
      setActiveTab('results');
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `search-err-${Date.now()}`,
          role: 'assistant',
          content: `Bei der weltweiten Suche gab es einen Fehler: ${
            err instanceof Error ? err.message : 'Unbekannter Fehler'
          }. Bitte probiere es gleich noch einmal!`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLoadMore = async () => {
    if (!searchResult || !lastForm || isLoadingMore) return;
    setIsLoadingMore(true);

    try {
      const nextPage = (searchResult.page || 1) + 1;
      const excludeTitles = searchResult.listings.map((l) => l.title);

      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: lastForm.destination,
          country: lastForm.country,
          city: lastForm.city,
          localCurrency: lastForm.localCurrency,
          preferences: lastPreferences,
          page: nextPage,
          excludeTitles,
        }),
      });

      const data = (await res.json()) as SearchResponse;
      if (!res.ok || !Array.isArray(data.listings)) {
        return;
      }

      setSearchResult((prev) => {
        if (!prev) return data;
        const existingUrls = new Set(prev.sourcesUsed.map((s) => s.url));
        const mergedSources = [
          ...prev.sourcesUsed,
          ...data.sourcesUsed.filter((s) => !existingUrls.has(s.url)),
        ];
        const existingPortals = new Set(
          (prev.portalLinks || []).map((p) => p.name.toLowerCase())
        );
        const mergedPortals = [
          ...(prev.portalLinks || []),
          ...(data.portalLinks || []).filter(
            (p) => !existingPortals.has(p.name.toLowerCase())
          ),
        ];

        return {
          ...prev,
          listings: [...prev.listings, ...data.listings],
          sourcesUsed: mergedSources,
          portalLinks: mergedPortals,
          page: nextPage,
        };
      });
    } catch {
      // keep existing listings intact
    } finally {
      setIsLoadingMore(false);
    }
  };

  const filteredListings = useMemo(() => {
    const source = searchResult?.listings ?? [];
    const q = filters.query.trim().toLowerCase();

    const list = source.filter((item) => {
      if (q) {
        const hay = [
          item.title,
          item.city,
          item.district,
          item.country,
          item.shortSummary,
          item.sourceName,
          ...item.highlights,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.maxPriceEur < 2000000 && item.priceEur > filters.maxPriceEur) {
        return false;
      }
      if (filters.minRooms > 0 && item.rooms < filters.minRooms) return false;
      if (
        filters.minMatchScore > 0 &&
        item.matchScore < filters.minMatchScore
      ) {
        return false;
      }
      if (
        filters.propertyType !== 'all' &&
        item.propertyType !== filters.propertyType
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'price-asc') return a.priceEur - b.priceEur;
      if (filters.sortBy === 'price-desc') return b.priceEur - a.priceEur;
      if (filters.sortBy === 'area-desc') return b.areaSqm - a.areaSqm;
      return b.matchScore - a.matchScore;
    });
  }, [searchResult, filters]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.id)),
    [favorites]
  );
  const compareIds = useMemo(
    () => new Set(compareList.map((c) => c.id)),
    [compareList]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        resultsCount={searchResult?.listings.length ?? 0}
        favoritesCount={favorites.length}
        alertsCount={alerts.length}
        compareCount={compareList.length}
        onOpenCompare={() => setCompareOpen(true)}
        currency={currency}
        onCurrencyChange={setCurrency}
        localCurrencyLabel={searchResult?.localCurrency}
        language={language}
        onLanguageChange={handleLanguageChange}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {/* TAB 1: Onboarding Chat & Dynamic Form */}
        {activeTab === 'chat' && (
          <OnboardingChat
            messages={messages}
            isThinking={isThinking}
            isSearching={isSearching}
            onSendMessage={handleSendMessage}
            onSubmitForm={handleSubmitForm}
          />
        )}

        {/* TAB 2: Amazon-Style Marketplace Results + Interactive Map */}
        {activeTab === 'results' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
            {!searchResult ? (
              <div className="max-w-lg mx-auto text-center py-20 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center mx-auto">
                  <Globe2 className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-extrabold">
                  Noch keine Suche gestartet
                </h2>
                <p className="text-sm text-stone-500 dark:text-zinc-400">
                  Sag unserem KI-Assistenten kurz, wo du ein Haus suchst und
                  füll das Profi-Formular aus — dann erscheinen hier deine
                  weltweiten Ergebnisse.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] text-white text-sm font-bold cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Zum KI-Assistenten
                </button>
              </div>
            ) : (
              <>
                {/* Top Summary Banner */}
                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D96B43]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          Live-Suche · {searchResult.destination}
                        </span>
                      </div>
                      <h1 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                        {searchResult.listings.length} Häuser geladen (Welle{' '}
                        {searchResult.page || 1})
                      </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Grid vs Map View Toggle */}
                      <div className="flex items-center bg-stone-100 dark:bg-zinc-950 p-0.5 rounded-xl border border-stone-200 dark:border-zinc-800 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setResultsView('grid')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                            resultsView === 'grid'
                              ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                              : 'text-stone-500'
                          }`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>Liste</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setResultsView('map')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                            resultsView === 'map'
                              ? 'bg-[#D96B43] text-white shadow-xs'
                              : 'text-stone-500'
                          }`}
                        >
                          <MapIcon className="w-3.5 h-3.5" />
                          <span>Karte</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isLoadingMore}
                        onClick={handleLoadMore}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        {isLoadingMore ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PlusCircle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isLoadingMore
                            ? 'Lade nächste Seiten...'
                            : '+36 weitere echte Häuser laden'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('chat')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-[#D96B43] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Formular
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                    {searchResult.searchSummary}
                  </p>

                  {searchResult.marketOverview && (
                    <div className="flex items-start gap-2 text-xs text-stone-600 dark:text-zinc-400 bg-[#FAF9F6] dark:bg-zinc-950 rounded-xl p-3 border border-stone-200/60 dark:border-zinc-800">
                      <TrendingUp className="w-4 h-4 text-[#D96B43] shrink-0 mt-0.5" />
                      <span>
                        <strong>Markt-Check:</strong>{' '}
                        {searchResult.marketOverview}
                      </span>
                    </div>
                  )}

                  {searchResult.portalLinks &&
                    searchResult.portalLinks.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                          Direktlinks zu den größten Immobilien-Websites für{' '}
                          {searchResult.country}:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {searchResult.portalLinks.map((portal) => (
                            <a
                              key={portal.url}
                              href={portal.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={portal.description}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D96B43]/10 hover:bg-[#D96B43] text-[#D96B43] hover:text-white text-xs font-bold border border-[#D96B43]/25 transition-colors"
                            >
                              <Globe2 className="w-3.5 h-3.5" />
                              <span>{portal.name}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                </div>

                {/* Amazon-Style Layout: Filter Sidebar + Grid OR Interactive Map */}
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                  <FilterSidebar
                    filters={filters}
                    onChange={setFilters}
                    totalCount={searchResult.listings.length}
                    filteredCount={filteredListings.length}
                  />

                  <div className="flex-1 w-full space-y-6">
                    {filteredListings.length === 0 ? (
                      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center space-y-2">
                        <p className="font-bold">
                          Keine Häuser entsprechen den aktuellen Filtern.
                        </p>
                        <button
                          type="button"
                          onClick={() => setFilters(DEFAULT_FILTERS)}
                          className="text-xs font-bold text-[#D96B43] hover:underline cursor-pointer"
                        >
                          Alle Filter zurücksetzen
                        </button>
                      </div>
                    ) : resultsView === 'map' ? (
                      <PropertyMap
                        listings={filteredListings}
                        currency={currency}
                        onSelect={setSelectedProperty}
                      />
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                          {filteredListings.map((property) => (
                            <PropertyCard
                              key={property.id}
                              property={property}
                              currency={currency}
                              isFavorite={favoriteIds.has(property.id)}
                              isCompared={compareIds.has(property.id)}
                              onToggleFavorite={toggleFavorite}
                              onToggleCompare={toggleCompare}
                              onSelect={setSelectedProperty}
                            />
                          ))}
                        </div>

                        <div className="rounded-2xl border border-dashed border-[#D96B43]/40 bg-[#D96B43]/5 p-6 text-center space-y-3">
                          <p className="text-sm font-bold text-[#141413] dark:text-white">
                            Noch nicht das perfekte Haus dabei?
                          </p>
                          <button
                            type="button"
                            disabled={isLoadingMore}
                            onClick={handleLoadMore}
                            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm transition-all cursor-pointer"
                          >
                            {isLoadingMore ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Lade weitere echte Häuser...</span>
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-4 h-4" />
                                <span>Noch mehr echte Häuser laden (+36)</span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: Favorites */}
        {activeTab === 'favorites' && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h1 className="text-2xl font-extrabold flex items-center gap-2">
                  <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
                  Deine Merkliste
                </h1>
                <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1">
                  {user
                    ? `Synchronisiert mit deinem Konto (${user.email})`
                    : 'Melde dich an, um deine Merkliste weltweit auf allen Geräten zu synchronisieren.'}
                </p>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#D96B43] text-white text-xs font-bold self-start cursor-pointer"
                >
                  Jetzt synchronisieren (Anmelden)
                </button>
              )}
            </div>

            {favorites.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-12 text-center space-y-3">
                <p className="font-bold text-stone-700 dark:text-zinc-200">
                  Deine Merkliste ist noch leer.
                </p>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  Klicke auf das Herz-Symbol bei einem Haus, um es hier
                  abzuspeichern.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {favorites.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    currency={currency}
                    isFavorite={true}
                    isCompared={compareIds.has(property.id)}
                    onToggleFavorite={toggleFavorite}
                    onToggleCompare={toggleCompare}
                    onSelect={setSelectedProperty}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Price Alerts per E-Mail */}
        {activeTab === 'alerts' && (
          <AlertsPanel
            user={user}
            alerts={alerts}
            defaultDestination={searchResult?.destination || 'Armenien (Jerewan)'}
            defaultMaxPrice={Number(lastPreferences.budgetMaxEur) || 100000}
            onAlertsUpdated={setAlerts}
            onRequestAuth={() => setAuthOpen(true)}
          />
        )}
      </main>

      {/* Split-Screen Detail Modal + Live AI Buddy + Deep-Scraper */}
      {selectedProperty && (
        <PropertyDetailModal
          property={selectedProperty}
          currency={currency}
          language={language}
          preferences={lastPreferences}
          isFavorite={favoriteIds.has(selectedProperty.id)}
          isCompared={compareIds.has(selectedProperty.id)}
          onToggleFavorite={toggleFavorite}
          onToggleCompare={toggleCompare}
          onClose={() => setSelectedProperty(null)}
        />
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && (
        <CompareDrawer
          properties={compareList}
          currency={currency}
          preferences={lastPreferences}
          onRemove={(id) =>
            setCompareList((prev) => prev.filter((p) => p.id !== id))
          }
          onSelectProperty={setSelectedProperty}
          onClose={() => setCompareOpen(false)}
        />
      )}

      {/* Login / Register Modal */}
      {authOpen && (
        <AuthModal
          onSuccess={handleAuthSuccess}
          onClose={() => setAuthOpen(false)}
        />
      )}
    </div>
  );
}
