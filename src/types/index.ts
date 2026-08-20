// ── OpenGomart Data Types ─────────────────────────────────────────
// Simplified, consistent, French-first schema

export type CategoryType =
  | 'hauts'
  | 'bas'
  | 'robes'
  | 'vestes'
  | 'chaussures'
  | 'accessoires'
  | 'sous-vêtements'
  | 'autre';

export type SeasonType = 'printemps' | 'été' | 'automne' | 'hiver';

export type OccasionType = 'casual' | 'travail' | 'soirée' | 'sport' | 'voyage' | 'formel' | 'weekend';

export type StatusType = 'propre' | 'lavage' | 'prêté' | 'archivé';

export type ConditionType = 'neuf' | 'très bon' | 'bon' | 'usé';

export type ColorName =
  | 'noir' | 'blanc' | 'gris' | 'beige' | 'crème'
  | 'bleu marine' | 'bleu clair' | 'bleu roi'
  | 'rouge' | 'bordeaux' | 'rose' | 'violet'
  | 'vert' | 'kaki' | 'olive'
  | 'jaune' | 'orange' | 'camel' | 'marron'
  | 'multicolore' | string;

export interface ClothingItem {
  id?: number;        // auto-increment (Dexie)
  name: string;
  category: CategoryType;
  color?: ColorName;
  brand?: string;
  price?: number;     // purchase price €
  imageUrl?: string;
  seasons: SeasonType[];
  occasions: OccasionType[];
  wearCount: number;
  lastWorn?: string;  // ISO date
  status?: StatusType;
  condition?: ConditionType;
  notes?: string;
  tags?: string[];
  isFavorite?: boolean;
  createdAt: string;  // ISO date
}

export interface Outfit {
  id?: number;
  name: string;
  itemIds: number[];
  occasion: OccasionType;
  seasons: SeasonType[];
  wearCount: number;
  lastWorn?: string;
  isFavorite?: boolean;
  notes?: string;
  createdAt: string;
}

export interface CalendarEntry {
  id?: number;
  date: string;       // YYYY-MM-DD
  outfitId?: number;
  itemIds?: number[];
  eventName?: string;
  weather?: string;
  rating?: number;    // 1–5
  notes?: string;
  createdAt: string;
}

export interface ShoppingVerdict {
  id?: number;
  itemName: string;
  itemUrl?: string;
  imageUrl?: string;
  estimatedPrice: number;
  category: CategoryType;
  verdict: 'ACHETER' | 'RÉFLÉCHIR' | 'PASSER';
  confidenceScore: number;  // 0–100
  matchCount: number;       // how many items it pairs with
  rationale: string;
  suggestedOutfits?: string[];
  versatilityScore: number; // 1–10
  estimatedCPW: number;
  duplicateWarning?: string;
  createdAt: string;
}

export interface PackingTrip {
  id?: number;
  destination: string;
  startDate: string;
  endDate: string;
  climate: 'chaud' | 'tempéré' | 'froid' | 'pluvieux';
  occasions: OccasionType[];
  itemIds: number[];
  suggestedOutfits?: { day: number; label: string; itemIds: number[] }[];
  notes?: string;
  createdAt: string;
}

export interface VintedListing {
  itemId: number;
  title: string;
  description: string;
  suggestedPrice: number;
  tags: string[];
}

export interface GapItem {
  id: string;
  category: CategoryType;
  name: string;
  color: string;
  impactScore: number;   // 1–10
  reason: string;
  stylingTip: string;
}
