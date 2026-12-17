import type { Category, GeneratedConfig, Platform, PresetKey } from '../types';

export const PLATFORM_LABEL: Record<Platform, string> = { ios: 'iOS', android: 'Android' };
export const CATEGORY_LABEL: Record<Category, string> = { phone: 'Điện thoại', tablet: 'Máy tính bảng' };
export const PRESET_LABEL: Record<PresetKey, string> = {
  low: 'Độ nhạy thấp',
  medium: 'Độ nhạy trung bình',
  high: 'Độ nhạy cao',
};
export const SOURCE_LABEL: Record<string, string> = {
  catalog: 'Database thiết bị',
  inferred: 'Thuật toán dự phòng',
  user: 'Bạn bổ sung thông số',
};

/**
 * Builds a display label without repeating the brand when the model name
 * already starts with it (e.g. "Redmi" + "Redmi Note 14").
 */
export function deviceLabel(brand: string, model: string): string {
  const trimmedBrand = brand.trim();
  const trimmedModel = model.trim();
  if (!trimmedBrand || trimmedBrand.toLowerCase() === 'hãng khác') return trimmedModel;

  const lastWord = trimmedBrand.split(/\s+/).pop()?.toLowerCase() ?? '';
  if (lastWord && trimmedModel.toLowerCase().startsWith(lastWord)) return trimmedModel;

  return `${trimmedBrand} ${trimmedModel}`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Plain-text block used by "SAO CHÉP TẤT CẢ". */
export function configToText(config: GeneratedConfig): string {
  const lines: string[] = [
    'ĐỎ NHẠY FF — cấu hình độ nhạy Free Fire',
    `Thiết bị: ${config.device.brand} ${config.device.model}`,
    `Hệ điều hành: ${PLATFORM_LABEL[config.device.platform]} · ${CATEGORY_LABEL[config.device.category]}`,
    `Chế độ: ${config.preset.label}`,
    `Màn hình: ${config.device.screenInches}" · ${config.device.refreshRate}Hz · ${config.device.resolution}`,
    '',
    'Sáu thông số (thang 0–200):',
    ...config.params.map((param) => `- ${param.label} (${param.inGame}): ${param.value}`),
    '',
    `Kích thước nút bắn: ${config.fireButton.size}${config.fireButton.unit}`,
    `Vị trí nút bắn: ${config.fireButton.position.label}`,
    `HUD gợi ý: ${config.fireButton.fingerCount} ngón`,
    `Ngày tạo: ${formatDate(config.meta.generatedAt)}`,
    '',
    'Lưu ý: thông số do thuật toán tạo ra, chưa kiểm chứng trên thiết bị thực tế.',
    'Website không thể tự thay đổi cài đặt trong game.',
  ];
  return lines.join('\n');
}
