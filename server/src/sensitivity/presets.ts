import type { AlgorithmSettings, PresetDefinition, PresetKey, SliderBands, SliderValues } from './types';

/**
 * Default presets and algorithm weights.
 * They are seeded into the database and can be tuned from the admin dashboard;
 * the values here are the fallback used if the database has no row yet.
 */

const bands = (values: SliderBands): SliderBands => values;

export const DEFAULT_PRESETS: Record<PresetKey, PresetDefinition> = {
  low: {
    key: 'low',
    label: 'Độ nhạy thấp',
    description: 'Ưu tiên kiểm soát ổn định, tâm ngắm ít trượt, phù hợp người mới hoặc máy yếu.',
    base: { look: 96, redDot: 88, scope2x: 78, scope4x: 68, sniper: 48, freeLook: 62 },
    bands: bands({
      look: [60, 130],
      redDot: [55, 125],
      scope2x: [45, 115],
      scope4x: [38, 105],
      sniper: [25, 85],
      freeLook: [35, 95],
    }),
    fireButtonBase: 46,
    hudFingers: 2,
  },
  medium: {
    key: 'medium',
    label: 'Độ nhạy trung bình',
    description: 'Cân bằng giữa kiểm soát và kéo tâm, phù hợp đa số người chơi.',
    base: { look: 150, redDot: 142, scope2x: 128, scope4x: 118, sniper: 78, freeLook: 104 },
    bands: bands({
      look: [110, 178],
      redDot: [104, 172],
      scope2x: [92, 160],
      scope4x: [84, 152],
      sniper: [50, 120],
      freeLook: [70, 140],
    }),
    fireButtonBase: 52,
    hudFingers: 3,
  },
  high: {
    key: 'high',
    label: 'Độ nhạy cao',
    description: 'Ưu tiên kéo tâm nhanh, flick và one-tap; đòi hỏi tay quen.',
    base: { look: 184, redDot: 176, scope2x: 158, scope4x: 148, sniper: 96, freeLook: 136 },
    bands: bands({
      look: [150, 200],
      redDot: [142, 200],
      scope2x: [126, 190],
      scope4x: [118, 182],
      sniper: [70, 145],
      freeLook: [100, 172],
    }),
    fireButtonBase: 58,
    hudFingers: 4,
  },
};

export const DEFAULT_ALGORITHM_SETTINGS: AlgorithmSettings = {
  categoryBase: { phone: 0.46, tablet: 0.56 },
  refresh: [
    { hz: 60, score: 0 },
    { hz: 90, score: 0.06 },
    { hz: 120, score: 0.12 },
    { hz: 144, score: 0.16 },
    { hz: 165, score: 0.18 },
  ],
  screen: { phone: [5.4, 7.1, 0.14], tablet: [8.2, 13.0, 0.14] },
  chipScale: 0.1,
  iosNudge: 0.03,
  signatureAmplitude: 3,
  sliderWeights: { look: 46, redDot: 44, scope2x: 40, scope4x: 38, sniper: 26, freeLook: 34 },
  confidenceFloor: 0.6,
  fireButton: { screenGain: 2.2, refreshGain: 3, tabletPenalty: 8, min: 30, max: 80 },
};

/** Merges a stored (possibly partial or outdated) settings object with defaults. */
export function mergeAlgorithmSettings(stored: unknown): AlgorithmSettings {
  if (!stored || typeof stored !== 'object') return DEFAULT_ALGORITHM_SETTINGS;
  const raw = stored as Partial<AlgorithmSettings>;
  return {
    ...DEFAULT_ALGORITHM_SETTINGS,
    ...raw,
    categoryBase: { ...DEFAULT_ALGORITHM_SETTINGS.categoryBase, ...(raw.categoryBase ?? {}) },
    screen: { ...DEFAULT_ALGORITHM_SETTINGS.screen, ...(raw.screen ?? {}) },
    sliderWeights: { ...DEFAULT_ALGORITHM_SETTINGS.sliderWeights, ...(raw.sliderWeights ?? {}) },
    fireButton: { ...DEFAULT_ALGORITHM_SETTINGS.fireButton, ...(raw.fireButton ?? {}) },
    refresh: Array.isArray(raw.refresh) && raw.refresh.length ? raw.refresh : DEFAULT_ALGORITHM_SETTINGS.refresh,
  };
}

export function mergePreset(stored: unknown, key: PresetKey): PresetDefinition {
  const fallback = DEFAULT_PRESETS[key];
  if (!stored || typeof stored !== 'object') return fallback;
  const raw = stored as Partial<PresetDefinition>;
  return {
    ...fallback,
    ...raw,
    key,
    base: { ...fallback.base, ...(raw.base ?? {}) } as SliderValues,
    bands: { ...fallback.bands, ...(raw.bands ?? {}) } as SliderBands,
  };
}
