import type { CurrencyCode, PropertyListing } from './types';

export function formatPrice(
  property: PropertyListing,
  currency: CurrencyCode
): string {
  if (currency === 'EUR') {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(property.priceEur);
  }

  if (currency === 'USD') {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(property.priceUsd);
  }

  // LOCAL
  try {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: property.currency || 'USD',
      maximumFractionDigits: 0,
    }).format(property.price);
  } catch {
    return `${new Intl.NumberFormat('de-DE').format(property.price)} ${property.currency}`;
  }
}

export function formatPricePerSqm(
  property: PropertyListing,
  currency: CurrencyCode
): string {
  if (!property.areaSqm || property.areaSqm <= 0) return '';
  const base =
    currency === 'EUR'
      ? property.priceEur
      : currency === 'USD'
        ? property.priceUsd
        : property.price;
  const symbol =
    currency === 'EUR' ? '€' : currency === 'USD' ? '$' : property.currency;
  const perSqm = Math.round(base / property.areaSqm);
  return `${new Intl.NumberFormat('de-DE').format(perSqm)} ${symbol}/m²`;
}

export function propertyTypeLabel(
  type: PropertyListing['propertyType']
): string {
  switch (type) {
    case 'house':
      return 'Haus';
    case 'villa':
      return 'Villa';
    case 'apartment':
      return 'Wohnung';
    case 'townhouse':
      return 'Reihenhaus';
    case 'land':
      return 'Grundstück';
    default:
      return 'Immobilie';
  }
}

export function dealBadgeInfo(rating: PropertyListing['dealRating']): {
  label: string;
  className: string;
} {
  switch (rating) {
    case 'schnaeppchen':
      return {
        label: 'Top-Deal',
        className:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      };
    case 'hoch':
      return {
        label: 'Gehoben',
        className:
          'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
      };
    default:
      return {
        label: 'Fairer Preis',
        className:
          'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
      };
  }
}
