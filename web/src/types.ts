export type Platform = 'ios' | 'android';
export type Category = 'phone' | 'tablet';
export type PresetKey = 'low' | 'medium' | 'high';
export type Role = 'user' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export interface PresetSummary {
  key: PresetKey;
  label: string;
  description: string;
}

export interface DeviceProfile {
  brand: string;
  platform: Platform;
  category: Category;
  model: string;
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
  source: 'catalog' | 'inferred' | 'user';
  confidence: number;
  notes: string[];
}

export interface GeneratedParam {
  key: string;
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
  device: DeviceProfile;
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

export interface SavedConfig {
  id: string;
  deviceLabel: string;
  platform: Platform;
  category: Category;
  modelInput: string;
  presetKey: PresetKey;
  params: GeneratedParam[];
  fireButton: FireButtonPlan;
  hud: GeneratedConfig['hud'];
  deviceProfile: DeviceProfile;
  isFavorite: boolean;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  platform: Platform;
  category: Category;
  modelInput: string;
  presetKey: PresetKey;
  resolvedSource: string;
  createdAt: string;
  config: GeneratedConfig;
}

export interface PublicDevice {
  id: string;
  brand: string;
  platform: Platform;
  category: Category;
  model: string;
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
}

export interface SiteContent {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  guide: { title: string; body: string }[];
  faq: { question: string; answer: string }[];
  disclaimers: string[];
  hudNote: string;
  footerNote: string;
}

export interface AdminStats {
  totals: {
    users: number;
    admins: number;
    generations: number;
    generations_today: number;
    saved_configs: number;
    devices: number;
    errors: number;
    errors_today: number;
  };
  daily: { day: string; count: number }[];
  topModels: { model_input: string; count: number }[];
  presetUsage: { preset_key: string; count: number }[];
  recent: { id: string; model_input: string; preset_key: string; resolved_source: string; created_at: string }[];
}

export interface AdminDevice extends PublicDevice {
  aliases: string[];
  notes: string | null;
}
