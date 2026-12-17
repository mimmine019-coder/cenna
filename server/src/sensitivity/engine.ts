import {
  defaultResolution,
  detectBrand,
  detectCategory,
  inferChipTier,
  inferRefreshRate,
  inferScreenInches,
  normalizeModel,
} from './catalog';
import { buildHudLayouts } from './hud';
import {
  SLIDERS,
  SLIDER_MAX,
  SLIDER_MIN,
  type AlgorithmSettings,
  type CatalogDevice,
  type DeviceSpecInput,
  type FireButtonPlan,
  type GeneratedConfig,
  type GeneratedParam,
  type PresetDefinition,
  type ResolvedDevice,
} from './types';

export const GAME_VERSION = 'Free Fire / Free Fire MAX — thang độ nhạy 0–200, 6 mục';
export const ENGINE_VERSION = 'sensitivity-engine/1.0.0';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const round1 = (value: number): number => Math.round(value * 10) / 10;

/** FNV-1a — deterministic, so the same device always gets the same fine-tuning. */
function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function offsetFor(seed: string, key: string, amplitude: number): number {
  const amp = Math.max(0, Math.round(amplitude));
  if (amp === 0) return 0;
  const hash = hashString(`${seed}:${key}`);
  return (hash % (amp * 2 + 1)) - amp;
}

const QUALIFIERS = ['pro', 'max', 'ultra', 'mini', 'plus', 'air', 'fe', 'lite', 'se', 'gt'];

function tokenScore(left: string, right: string): number {
  const a = left.split(' ').filter(Boolean);
  const b = right.split(' ').filter(Boolean);
  if (!a.length || !b.length) return 0;
  const bSet = new Set(b);
  let shared = 0;
  for (const token of a) if (bSet.has(token)) shared += 1;
  return shared / Math.max(a.length, b.length);
}

function qualifierPenalty(input: string, candidate: string): number {
  const inputTokens = new Set(input.split(' '));
  const candidateTokens = new Set(candidate.split(' '));
  let penalty = 0;
  for (const qualifier of QUALIFIERS) {
    if (inputTokens.has(qualifier) && !candidateTokens.has(qualifier)) penalty += 0.12;
  }
  return penalty;
}

export interface CatalogMatch {
  device: CatalogDevice | null;
  score: number;
}

/** Finds the closest catalog row for a free-text model name. */
export function matchCatalog(
  modelInput: string,
  platform: ResolvedDevice['platform'],
  category: ResolvedDevice['category'],
  catalog: CatalogDevice[],
): CatalogMatch {
  const normalized = normalizeModel(modelInput);
  if (!normalized) return { device: null, score: 0 };

  let best: CatalogMatch = { device: null, score: 0 };

  for (const device of catalog) {
    if (device.platform !== platform || device.category !== category) continue;

    for (const name of [device.model, ...device.aliases]) {
      const candidate = normalizeModel(name);
      if (!candidate) continue;

      let score = tokenScore(normalized, candidate);
      if (candidate === normalized) {
        score = 1;
      } else if (normalized.includes(candidate) || candidate.includes(normalized)) {
        const ratio = Math.min(candidate.length, normalized.length) / Math.max(candidate.length, normalized.length);
        score = Math.max(score, 0.92 * ratio);
      }
      score -= qualifierPenalty(normalized, candidate);

      if (score > best.score) best = { device, score };
    }
  }

  return best.score >= 0.72 ? best : { device: null, score: Math.max(best.score, 0) };
}

export interface ResolveInput {
  platform: ResolvedDevice['platform'];
  category: ResolvedDevice['category'];
  model: string;
  specs?: DeviceSpecInput;
  catalog: CatalogDevice[];
}

/**
 * Turns a free-text model into device specs.
 * Order: database row → inference from the name → user-supplied values.
 * Hardware values are never invented silently: anything guessed is flagged in `notes`.
 */
export function resolveDevice(input: ResolveInput): ResolvedDevice {
  const model = input.model.trim();
  const notes: string[] = [];
  const userScreen = input.specs?.screenInches;
  const userRefresh = input.specs?.refreshRate;
  const match = matchCatalog(model, input.platform, input.category, input.catalog);

  if (match.device) {
    const device = match.device;
    notes.push(`Khớp database thiết bị: ${device.brand} ${device.model}.`);
    if (userScreen) notes.push(`Kích thước màn hình do bạn nhập: ${userScreen}".`);
    if (userRefresh) notes.push(`Tần số quét do bạn nhập: ${userRefresh}Hz.`);
    if (match.score < 0.99) notes.push('Tên model gần đúng với dữ liệu có sẵn — kiểm tra lại nếu cần.');
    return {
      brand: device.brand,
      platform: device.platform,
      category: device.category,
      model: device.model,
      screenInches: userScreen ?? device.screenInches,
      resolution: device.resolution,
      refreshRate: userRefresh ?? device.refreshRate,
      chipTier: device.chipTier,
      source: userScreen || userRefresh ? 'user' : 'catalog',
      confidence: match.score >= 0.99 ? 1 : 0.95,
      notes,
    };
  }

  const { brand, platformMatch } = detectBrand(model, input.platform);
  const { category, mismatch } = detectCategory(model, input.category);
  const inferredScreen = inferScreenInches(model, category);
  const inferredRefresh = inferRefreshRate(model, input.platform, category);
  const chipTier = inferChipTier(model);

  notes.push('Model chưa có trong database — dùng thuật toán dự phòng dựa trên tên thiết bị.');
  if (brand === 'Hãng khác') notes.push('Chưa nhận diện được hãng, dùng giá trị mặc định theo loại thiết bị.');
  if (!platformMatch) notes.push('Tên model không khớp hệ điều hành đã chọn — hãy kiểm tra lại lựa chọn.');
  if (mismatch) notes.push('Tên model giống máy tính bảng nhưng bạn đã chọn điện thoại.');

  let confidence = 0.35;
  if (brand !== 'Hãng khác') confidence += 0.2;
  if (userScreen) confidence += 0.15;
  if (userRefresh) confidence += 0.15;
  if (!platformMatch) confidence -= 0.1;

  if (userScreen) notes.push(`Kích thước màn hình do bạn nhập: ${userScreen}".`);
  else notes.push(`Kích thước màn hình ước tính theo loại thiết bị: ${inferredScreen}".`);
  if (userRefresh) notes.push(`Tần số quét do bạn nhập: ${userRefresh}Hz.`);
  else notes.push(`Tần số quét ước tính theo tên thiết bị: ${inferredRefresh}Hz.`);

  return {
    brand,
    platform: input.platform,
    category,
    model,
    screenInches: userScreen ?? inferredScreen,
    resolution: defaultResolution(category),
    refreshRate: userRefresh ?? inferredRefresh,
    chipTier,
    source: userScreen || userRefresh ? 'user' : 'inferred',
    confidence: clamp(confidence, 0.15, 0.85),
    notes,
  };
}

/** Device capability score, 0–1. Higher means the hardware carries more sensitivity headroom. */
export function deviceScore(device: ResolvedDevice, settings: AlgorithmSettings): number {
  const categoryBase = settings.categoryBase[device.category] ?? 0.5;

  const refreshSteps = [...settings.refresh].sort((a, b) => a.hz - b.hz);
  let refreshScore = 0;
  for (const step of refreshSteps) {
    if (device.refreshRate >= step.hz) refreshScore = step.score;
  }

  const [screenMin, screenMax, screenWeight] = settings.screen[device.category];
  const screenScore = clamp((device.screenInches - screenMin) / (screenMax - screenMin), 0, 1) * screenWeight;
  const chipScore = clamp((device.chipTier - 1) / 4, 0, 1) * settings.chipScale;
  const iosNudge = device.platform === 'ios' ? settings.iosNudge : 0;

  let score = categoryBase + refreshScore + screenScore + chipScore + iosNudge;

  // Low-confidence devices are pulled toward the neutral middle so the output
  // never pretends to be precise about hardware we could not identify.
  const floor = settings.confidenceFloor;
  if (device.confidence < floor) {
    const shrink = (floor - device.confidence) / floor;
    score = score * (1 - shrink) + 0.5 * shrink;
  }

  return clamp(score, 0.15, 0.95);
}

export function deviceSignature(device: ResolvedDevice, presetKey: string, variant = 0): string {
  return [
    normalizeModel(device.model) || 'unknown',
    device.platform,
    device.category,
    device.screenInches,
    device.refreshRate,
    presetKey,
    `v${variant}`,
  ].join('|');
}

function buildParams(
  device: ResolvedDevice,
  preset: PresetDefinition,
  settings: AlgorithmSettings,
  score: number,
  seed: string,
): GeneratedParam[] {
  const amplitude = settings.signatureAmplitude * (0.5 + device.confidence / 2);

  return SLIDERS.map((slider) => {
    const weight = settings.sliderWeights[slider.key] ?? 0;
    const base = preset.base[slider.key];
    const [bandMin, bandMax] = preset.bands[slider.key];
    const fineTune = offsetFor(seed, slider.key, amplitude);
    const raw = base + (score - 0.5) * weight + fineTune;
    const value = Math.round(clamp(raw, Math.max(SLIDER_MIN, bandMin), Math.min(SLIDER_MAX, bandMax)));

    return {
      key: slider.key,
      label: slider.label,
      inGame: slider.inGame,
      value,
      min: Math.max(SLIDER_MIN, bandMin),
      max: Math.min(SLIDER_MAX, bandMax),
    };
  });
}

function buildFireButton(
  device: ResolvedDevice,
  preset: PresetDefinition,
  settings: AlgorithmSettings,
  seed: string,
): FireButtonPlan {
  const config = settings.fireButton;
  const referenceScreen = device.category === 'tablet' ? 10.9 : 6.4;

  let size =
    preset.fireButtonBase +
    (device.screenInches - referenceScreen) * config.screenGain +
    ((device.refreshRate - 60) / 60) * config.refreshGain +
    (device.category === 'tablet' ? -config.tabletPenalty : 0) +
    offsetFor(seed, 'fireButton', 2);

  const notes: string[] = [];

  // The button size is calculated on its own — a higher sensitivity mode does
  // not automatically mean a bigger button.
  if (device.category === 'tablet' && preset.key === 'high') {
    size = Math.min(size, preset.fireButtonBase + 2);
    notes.push('Máy tính bảng đã có vùng chạm lớn nên nút bắn được giữ nhỏ hơn dù chọn độ nhạy cao.');
  }
  if (device.screenInches < 6.0 && preset.key === 'low') {
    size = Math.max(size, preset.fireButtonBase - 4);
    notes.push('Màn hình nhỏ: nút bắn không giảm quá sâu để vẫn bấm chính xác.');
  }
  if (device.refreshRate <= 60 && preset.key === 'high') {
    size -= 2;
    notes.push('Màn hình 60Hz: giảm nhẹ kích thước nút bắn để hạn chế bấm lỗi khi kéo tâm nhanh.');
  }

  const rounded = Math.round(clamp(size, config.min, config.max));

  if (!notes.length) {
    notes.push('Kích thước tính từ kích thước màn hình, tần số quét và chế độ độ nhạy đã chọn.');
  }

  const positions: Record<number, { x: number; y: number }> = {
    2: { x: 76, y: 64 },
    3: { x: 76, y: 62 },
    4: { x: 80, y: 58 },
    5: { x: 82, y: 56 },
  };

  const fingerCount = clamp(preset.hudFingers + (device.category === 'tablet' ? 1 : 0), 2, 5);
  const position = positions[fingerCount];

  return {
    size: rounded,
    unit: '% cạnh ngắn màn hình (gợi ý HUD)',
    position: { ...position, label: 'Góc phải dưới' },
    fingerCount,
    note: notes.join(' '),
  };
}

export interface GenerateInput {
  device: ResolvedDevice;
  preset: PresetDefinition;
  settings: AlgorithmSettings;
  /** Changes the deterministic fine-tuning seed so "generate again" yields a sibling variant. */
  variant?: number;
}

export interface GeneratedResult {
  params: GeneratedParam[];
  fireButton: FireButtonPlan;
  hud: GeneratedConfig['hud'];
  meta: GeneratedConfig['meta'];
}

/** Deterministic, device-aware generation. No randomness anywhere. */
export function generateConfig({ device, preset, settings, variant = 0 }: GenerateInput): GeneratedResult {
  const score = deviceScore(device, settings);
  const seed = deviceSignature(device, preset.key, variant);
  const params = buildParams(device, preset, settings, score, seed);
  const fireButton = buildFireButton(device, preset, settings, seed);
  const fingerCount = clamp(preset.hudFingers + (device.category === 'tablet' ? 1 : 0), 2, 5);

  return {
    params,
    fireButton,
    hud: { recommendedFingerCount: fingerCount, layouts: buildHudLayouts(fingerCount) },
    meta: {
      gameVersion: GAME_VERSION,
      engineVersion: ENGINE_VERSION,
      generatedAt: new Date().toISOString(),
      deviceSignature: seed,
      score: round1(score * 100) / 100,
      disclaimers: [
        'Thông số được tính bằng thuật toán nội bộ, chưa được kiểm chứng trên từng thiết bị thực tế.',
        'Website không thể tự thay đổi cài đặt bên trong game — bạn nhập tay trong phần Cài đặt > Độ nhạy.',
        'Hãy thử trong phòng luyện tập và điều chỉnh lại theo cảm giác tay của bạn.',
      ],
    },
  };
}
