'use client';

import { useState } from 'react';
import {
  Cloud,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
  X,
} from 'lucide-react';
import type {
  PriceAlert,
  PropertyListing,
  UserProfile,
} from '@/lib/types';

interface AuthModalProps {
  onSuccess: (payload: {
    user: UserProfile;
    favorites: PropertyListing[];
    alerts: PriceAlert[];
  }) => void;
  onClose: () => void;
}

export function AuthModal({ onSuccess, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Aktion fehlgeschlagen.');
        return;
      }
      onSuccess(data);
      onClose();
    } catch {
      setError('Verbindungsfehler. Bitte versuche es erneut.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#D96B43]/15 via-[#D96B43]/5 to-transparent border-b border-stone-200/80 dark:border-zinc-800 flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D96B43] mb-1">
              <Cloud className="w-3.5 h-3.5" />
              <span>Weltweite Konto-Synchronisation</span>
            </div>
            <h2 className="text-xl font-extrabold">
              {mode === 'register'
                ? 'Konto bei gtnelqotun erstellen'
                : 'Bei gtnelqotun anmelden'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-stone-100 dark:bg-zinc-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                  : 'text-stone-500'
              }`}
            >
              Neu registrieren
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-zinc-800 text-[#141413] dark:text-white shadow-xs'
                  : 'text-stone-500'
              }`}
            >
              Anmelden
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wide text-stone-500">
                Dein Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="z. B. Familie Arakelyan"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wide text-stone-500">
              E-Mail-Adresse *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@beispiel.de"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Passwort * (min. 6 Zeichen)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40"
              />
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <p className="text-[11px] text-stone-500 dark:text-zinc-400">
            Deine Merkliste und E-Mail-Preis-Alerts werden sicher mit deinem
            Konto synchronisiert, sodass du dich überall auf der Welt anmelden
            kannst.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {mode === 'register' ? 'Konto kostenlos erstellen' : 'Anmelden'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
