/** Shared types for the sensitivity engine. */

export type Platform = 'ios' | 'android';
export type Category = 'phone' | 'tablet';
export type PresetKey = 'low' | 'medium' | 'high';

export const PLATFORM_LABELS: Record<Platform, string> = { ios: 'iOS', android: 'Android' };
export const CATEGORY_LABELS: Record<Category, string> = { phone: 'Điện thoại', tablet: 'Máy tính bảng' };
export const PRESET_KEYS: PresetKey[] = ['low', 'medium', 'high'];

/** The six in-game sliders. Free Fire / Free Fire MAX use a 0–200 scale. */
export const SLIDERS = [
  { key: 'look', label: 'Nhìn xung quanh', inGame: 'General' },
  { key: 'redDot', label: 'Ống ngắm hồng tâm', inGame: 'Red Dot' },
  { key: 'scope2x', label: 'Ống ngắm 2x', inGame: '2x Scope' },
  { key: 'scope4x', label: 'Ống ngắm 4x', inGame: '4x Scope' },
  { key: 'sniper', label: 'Ống ngắm súng ngắm', inGame: 'Sniper Scope' },
  { key: 'freeLook', label: 'Nút camera tự do', inGame: 'Free Look' },
] as const;

export type SliderKey = (typeof SLIDERS)[number]['key'];
export type SliderValues = Record<SliderKey, number>;
export type SliderBands = Record<SliderKey, [number, number]>;

export const SLIDER_MAX = 200;
export const SLIDER_MIN = 0;

export interface PresetDefinition {
  key: PresetKey;
  label: string;
  description: string;
  /** Base value per slider for an average device in this mode. */
  base: SliderValues;
  /** Hard bounds kept inside the supported 0–200 in-game range. */
  bands: SliderBands;
  /** Starting point for the fire-button size recommendation. */
  fireButtonBase: number;
  /** Suggested HUD finger count for this mode. */
  hudFingers: number;
}

export interface AlgorithmSettings {
  categoryBase: Record<Category, number>;
  refresh: { hz: number; score: number }[];
  screen: Record<Category, [number, number, number]>;
  chipScale: number;
  iosNudge: number;
  signatureAmplitude: number;
  sliderWeights: Record<SliderKey, number>;
  confidenceFloor: number;
  fireButton: {
    screenGain: number;
    refreshGain: number;
    tabletPenalty: number;
    min: number;
    max: number;
  };
}

export interface CatalogDevice {
  brand: string;
  platform: Platform;
  category: Category;
  model: string;
  aliases: string[];
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
}

export interface DeviceSpecInput {
  screenInches?: number;
  refreshRate?: number;
  brand?: string;
}

export interface ResolvedDevice {
  brand: string;
  platform: Platform;
  category: Category;
  model: string;
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
  /** Where the numbers came from: database row, inference, or the user. */
  source: 'catalog' | 'inferred' | 'user';
  confidence: number;
  notes: string[];
}

export interface GeneratedParam {
  key: SliderKey;
  label: string;
  inGame: string;
  value: number;
  min: number;
  max: number;
}

export interface HudControl {
  id: string;
  label: string;
  x: number;
  y: number;
  size: number;
}

export interface HudLayout {
  fingerCount: number;
  label: string;
  note: string;
  controls: HudControl[];
}

export interface FireButtonPlan {
  size: number;
  unit: string;
  position: { x: number; y: number; label: string };
  fingerCount: number;
  note: string;
}

export interface GeneratedConfig {
  device: ResolvedDevice;
  preset: { key: PresetKey; label: string; description: string };
  params: GeneratedParam[];
  fireButton: FireButtonPlan;
  hud: { recommendedFingerCount: number; layouts: HudLayout[] };
  meta: {
    gameVersion: string;
    engineVersion: string;
    generatedAt: string;
    deviceSignature: string;
    score: number;
    disclaimers: string[];
  };
}
