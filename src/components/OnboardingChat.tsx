'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bot,
  Compass,
  Globe2,
  Loader2,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  ChatMessage,
  DynamicFormSchema,
  UserPreferences,
} from '@/lib/types';
import { DynamicFormCard } from './DynamicFormCard';

interface OnboardingChatProps {
  messages: ChatMessage[];
  isThinking: boolean;
  isSearching: boolean;
  onSendMessage: (text: string) => void;
  onSubmitForm: (values: UserPreferences, form: DynamicFormSchema) => void;
}

const STARTER_PROMPTS = [
  {
    label: 'Familienhaus in Armenien',
    prompt:
      'Hey! Unsere Familie will nach Armenien auswandern und wir suchen ein schönes Haus mit Garten und mindestens 4 Zimmern.',
  },
  {
    label: 'Villa am Meer in Griechenland',
    prompt:
      'Ich suche eine moderne Villa oder ein Haus in Griechenland in Meernähe bis 350.000 Euro.',
  },
  {
    label: 'Haus im Jemen / Naher Osten',
    prompt:
      'Zeig mir Häuser zum Kaufen im Jemen oder der Region für eine große Familie.',
  },
  {
    label: 'Ruhiges Haus in Spanien',
    prompt:
      'Wir wollen nach Spanien auswandern und suchen ein renoviertes Haus in einer familienfreundlichen Gegend.',
  },
];

export function OnboardingChat({
  messages,
  isThinking,
  isSearching,
  onSendMessage,
  onSubmitForm,
}: OnboardingChatProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, isSearching]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const isEmpty = messages.length <= 1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col min-h-[calc(100vh-4.5rem)]">
      {/* Hero Banner when starting fresh */}
      {isEmpty && (
        <div className="text-center mb-8 pt-2 sm:pt-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D96B43]/12 text-[#D96B43] text-xs font-bold mb-4">
            <Globe2 className="w-3.5 h-3.5" />
            <span>Weltweite KI-Immobiliensuche in über 190 Ländern</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141413] dark:text-white leading-tight">
            Sag mir wohin —{' '}
            <span className="text-[#D96B43]">gtnelqotun</span> findet dein Haus.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-stone-600 dark:text-zinc-400 max-w-2xl mx-auto">
            Ob Auswandern nach Armenien, Strandhaus in Spanien oder Familienhaus
            irgendwo auf der Welt: Schreib einfach drauf los, füll das smarte
            KI-Formular aus und vergleiche echte Angebote im Amazon-Style mit
            deinem persönlichen KI-Buddy.
          </p>

          {/* Starter Prompt Chips */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {STARTER_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isThinking}
                onClick={() => onSendMessage(item.prompt)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 hover:border-[#D96B43] text-xs sm:text-sm font-semibold text-stone-700 dark:text-zinc-200 shadow-xs hover:shadow-sm transition-all cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#D96B43]" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Thread */}
      <div className="flex-1 space-y-5 pb-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-9 h-9 rounded-xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-5 h-5" />
              </div>
            )}

            <div
              className={`max-w-[92%] sm:max-w-[85%] ${
                msg.role === 'user' ? 'order-1' : 'flex-1'
              }`}
            >
              <div
                className={`rounded-2xl px-4 py-3 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#141413] dark:bg-[#D96B43] text-white rounded-br-md shadow-xs'
                    : 'bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 text-[#141413] dark:text-zinc-100 rounded-bl-md shadow-xs'
                }`}
              >
                {msg.content}
              </div>

              {msg.form && (
                <DynamicFormCard
                  form={msg.form}
                  isSearching={isSearching}
                  submitted={msg.formSubmitted}
                  onSubmit={onSubmitForm}
                />
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-9 h-9 rounded-xl bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5 order-2">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isThinking && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D96B43]/15 text-[#D96B43] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200/80 dark:border-zinc-800 text-sm text-stone-500 dark:text-zinc-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D96B43]" />
              <span>Erstelle dein maßgeschneidertes Immobilien-Formular...</span>
            </div>
          </div>
        )}

        {isSearching && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D96B43] text-white flex items-center justify-center shrink-0">
              <Globe2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-[#D96B43]/10 border border-[#D96B43]/30 text-sm text-[#141413] dark:text-zinc-100 flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-[#D96B43]" />
              <span>
                <strong>gtnelqotun</strong> durchforstet gerade weltweite
                Immobilienportale, übersetzt Inserate und berechnet deine
                Match-Scores...
              </span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Sticky Bottom Input */}
      <form
        onSubmit={handleSubmit}
        className="sticky bottom-4 z-20 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-stone-200 dark:border-zinc-700 rounded-2xl p-2 shadow-lg flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="z. B. Hey, wir wollen nach Armenien auswandern und suchen ein Haus mit Garten..."
          disabled={isThinking || isSearching}
          className="flex-1 bg-transparent px-3 py-2 text-sm sm:text-base focus:outline-none placeholder:text-stone-400 dark:placeholder:text-zinc-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isThinking || isSearching}
          aria-label="Nachricht senden"
          className="w-10 h-10 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-40 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
