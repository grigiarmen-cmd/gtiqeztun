'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Globe2,
  Home,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {
  DynamicFormField,
  DynamicFormSchema,
  UserPreferences,
} from '@/lib/types';

interface DynamicFormCardProps {
  form: DynamicFormSchema;
  isSearching: boolean;
  submitted?: boolean;
  onSubmit: (values: UserPreferences, form: DynamicFormSchema) => void;
}

function getNormalizedFields(form: DynamicFormSchema): DynamicFormField[] {
  let raw: DynamicFormField[] = [];
  if (Array.isArray(form.fields) && form.fields.length > 0) {
    raw = form.fields;
  } else {
    const maybeSections = (
      form as DynamicFormSchema & {
        sections?: Array<{
          title?: string;
          name?: string;
          fields?: DynamicFormField[];
        }>;
      }
    ).sections;
    if (Array.isArray(maybeSections)) {
      raw = maybeSections.flatMap((sec) =>
        Array.isArray(sec.fields)
          ? sec.fields.map((f) => ({
              ...f,
              section: f.section || sec.title || sec.name || 'Allgemein',
            }))
          : []
      );
    }
  }

  // Guarantee unique field IDs so state & React keys never collide
  const usedIds = new Set<string>();
  return raw.map((field, idx) => {
    const baseId = (field.id || `field-${idx}`).trim();
    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId}-${suffix++}`;
    }
    usedIds.add(uniqueId);
    return { ...field, id: uniqueId };
  });
}

function parseSafeNumber(val: unknown): number | '' {
  if (val === '' || val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? val : '';
  const cleaned = String(val).replace(/[^\d.-]/g, '');
  if (!cleaned) return '';
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : '';
}

function buildInitialValues(fields: DynamicFormField[]): UserPreferences {
  const initial: UserPreferences = {};
  for (const field of fields || []) {
    if (field.type === 'number') {
      initial[field.id] = parseSafeNumber(field.defaultValue);
    } else if (field.defaultValue !== undefined) {
      initial[field.id] = field.defaultValue;
    } else if (field.type === 'multiselect') {
      initial[field.id] = [];
    } else if (field.type === 'boolean') {
      initial[field.id] = false;
    } else if (field.type === 'select' && field.options?.length) {
      initial[field.id] = field.options[0];
    } else {
      initial[field.id] = '';
    }
  }
  return initial;
}

function getSectionIcon(sectionName: string) {
  const lower = sectionName.toLowerCase();
  if (lower.includes('lage') || lower.includes('umgebung')) {
    return <MapPin className="w-4 h-4 text-[#D96B43]" />;
  }
  if (lower.includes('budget') || lower.includes('finanz')) {
    return <Wallet className="w-4 h-4 text-[#D96B43]" />;
  }
  if (lower.includes('haus') || lower.includes('raum')) {
    return <Home className="w-4 h-4 text-[#D96B43]" />;
  }
  if (lower.includes('bau') || lower.includes('technik')) {
    return <Wrench className="w-4 h-4 text-[#D96B43]" />;
  }
  if (lower.includes('no-go') || lower.includes('land')) {
    return <ShieldAlert className="w-4 h-4 text-[#D96B43]" />;
  }
  return <Globe2 className="w-4 h-4 text-[#D96B43]" />;
}

export function DynamicFormCard({
  form,
  isSearching,
  submitted,
  onSubmit,
}: DynamicFormCardProps) {
  const safeFields = useMemo(() => getNormalizedFields(form), [form]);
  const [values, setValues] = useState<UserPreferences>(() =>
    buildInitialValues(safeFields)
  );

  // Group fields by section while preserving order
  const sections = useMemo(() => {
    const groups: { name: string; fields: DynamicFormField[] }[] = [];
    const indexByName = new Map<string, number>();

    for (const field of safeFields) {
      const secName = field.section || 'Allgemeine Angaben';
      const existingIdx = indexByName.get(secName);
      if (existingIdx === undefined) {
        indexByName.set(secName, groups.length);
        groups.push({ name: secName, fields: [field] });
      } else {
        groups[existingIdx].fields.push(field);
      }
    }
    return groups;
  }, [safeFields]);

  const filledCount = useMemo(() => {
    return safeFields.filter((f) => {
      const v = values[f.id];
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === 'number') return !Number.isNaN(v) && v > 0;
      if (typeof v === 'boolean') return v;
      return typeof v === 'string' && v.trim().length > 0;
    }).length;
  }, [safeFields, values]);

  const updateField = (
    id: string,
    val: string | number | boolean | string[]
  ) => {
    setValues((prev) => ({ ...prev, [id]: val }));
  };

  const toggleMultiOption = (id: string, option: string) => {
    const current = Array.isArray(values[id]) ? (values[id] as string[]) : [];
    const exists = current.includes(option);
    const next = exists
      ? current.filter((item) => item !== option)
      : [...current, option];
    updateField(id, next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSearching) return;
    onSubmit(values, form);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/95 shadow-md overflow-hidden"
    >
      {/* Form Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#D96B43]/12 via-[#D96B43]/5 to-transparent border-b border-stone-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D96B43] mb-1">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Profi-Hauskauf-Formular
            </span>
            {form.country && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D96B43]/15 text-[#D96B43] normal-case tracking-normal">
                <MapPin className="w-3 h-3" />
                {form.destination || form.country}
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#141413] dark:text-white">
            {form.title}
          </h3>
          {form.subtitle && (
            <p className="text-xs sm:text-sm text-stone-500 dark:text-zinc-400 mt-0.5">
              {form.subtitle}
            </p>
          )}
        </div>

        <div className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 self-start sm:self-center">
          <span className="text-[#D96B43]">{filledCount}</span> /{' '}
          {safeFields.length} Kriterien aktiv
        </div>
      </div>

      {/* Sectioned Form Fields */}
      <div className="divide-y divide-stone-100 dark:divide-zinc-800/80">
        {sections.map((section, secIdx) => (
          <div key={section.name} className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#D96B43]/12 flex items-center justify-center">
                {getSectionIcon(section.name)}
              </span>
              <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#141413] dark:text-white">
                {secIdx + 1}. {section.name}
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.fields.map((field) => {
                const isWide =
                  field.type === 'multiselect' ||
                  field.id === 'extraNotes' ||
                  field.id === 'householdSize';

                return (
                  <div
                    key={field.id}
                    className={
                      isWide ? 'md:col-span-2 space-y-1.5' : 'space-y-1.5'
                    }
                  >
                    <label
                      htmlFor={`field-${field.id}`}
                      className="block text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-zinc-300"
                    >
                      {field.label}
                      {field.required && (
                        <span className="text-[#D96B43] ml-0.5">*</span>
                      )}
                    </label>

                    {field.type === 'text' && (
                      <input
                        id={`field-${field.id}`}
                        type="text"
                        value={String(values[field.id] ?? '')}
                        onChange={(e) => updateField(field.id, e.target.value)}
                        placeholder={field.placeholder || ''}
                        required={field.required}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40 focus:border-[#D96B43] transition-all"
                      />
                    )}

                    {field.type === 'number' && (
                      <div className="relative">
                        <input
                          id={`field-${field.id}`}
                          type="number"
                          min={field.min}
                          max={field.max}
                          value={parseSafeNumber(values[field.id])}
                          onChange={(e) =>
                            updateField(
                              field.id,
                              e.target.value === ''
                                ? ''
                                : parseSafeNumber(e.target.value)
                            )
                          }
                          placeholder={field.placeholder || ''}
                          required={field.required}
                          className="w-full px-3.5 py-2.5 pr-12 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40 focus:border-[#D96B43] transition-all"
                        />
                        {field.unit && (
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 dark:text-zinc-500">
                            {field.unit}
                          </span>
                        )}
                      </div>
                    )}

                    {field.type === 'select' && (
                      <select
                        id={`field-${field.id}`}
                        value={String(values[field.id] ?? '')}
                        onChange={(e) => updateField(field.id, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-[#FAF9F6] dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B43]/40 focus:border-[#D96B43] transition-all"
                      >
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}

                    {field.type === 'multiselect' && (
                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {(field.options || []).map((opt) => {
                          const selected =
                            Array.isArray(values[field.id]) &&
                            (values[field.id] as string[]).includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleMultiOption(field.id, opt)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#D96B43] text-white border-[#D96B43] shadow-xs'
                                  : 'bg-[#FAF9F6] dark:bg-zinc-950 text-stone-700 dark:text-zinc-300 border-stone-200 dark:border-zinc-700 hover:border-[#D96B43]/60'
                              }`}
                            >
                              {selected && <Check className="w-3.5 h-3.5" />}
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {field.type === 'boolean' && (
                      <button
                        type="button"
                        onClick={() => updateField(field.id, !values[field.id])}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          values[field.id]
                            ? 'bg-[#D96B43] text-white border-[#D96B43]'
                            : 'bg-[#FAF9F6] dark:bg-zinc-950 text-stone-700 dark:text-zinc-300 border-stone-200 dark:border-zinc-700'
                        }`}
                      >
                        {values[field.id] ? 'Ja, unbedingt' : 'Nein / Egal'}
                      </button>
                    )}

                    {field.hint && (
                      <p className="text-[11px] text-stone-400 dark:text-zinc-500">
                        {field.hint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Submit Bar */}
      <div className="px-5 py-4 bg-stone-50/80 dark:bg-zinc-950/60 border-t border-stone-200/80 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-stone-500 dark:text-zinc-400">
          Startet 3 parallele Live-Suchwellen über lokale & internationale
          Portale (bis zu 18+ Häuser pro Welle + unbegrenzt nachladbar).
        </p>
        <button
          type="submit"
          disabled={isSearching}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#C25730] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-all cursor-pointer shrink-0"
        >
          {isSearching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Durchsuche Portale weltweit...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>
                {submitted
                  ? 'Erneut mit diesen Angaben suchen'
                  : form.submitLabel || 'Passende Häuser weltweit suchen'}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
