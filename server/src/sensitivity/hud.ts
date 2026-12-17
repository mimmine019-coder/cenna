import type { HudControl, HudLayout } from './types';

/** HUD layouts are expressed in screen percentages so they scale on any device. */
const LAYOUTS: Record<number, HudControl[]> = {
  2: [
    { id: 'move', label: 'Cần di chuyển', x: 20, y: 72, size: 34 },
    { id: 'fire', label: 'Nút bắn', x: 76, y: 64, size: 28 },
  ],
  3: [
    { id: 'move', label: 'Cần di chuyển', x: 20, y: 72, size: 34 },
    { id: 'fire', label: 'Nút bắn', x: 76, y: 64, size: 27 },
    { id: 'crouch', label: 'Nút ngồi', x: 56, y: 84, size: 17 },
  ],
  4: [
    { id: 'move', label: 'Cần di chuyển', x: 20, y: 72, size: 33 },
    { id: 'fire', label: 'Nút bắn', x: 76, y: 64, size: 26 },
    { id: 'crouch', label: 'Nút ngồi', x: 56, y: 84, size: 16 },
    { id: 'jump', label: 'Nút nhảy', x: 88, y: 44, size: 16 },
  ],
  5: [
    { id: 'move', label: 'Cần di chuyển', x: 20, y: 72, size: 32 },
    { id: 'fire', label: 'Nút bắn', x: 76, y: 64, size: 25 },
    { id: 'crouch', label: 'Nút ngồi', x: 56, y: 84, size: 15 },
    { id: 'jump', label: 'Nút nhảy', x: 88, y: 44, size: 15 },
    { id: 'scope', label: 'Nút ngắm', x: 62, y: 38, size: 14 },
  ],
};

const NOTES: Record<number, string> = {
  2: 'Hai ngón là mức dễ nhất: một ngón di chuyển, một ngón bắn. Phù hợp khi tay chưa quen claw.',
  3: 'Ba ngón: thêm một ngón cho nút ngồi, giữ tâm ổn định khi bắn liên tục.',
  4: 'Bốn ngón: tách ngón ngắm và ngón nhảy để vừa di chuyển vừa xử lý tình huống.',
  5: 'Năm ngón (claw đầy đủ): kiểm soát tốt nhất nhưng cần thời gian làm quen.',
};

export function buildHudLayouts(_recommended: number): HudLayout[] {
  return [2, 3, 4, 5].map((fingerCount) => ({
    fingerCount,
    label: `${fingerCount} ngón`,
    note: NOTES[fingerCount],
    controls: LAYOUTS[fingerCount],
  }));
}
