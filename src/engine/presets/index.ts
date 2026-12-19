import type { EgakuPreset, PresetCategory } from '../types';
import { ANIME_PRESETS } from './anime';
import { BANNER_PRESETS } from './banner';
import { BRAND_PRESETS } from './brand';
import { CINEMA_PRESETS } from './cinema';
import { EDITORIAL_PRESETS } from './editorial';
import { GLASS_PRESETS } from './glass';
import { KINETIC_PRESETS } from './kinetic';
import { PRODUCT_PRESETS } from './product';
import { STREETWEAR_PRESETS } from './streetwear';
import { VINYL_PRESETS } from './vinyl';

export const PRESET_CATEGORY_LABELS: Record<PresetCategory, string> = {
  cinema: 'A24 & Cinema',
  anime: 'Anime & Manga',
  streetwear: 'Streetwear Drops',
  kinetic: 'Kinetic Type',
  editorial: 'JP / Swiss Editorial',
  vinyl: 'Vinyl & Music',
  glass: 'Glass & Aura',
  product: 'Product & Food',
  banner: 'YouTube & Banners',
  brand: 'Brand & Logos',
};

export const PRESET_CATEGORIES: PresetCategory[] = [
  'cinema',
  'anime',
  'streetwear',
  'kinetic',
  'editorial',
  'vinyl',
  'glass',
  'product',
  'banner',
  'brand',
];

/**
 * Preserves the original 12-preset order at the front while aggregating all
 * 10 modular category files for Sprint 2 expansion.
 */
const byId = new Map<string, EgakuPreset>(
  [
    ...EDITORIAL_PRESETS,
    ...CINEMA_PRESETS,
    ...PRODUCT_PRESETS,
    ...BANNER_PRESETS,
    ...BRAND_PRESETS,
    ...ANIME_PRESETS,
    ...KINETIC_PRESETS,
    ...STREETWEAR_PRESETS,
    ...VINYL_PRESETS,
    ...GLASS_PRESETS,
  ].map((p) => [p.id, p])
);

const INITIAL_ORDER = [
  'swiss-editorial',
  'manga-cinema',
  'text-behind-subject',
  'grid-car-editorial',
  'food-promo-poster',
  'hardware-mixed-media',
  'youtube-thumbnail',
  'minimalist-logo-sheet',
  'anime-neon-split',
  'anime-arch-cover',
  'anime-bento-zine',
  'manifesto-story-type',
];

export const EGAKU_PRESETS: EgakuPreset[] = [
  ...INITIAL_ORDER.map((id) => byId.get(id)).filter((p): p is EgakuPreset => Boolean(p)),
  ...Array.from(byId.values()).filter((p) => !INITIAL_ORDER.includes(p.id)),
];

export function getPresetsByCategory(category: PresetCategory): EgakuPreset[] {
  return EGAKU_PRESETS.filter((p) => p.category === category);
}
