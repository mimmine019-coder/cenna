import type { Category, Platform, PresetKey, Role } from '../types';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  createdAt: string;
  configCount: number;
}

export interface AdminDeviceRow {
  id: string;
  brand: string;
  platform: Platform;
  category: Category;
  model: string;
  aliases: string[];
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
  notes: string | null;
}

export interface AdminPreset {
  key: PresetKey;
  label: string;
  description: string;
  base: Record<string, number>;
  bands: Record<string, [number, number]>;
  fireButtonBase: number;
  hudFingers: number;
}

export interface AdminAlgorithm {
  categoryBase: { phone: number; tablet: number };
  refresh: { hz: number; score: number }[];
  screen: Record<string, [number, number, number]>;
  chipScale: number;
  iosNudge: number;
  signatureAmplitude: number;
  sliderWeights: Record<string, number>;
  confidenceFloor: number;
  fireButton: { screenGain: number; refreshGain: number; tabletPenalty: number; min: number; max: number };
}

export interface AdminErrorRow {
  id: string;
  level: string;
  message: string;
  detail: string | null;
  path: string | null;
  createdAt: string;
}

export const SLIDER_KEYS: { key: string; label: string }[] = [
  { key: 'look', label: 'Nhìn xung quanh' },
  { key: 'redDot', label: 'Hồng tâm' },
  { key: 'scope2x', label: '2x' },
  { key: 'scope4x', label: '4x' },
  { key: 'sniper', label: 'Súng ngắm' },
  { key: 'freeLook', label: 'Camera tự do' },
];
