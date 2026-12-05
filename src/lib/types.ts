export type CurrencyCode = 'EUR' | 'USD' | 'LOCAL';
export type BuddyLanguage = 'de' | 'hy' | 'en';

export type FormFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'multiselect'
  | 'boolean';

export interface DynamicFormField {
  id: string;
  section?: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  options?: string[];
  min?: number;
  max?: number;
  unit?: string;
  defaultValue?: string | number | boolean | string[];
  required?: boolean;
  hint?: string;
}

export interface DynamicFormSchema {
  title: string;
  subtitle: string;
  destination: string;
  country: string;
  city?: string;
  localCurrency: string;
  fields: DynamicFormField[];
  submitLabel: string;
}

export interface NeighborhoodCheck {
  summary: string;
  schools: string;
  infrastructure: string;
  safety: string;
  costOfLiving: string;
}

export interface PropertyListing {
  id: string;
  title: string;
  originalTitle?: string;
  country: string;
  city: string;
  district?: string;
  propertyType: 'house' | 'apartment' | 'villa' | 'townhouse' | 'land';
  price: number;
  currency: string;
  priceEur: number;
  priceUsd: number;
  rooms: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqm: number;
  plotSqm?: number;
  yearBuilt?: number;
  condition?: string;
  matchScore: number;
  dealRating: 'schnaeppchen' | 'fair' | 'hoch';
  dealExplanation: string;
  shortSummary: string;
  aiSummary: string;
  pros: string[];
  cons: string[];
  highlights: string[];
  neighborhoodCheck: NeighborhoodCheck;
  sourceName: string;
  sourceUrl: string;
  hasDirectListingUrl?: boolean;
  images: string[];
  isRealImage?: boolean;
  lat?: number;
  lng?: number;
  fullDescription?: string;
  agentTips?: string[];
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

export interface PriceAlert {
  id: string;
  email: string;
  destination: string;
  country: string;
  maxPriceEur: number;
  minRooms: number;
  propertyType: string;
  active: boolean;
  createdAt: number;
  lastCheckedAt?: number;
  lastMatchedCount?: number;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface PortalLink {
  name: string;
  url: string;
  description: string;
}

export interface SearchResponse {
  listings: PropertyListing[];
  searchSummary: string;
  marketOverview: string;
  sourcesUsed: GroundingSource[];
  portalLinks: PortalLink[];
  destination: string;
  country: string;
  localCurrency: string;
  page: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  form?: DynamicFormSchema;
  formSubmitted?: boolean;
  timestamp: number;
}

export interface BuddyMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export type UserPreferences = Record<string, string | number | boolean | string[]>;
