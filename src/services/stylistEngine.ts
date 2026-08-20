import type { ClothingItem, CategoryType } from '../types';

export interface OutfitSuggestion {
  items: ClothingItem[];
  score: number;
  note: string;
}

interface OutfitContext {
  weather?: string;
  temperature?: number;
  occasion?: string;
}

// ── Color harmony helpers ────────────────────────────────────────
const NEUTRAL_COLORS = ['noir', 'blanc', 'gris', 'beige', 'crème', 'camel', 'kaki', 'marron'];
const isNeutral = (color?: string) => !color || NEUTRAL_COLORS.some(n => (color || '').toLowerCase().includes(n));

// ── Category role helpers ────────────────────────────────────────
const TOP_CATS: CategoryType[] = ['hauts'];
const BOTTOM_CATS: CategoryType[] = ['bas'];
const OUTER_CATS: CategoryType[] = ['vestes'];
const SHOE_CATS: CategoryType[] = ['chaussures'];
const DRESS_CATS: CategoryType[] = ['robes'];
const ACC_CATS: CategoryType[] = ['accessoires'];

function pickRandom<T>(arr: T[], count = 1): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function outfitScore(items: ClothingItem[], context: OutfitContext): number {
  let score = 50;
  const temp = context.temperature ?? 18;
  const weather = context.weather ?? 'ensoleillé';

  // Weather appropriateness
  const hasOuter = items.some(i => OUTER_CATS.includes(i.category));
  if (temp < 12 && !hasOuter) score -= 15;
  if (temp > 25 && hasOuter) score -= 10;

  // Rain check
  const hasRainCoat = items.some(i => (i.tags || []).includes('imperméable') || i.color === 'kaki');
  if (weather === 'pluvieux' && !hasRainCoat) score -= 8;

  // Color harmony
  const colors = items.map(i => i.color).filter(Boolean) as string[];
  const neutralCount = colors.filter(isNeutral).length;
  score += neutralCount * 5;

  // CPW bonus (more worn = more reliable)
  const avgWear = items.reduce((s, i) => s + (i.wearCount || 0), 0) / items.length;
  score += Math.min(avgWear * 2, 20);

  // Variety bonus
  const categories = new Set(items.map(i => i.category));
  score += categories.size * 5;

  return Math.min(100, Math.max(0, score));
}

function stylistNote(items: ClothingItem[], context: OutfitContext): string {
  const temp = context.temperature ?? 18;
  const colors = items.map(i => i.color).filter(Boolean) as string[];
  const allNeutral = colors.every(isNeutral);

  const notes: string[] = [];
  
  if (allNeutral) notes.push('Palette neutre parfaitement cohérente.');
  if (temp > 25) notes.push('Tenu légère adaptée à la chaleur.');
  if (temp < 10) notes.push('Layering cosy pour affronter le froid.');
  if (items.some(i => i.isFavorite)) notes.push('Un de tes favoris au cœur de la tenue.');
  if (items.some(i => (i.wearCount || 0) === 0)) notes.push('Parfait pour dépoussiérer une pièce jamais portée !');
  
  const brands = [...new Set(items.map(i => i.brand).filter(Boolean))];
  if (brands.length === 1) notes.push(`Tout Mono-marque ${brands[0]} — respect.`);

  if (notes.length === 0) notes.push('Tenue équilibrée pour ta journée.');
  
  return notes[Math.floor(Math.random() * notes.length)];
}

// ── Main generation function ─────────────────────────────────────
export const stylistEngine = {
  generateDailyOutfit(items: ClothingItem[], context: OutfitContext = {}): ClothingItem[] {
    const temp = context.temperature ?? 18;
    const available = items.filter(i => (i.status || 'propre') !== 'lavage' && (i.status || 'propre') !== 'archivé');

    const tops = available.filter(i => TOP_CATS.includes(i.category));
    const bottoms = available.filter(i => BOTTOM_CATS.includes(i.category));
    const dresses = available.filter(i => DRESS_CATS.includes(i.category));
    const outers = available.filter(i => OUTER_CATS.includes(i.category));
    const shoes = available.filter(i => SHOE_CATS.includes(i.category));

    const outfit: ClothingItem[] = [];

    // Option A: Dress
    if (dresses.length > 0 && Math.random() > 0.6) {
      outfit.push(...pickRandom(dresses, 1));
    } else if (tops.length > 0 && bottoms.length > 0) {
      // Option B: Top + Bottom
      outfit.push(...pickRandom(tops, 1), ...pickRandom(bottoms, 1));
    } else if (tops.length > 0) {
      outfit.push(...pickRandom(tops, Math.min(2, tops.length)));
    }

    // Add outer if cold
    if (temp < 18 && outers.length > 0) {
      outfit.push(...pickRandom(outers, 1));
    }

    // Add shoes
    if (shoes.length > 0) {
      outfit.push(...pickRandom(shoes, 1));
    }

    return outfit;
  },

  generateMultipleOutfits(items: ClothingItem[], context: OutfitContext = {}, count = 4): OutfitSuggestion[] {
    const results: OutfitSuggestion[] = [];
    const seenCombos = new Set<string>();

    let attempts = 0;
    while (results.length < count && attempts < 50) {
      attempts++;
      const outfit = this.generateDailyOutfit(items, context);
      if (outfit.length < 2) continue;
      
      const key = [...outfit.map(i => i.id)].sort().join(',');
      if (seenCombos.has(key)) continue;
      seenCombos.add(key);

      results.push({
        items: outfit,
        score: outfitScore(outfit, context),
        note: stylistNote(outfit, context),
      });
    }

    return results.sort((a, b) => b.score - a.score);
  },

  // ── Shopping Verdict ─────────────────────────────────────────
  checkBeforeYouBuy(
    wardrobe: ClothingItem[],
    newItem: { name: string; category: CategoryType; color?: string; price: number }
  ) {
    // Find items that pair well with this category
    let pairingCats: CategoryType[] = [];
    if (TOP_CATS.includes(newItem.category)) pairingCats = [...BOTTOM_CATS, ...SHOE_CATS, ...OUTER_CATS];
    if (BOTTOM_CATS.includes(newItem.category)) pairingCats = [...TOP_CATS, ...SHOE_CATS];
    if (OUTER_CATS.includes(newItem.category)) pairingCats = [...TOP_CATS, ...BOTTOM_CATS, ...SHOE_CATS];
    if (DRESS_CATS.includes(newItem.category)) pairingCats = [...SHOE_CATS, ...ACC_CATS, ...OUTER_CATS];
    if (SHOE_CATS.includes(newItem.category)) pairingCats = [...TOP_CATS, ...BOTTOM_CATS, ...DRESS_CATS];

    const compatible = wardrobe.filter(i => pairingCats.includes(i.category));
    
    // Color harmony check
    const colorMatches = compatible.filter(i => 
      !i.color || !newItem.color || isNeutral(i.color) || isNeutral(newItem.color) || i.color === newItem.color
    );

    // Duplicate check
    const duplicates = wardrobe.filter(i =>
      i.category === newItem.category &&
      i.color === newItem.color
    );

    const matchCount = colorMatches.length;
    const outfitCount = Math.min(Math.floor(matchCount / 2), 8);
    
    // CPW estimate (assume worn 30×/year)
    const estimatedCPW = Math.round(newItem.price / 30 * 10) / 10;
    
    let verdict: 'ACHETER' | 'RÉFLÉCHIR' | 'PASSER';
    let rationale: string;
    let confidenceScore: number;

    if (matchCount >= 4 && duplicates.length === 0) {
      verdict = 'ACHETER';
      rationale = `Cette pièce s'associera avec ${matchCount} vêtements existants et créera ${outfitCount} nouvelles tenues. Excellent investissement.`;
      confidenceScore = Math.min(95, 60 + matchCount * 3);
    } else if (matchCount >= 2 || duplicates.length > 0) {
      verdict = 'RÉFLÉCHIR';
      rationale = duplicates.length > 0
        ? `Tu as déjà ${duplicates.length} pièce(s) similaire(s). Réfléchis si tu en as vraiment besoin.`
        : `Cette pièce ne s'associe qu'avec ${matchCount} vêtements. Potentiel limité pour l'instant.`;
      confidenceScore = 55;
    } else {
      verdict = 'PASSER';
      rationale = `Seulement ${matchCount} vêtements compatibles dans ton dressing. Cet achat risque de rester peu porté.`;
      confidenceScore = 30;
    }

    return {
      verdict,
      matchCount,
      outfitCount,
      estimatedCPW,
      confidenceScore,
      rationale,
      duplicateWarning: duplicates.length > 0 ? `Tu as déjà ${duplicates.length} pièce(s) similaire(s).` : undefined,
      versatilityScore: Math.min(10, Math.round(matchCount / wardrobe.length * 10)),
    };
  },

  // ── Gap Analysis ──────────────────────────────────────────────
  analyzeGaps(wardrobe: ClothingItem[]) {
    const cats = wardrobe.map(i => i.category);
    const gaps = [];

    if (!cats.includes('chaussures')) {
      gaps.push({ name: 'Sneakers blanches', category: 'chaussures' as CategoryType, reason: 'La pièce la plus polyvalente du dressing — s\'associe avec tout.', impactScore: 10 });
    }
    if (!cats.includes('hauts') || wardrobe.filter(i => i.category === 'hauts').length < 3) {
      gaps.push({ name: 'T-shirt blanc basique', category: 'hauts' as CategoryType, reason: 'Base de tout dressing capsule. Manque de pièces hauts.', impactScore: 9 });
    }
    if (!cats.includes('vestes')) {
      gaps.push({ name: 'Blazer crème/beige', category: 'vestes' as CategoryType, reason: 'Un blazer structure n\'importe quelle tenue instantanément.', impactScore: 8 });
    }
    if (!cats.includes('robes') && wardrobe.filter(i => i.category === 'bas').length < 2) {
      gaps.push({ name: 'Jupe midi neutre', category: 'bas' as CategoryType, reason: 'Pièce féminine polyvalente pour toutes les occasions.', impactScore: 7 });
    }
    if (wardrobe.filter(i => i.category === 'accessoires').length < 2) {
      gaps.push({ name: 'Sac structuré', category: 'accessoires' as CategoryType, reason: 'Un bon sac élève immédiatement le niveau de toute tenue.', impactScore: 7 });
    }

    return gaps.sort((a, b) => b.impactScore - a.impactScore);
  },

  // ── Vinted Listing Generator ──────────────────────────────────
  generateVintedListing(item: ClothingItem): { title: string; description: string; suggestedPrice: number; tags: string[] } {
    const condition = item.condition || 'bon';
    const conditionEn: Record<string, string> = {
      'neuf': 'Jamais porté, étiquettes d\'origine',
      'très bon': 'Excellent état, porté quelques fois',
      'bon': 'Bon état général, légères traces d\'usure',
      'usé': 'État visible, prix ajusté en conséquence',
    };

    const priceRatio: Record<string, number> = { 'neuf': 0.7, 'très bon': 0.5, 'bon': 0.35, 'usé': 0.2 };
    const suggestedPrice = item.price
      ? Math.round(item.price * (priceRatio[condition] ?? 0.35))
      : 15;

    const tags = [
      item.brand,
      item.category,
      item.color,
      condition === 'neuf' ? 'neuf' : undefined,
      'vinted',
    ].filter(Boolean) as string[];

    const title = `${item.brand ? item.brand + ' · ' : ''}${item.name} — ${condition}`;
    const desc = `${conditionEn[condition] ?? 'Bon état'}.
    
${item.brand ? `Marque : ${item.brand}` : ''}
${item.color ? `Couleur : ${item.color}` : ''}
${item.wearCount ? `Porté ${item.wearCount} fois` : 'Jamais porté'}
${item.price ? `Prix neuf : ${item.price}€` : ''}

Questions bienvenues ! Envoi rapide, emballage soigné 📦`;

    return { title, description: desc.trim(), suggestedPrice, tags };
  },
};
