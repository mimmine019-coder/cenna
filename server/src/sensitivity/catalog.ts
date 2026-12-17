import type { Category, Platform } from './types';

/** Normalises a user-typed model name for matching. */
export function normalizeModel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const BRAND_KEYWORDS: { pattern: RegExp; brand: string; platform: Platform }[] = [
  { pattern: /\biphone\b/, brand: 'Apple iPhone', platform: 'ios' },
  { pattern: /\bipad\b/, brand: 'Apple iPad', platform: 'ios' },
  { pattern: /\bredmi\b/, brand: 'Redmi', platform: 'android' },
  { pattern: /\bpoco\b/, brand: 'POCO', platform: 'android' },
  { pattern: /\bxiaomi\b|\bmi \d|\bmi\d/, brand: 'Xiaomi', platform: 'android' },
  { pattern: /\bgalaxy\b|\bsamsung\b|\bsm [ags]\d/, brand: 'Samsung', platform: 'android' },
  { pattern: /\boppo\b/, brand: 'OPPO', platform: 'android' },
  { pattern: /\bvivo\b|\biqoo\b/, brand: 'vivo', platform: 'android' },
  { pattern: /\brealme\b/, brand: 'realme', platform: 'android' },
  { pattern: /\bpixel\b/, brand: 'Google Pixel', platform: 'android' },
  { pattern: /\boneplus\b/, brand: 'OnePlus', platform: 'android' },
  { pattern: /\bhuawei\b|\bhonor\b/, brand: 'Huawei', platform: 'android' },
  { pattern: /\brog\b|\basus\b/, brand: 'Asus', platform: 'android' },
  { pattern: /\bnubia\b|\bredmagic\b/, brand: 'nubia', platform: 'android' },
  { pattern: /\bmotorola\b|\bmoto\b/, brand: 'Motorola', platform: 'android' },
  { pattern: /\binfinix\b/, brand: 'Infinix', platform: 'android' },
  { pattern: /\btecno\b/, brand: 'Tecno', platform: 'android' },
  { pattern: /\blenovo\b|\blegion\b/, brand: 'Lenovo', platform: 'android' },
  { pattern: /\bnothing\b/, brand: 'Nothing', platform: 'android' },
  { pattern: /\bxperia\b|\bsony\b/, brand: 'Sony', platform: 'android' },
];

const TABLET_HINTS = /\bipad\b|\btab\b|\bpad\b|\btablet\b|\bmatepad\b|\blegion tab\b/;

export function detectBrand(model: string, platform: Platform): { brand: string; platformMatch: boolean } {
  const normalized = normalizeModel(model);
  for (const entry of BRAND_KEYWORDS) {
    if (entry.pattern.test(normalized)) {
      return { brand: entry.brand, platformMatch: entry.platform === platform };
    }
  }
  // iOS only ships on Apple hardware, so an unrecognised iOS name is still Apple.
  if (platform === 'ios') return { brand: 'Apple', platformMatch: true };
  return { brand: 'Hãng khác', platformMatch: true };
}

export function detectCategory(model: string, chosen: Category): { category: Category; mismatch: boolean } {
  const normalized = normalizeModel(model);
  const looksTablet = TABLET_HINTS.test(normalized);
  if (looksTablet && chosen === 'phone') return { category: 'phone', mismatch: true };
  if (!looksTablet && chosen === 'tablet') return { category: 'tablet', mismatch: false };
  return { category: chosen, mismatch: false };
}

/** Screen size guessed from the model name, used only when no catalog row exists. */
export function inferScreenInches(model: string, category: Category): number {
  const normalized = normalizeModel(model);
  if (category === 'tablet') {
    if (/\bmini\b/.test(normalized)) return 8.3;
    if (/\bultra\b/.test(normalized)) return 14.6;
    if (/\bpro\b/.test(normalized)) return 12.9;
    if (/\bair\b/.test(normalized)) return 10.9;
    return 10.6;
  }
  let size = 6.4;
  if (/\bpro max\b|\bultra\b/.test(normalized)) size += 0.4;
  else if (/\bmax\b|\bplus\b/.test(normalized)) size += 0.3;
  else if (/\bpro\b/.test(normalized)) size += 0.1;
  if (/\bmini\b/.test(normalized)) size -= 0.7;
  if (/\bse\b/.test(normalized)) size -= 0.9;
  if (/\blite\b/.test(normalized)) size -= 0.3;
  return Math.round(size * 10) / 10;
}

export function inferRefreshRate(model: string, platform: Platform, category: Category): number {
  const normalized = normalizeModel(model);
  const flagship = /\bpro\b|\bultra\b|\bmax\b|\bgt\b|\brog\b|\bredmagic\b|\boneplus\b|\bpixel\b/.test(normalized);
  const budget = /\ba0\d\b|\ba1\d\b|\blite\b|\bc\d\d\b|\bnote 5\d\b|\be\b/.test(normalized);

  if (platform === 'ios') {
    if (category === 'tablet') return /pro/.test(normalized) ? 120 : 60;
    return /pro/.test(normalized) ? 120 : 60;
  }
  if (budget) return 60;
  if (flagship) return 120;
  return category === 'tablet' ? 90 : 90;
}

export function inferChipTier(model: string): number {
  const normalized = normalizeModel(model);
  if (/\brog\b|\bredmagic\b|\bultra\b|\bpro max\b|\boneplus\b/.test(normalized)) return 5;
  if (/\bpro\b|\bgt\b|\bpixel\b|\bplus\b/.test(normalized)) return 4;
  if (/\ba0\d\b|\ba1\d\b|\blite\b|\bnote 50\b|\bnote 40\b|\bc\d\d\b/.test(normalized)) return 2;
  return 3;
}

export function defaultResolution(category: Category): string {
  return category === 'tablet' ? '2K (ước tính)' : 'FHD+ (ước tính)';
}
