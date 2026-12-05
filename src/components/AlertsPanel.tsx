'use client';

import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Loader2,
  Mail,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import type { PriceAlert, UserProfile } from '@/lib/types';

interface AlertsPanelProps {
  user: UserProfile | null;
  alerts: PriceAlert[];
  defaultDestination?: string;
  defaultMaxPrice?: number;
  onAlertsUpdated: (alerts: PriceAlert[]) => void;
  onRequestAuth: () => void;
}

export function AlertsPanel({
  user,
  alerts,
  defaultDestination = 'Armenien (Jerewan)',
  defaultMaxPrice = 100000,
  onAlertsUpdated,
  onRequestAuth,
}: AlertsPanelProps) {
  const [destination, setDestination] = useState(defaultDestination);
  const [maxPriceEur, setMaxPriceEur] = useState(defaultMaxPrice);
  const [minRooms, setMinRooms] = useState(3);
  const [propertyType, setPropertyType] = useState('Haus / Einfamilienhaus');
  const [email, setEmail] = useState(user?.email || '');
  const [creating, setCreating] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestAuth();
      return;
    }
    setCreating(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email || user.email,
          destination,
          country: destination.split('(')[0].trim() || 'Armenien',
          maxPriceEur,
          minRooms,
          propertyType,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.alerts)) {
        onAlertsUpdated(data.alerts);
        setFeedback('Preis-Alert erfolgreich gespeichert!');
      } else {
        setFeedback(data.error || 'Fehler beim Speichern.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.alerts)) {
      onAlertsUpdated(data.alerts);
    }
  };

  const handleCheckNow = async (alertId: string) => {
    setCheckingId(alertId);
    setFeedback(null);
    try {
      const res = await fetch('/api/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId }),
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.alerts)) onAlertsUpdated(data.alerts);
        setFeedback(
          data.emailResult?.message ||
            `${data.matchedCount} passende Häuser gefunden!`
        );
      }
    } finally {
      setCheckingId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Bell className="w-6 h-6 text-[#D96B43]" />
          Preis-Alerts per E-Mail
        </h1>
        <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1">
          Lass dich automatisch informieren, sobald neue Häuser unter deinem
          Wunschbudget online gehen.
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center mx-auto">
            <Mail className="w-6 h-6" />
          </div>
          <h2 className="font-extrabold text-lg">
            Melde dich an für synchronisierte E-Mail-Preis-Alerts
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-zinc-400 max-w-md mx-auto">
            Mit deinem kostenlosen gtnelqotun-Konto werden deine Preis-Alerts
            und deine Merkliste weltweit über alle Geräte hinweg synchronisiert.
          </p>
          <button
            type="button"
            onClick={onRequestAuth}
            className="px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] text-white text-sm font-bold cursor-pointer"
          >
            Jetzt Konto erstellen / Anmelden
          </button>
        </div>
      ) : (
        <>
          {/* Create Alert Form */}
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4 shadow-xs"
          >
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-[#D96B43]">
              Neuen Preis-Alert anlegen
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500">
                  Zielregion / Land
                </label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500">
                  Max. Preis (€)
                </label>
                <input
                  type="number"
                  required
                  min={10000}
                  value={maxPriceEur}
                  onChange={(e) => setMaxPriceEur(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500">
                  Min. Zimmer
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={minRooms}
                  onChange={(e) => setMinRooms(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500">
                  E-Mail für Alerts
                </label>
                <input
                  type="email"
                  required
                  value={email || user.email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-xs font-semibold"
              >
                <option value="Haus / Einfamilienhaus">
                  Haus / Einfamilienhaus
                </option>
                <option value="Wohnung">Wohnung</option>
                <option value="Villa">Villa</option>
                <option value="Grundstück">Grundstück</option>
              </select>

              <button
                type="submit"
                disabled={creating}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>Preis-Alert aktivieren</span>
              </button>
            </div>
          </form>

          {feedback && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Active Alerts List */}
          <div className="space-y-3">
            <h2 className="font-extrabold text-sm">
              Deine aktiven Preis-Alerts ({alerts.length})
            </h2>
            {alerts.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Noch keine Preis-Alerts angelegt.
              </p>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-extrabold text-sm">
                      {alert.destination} · {alert.propertyType}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      Max.{' '}
                      <strong className="text-[#D96B43]">
                        {new Intl.NumberFormat('de-DE').format(
                          alert.maxPriceEur
                        )}{' '}
                        €
                      </strong>{' '}
                      · Min. {alert.minRooms} Zi. · E-Mail: {alert.email}
                    </div>
                    {alert.lastCheckedAt && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        Zuletzt geprüft:{' '}
                        {new Date(alert.lastCheckedAt).toLocaleString('de-DE')}{' '}
                        ({alert.lastMatchedCount ?? 0} Treffer)
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={checkingId === alert.id}
                      onClick={() => handleCheckNow(alert.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141413] dark:bg-[#D96B43] text-white text-xs font-bold cursor-pointer"
                    >
                      {checkingId === alert.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Jetzt prüfen & mailen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(alert.id)}
                      className="w-9 h-9 rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-rose-500 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
