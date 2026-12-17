import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth';
import { many, one } from '../db';
import { asyncHandler, notFound } from '../errors';

const router = Router();

const paramSchema = z.object({
  key: z.string().min(1).max(30),
  label: z.string().min(1).max(60),
  inGame: z.string().max(60).optional(),
  value: z.coerce.number().min(0).max(200),
  min: z.coerce.number().min(0).max(200),
  max: z.coerce.number().min(0).max(200),
});

const saveSchema = z.object({
  deviceLabel: z.string().trim().min(1).max(120),
  platform: z.enum(['ios', 'android']),
  category: z.enum(['phone', 'tablet']),
  modelInput: z.string().trim().min(1).max(120),
  presetKey: z.enum(['low', 'medium', 'high']),
  params: z.array(paramSchema).length(6, 'Cấu hình phải có đủ 6 thông số.'),
  fireButton: z.record(z.unknown()),
  hud: z.record(z.unknown()),
  deviceProfile: z.record(z.unknown()),
  isFavorite: z.boolean().optional(),
});

interface ConfigRow {
  id: string;
  device_label: string;
  platform: string;
  category: string;
  model_input: string;
  preset_key: string;
  params: unknown;
  fire_button: unknown;
  hud: unknown;
  device_profile: unknown;
  is_favorite: boolean;
  created_at: string;
}

const mapRow = (row: ConfigRow) => ({
  id: row.id,
  deviceLabel: row.device_label,
  platform: row.platform,
  category: row.category,
  modelInput: row.model_input,
  presetKey: row.preset_key,
  params: row.params,
  fireButton: row.fire_button,
  hud: row.hud,
  deviceProfile: row.device_profile,
  isFavorite: row.is_favorite,
  createdAt: row.created_at,
});

const SELECT_CONFIG = `SELECT id, device_label, platform, category, model_input, preset_key, params, fire_button, hud, device_profile, is_favorite, created_at FROM configs`;

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await many<ConfigRow>(
      `${SELECT_CONFIG} WHERE user_id = $1 ORDER BY is_favorite DESC, created_at DESC LIMIT 60`,
      [req.user?.id],
    );
    res.json({ configs: rows.map(mapRow) });
  }),
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = saveSchema.parse(req.body);
    const row = await one<ConfigRow>(
      `INSERT INTO configs (user_id, device_label, platform, category, model_input, preset_key, params, fire_button, hud, device_profile, is_favorite)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, device_label, platform, category, model_input, preset_key, params, fire_button, hud, device_profile, is_favorite, created_at`,
      [
        req.user?.id,
        body.deviceLabel,
        body.platform,
        body.category,
        body.modelInput,
        body.presetKey,
        JSON.stringify(body.params),
        JSON.stringify(body.fireButton),
        JSON.stringify(body.hud),
        JSON.stringify(body.deviceProfile),
        body.isFavorite ?? false,
      ],
    );
    if (!row) throw notFound('Không lưu được cấu hình.');
    res.status(201).json({ config: mapRow(row) });
  }),
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = z.object({ isFavorite: z.boolean() }).parse(req.body);
    const row = await one<ConfigRow>(
      `UPDATE configs SET is_favorite = $1 WHERE id = $2 AND user_id = $3
       RETURNING id, device_label, platform, category, model_input, preset_key, params, fire_button, hud, device_profile, is_favorite, created_at`,
      [body.isFavorite, req.params.id, req.user?.id],
    );
    if (!row) throw notFound('Không tìm thấy cấu hình đã lưu.');
    res.json({ config: mapRow(row) });
  }),
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await one<{ id: string }>('DELETE FROM configs WHERE id = $1 AND user_id = $2 RETURNING id', [
      req.params.id,
      req.user?.id,
    ]);
    if (!row) throw notFound('Không tìm thấy cấu hình đã lưu.');
    res.json({ ok: true });
  }),
);

export default router;
