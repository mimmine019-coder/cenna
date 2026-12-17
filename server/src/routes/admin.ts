import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../auth';
import { DEFAULT_CONTENT } from '../data/content';
import { many, one } from '../db';
import { asyncHandler, badRequest, notFound } from '../errors';
import { mergeAlgorithmSettings, mergePreset } from '../sensitivity/presets';
import { PRESET_KEYS, type PresetKey } from '../sensitivity/types';

const router = Router();

// Every route below is admin-only, enforced server-side.
router.use(requireAdmin);

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const totals = await one<{
      users: number;
      admins: number;
      generations: number;
      generations_today: number;
      saved_configs: number;
      devices: number;
      errors: number;
      errors_today: number;
    }>(
      `SELECT
         (SELECT count(*)::int FROM users) AS users,
         (SELECT count(*)::int FROM users WHERE role = 'admin') AS admins,
         (SELECT count(*)::int FROM generations) AS generations,
         (SELECT count(*)::int FROM generations WHERE created_at > now() - interval '24 hours') AS generations_today,
         (SELECT count(*)::int FROM configs) AS saved_configs,
         (SELECT count(*)::int FROM devices) AS devices,
         (SELECT count(*)::int FROM error_logs) AS errors,
         (SELECT count(*)::int FROM error_logs WHERE created_at > now() - interval '24 hours') AS errors_today`,
    );

    const daily = await many<{ day: string; count: number }>(
      `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS count
       FROM generations WHERE created_at > now() - interval '7 days'
       GROUP BY 1 ORDER BY 1 ASC`,
    );

    const topModels = await many<{ model_input: string; count: number }>(
      `SELECT model_input, count(*)::int AS count FROM generations
       GROUP BY 1 ORDER BY count DESC LIMIT 6`,
    );

    const recent = await many<{
      id: string;
      model_input: string;
      preset_key: string;
      resolved_source: string;
      created_at: string;
    }>(
      `SELECT id, model_input, preset_key, resolved_source, created_at
       FROM generations ORDER BY created_at DESC LIMIT 8`,
    );

    const presetUsage = await many<{ preset_key: string; count: number }>(
      `SELECT preset_key, count(*)::int AS count FROM generations GROUP BY 1`,
    );

    res.json({
      totals: totals ?? {
        users: 0,
        admins: 0,
        generations: 0,
        generations_today: 0,
        saved_configs: 0,
        devices: 0,
        errors: 0,
        errors_today: 0,
      },
      daily,
      topModels,
      presetUsage,
      recent,
    });
  }),
);

router.get(
  '/users',
  asyncHandler(async (_req, res) => {
    const rows = await many<{
      id: string;
      email: string;
      display_name: string;
      role: string;
      created_at: string;
      config_count: number;
    }>(
      `SELECT u.id, u.email, u.display_name, u.role, u.created_at,
              (SELECT count(*)::int FROM configs c WHERE c.user_id = u.id) AS config_count
       FROM users u ORDER BY u.created_at DESC LIMIT 200`,
    );

    res.json({
      users: rows.map((row) => ({
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        role: row.role,
        createdAt: row.created_at,
        configCount: row.config_count,
      })),
    });
  }),
);

router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const body = z.object({ role: z.enum(['user', 'admin']) }).parse(req.body);
    if (req.params.id === req.user?.id) throw badRequest('Bạn không thể tự đổi quyền của chính mình.');

    const row = await one<{ id: string; role: string }>(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, role',
      [body.role, req.params.id],
    );
    if (!row) throw notFound('Không tìm thấy người dùng.');
    res.json({ user: { id: row.id, role: row.role } });
  }),
);

router.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user?.id) throw badRequest('Bạn không thể tự xóa tài khoản của chính mình.');
    const row = await one<{ id: string }>('DELETE FROM users WHERE id = $1 RETURNING id', [req.params.id]);
    if (!row) throw notFound('Không tìm thấy người dùng.');
    res.json({ ok: true });
  }),
);

const deviceSchema = z.object({
  brand: z.string().trim().min(1).max(40),
  platform: z.enum(['ios', 'android']),
  category: z.enum(['phone', 'tablet']),
  model: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  screenInches: z.coerce.number().min(3).max(20),
  resolution: z.string().trim().min(1).max(40),
  refreshRate: z.coerce.number().int().min(30).max(240),
  chipTier: z.coerce.number().int().min(1).max(5).default(3),
  notes: z.string().trim().max(300).optional(),
});

router.get(
  '/devices',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const params: unknown[] = [];
    let where = '';
    if (search) {
      params.push(`%${search}%`);
      where = 'WHERE model ILIKE $1 OR brand ILIKE $1';
    }

    const rows = await many<{
      id: string;
      brand: string;
      platform: string;
      category: string;
      model: string;
      aliases: string[];
      screen_inches: string;
      resolution: string;
      refresh_rate: number;
      chip_tier: number;
      notes: string | null;
    }>(
      `SELECT id, brand, platform, category, model, aliases, screen_inches, resolution, refresh_rate, chip_tier, notes
       FROM devices ${where} ORDER BY brand ASC, model ASC LIMIT 300`,
      params,
    );

    res.json({
      devices: rows.map((row) => ({
        id: row.id,
        brand: row.brand,
        platform: row.platform,
        category: row.category,
        model: row.model,
        aliases: row.aliases ?? [],
        screenInches: Number(row.screen_inches),
        resolution: row.resolution,
        refreshRate: row.refresh_rate,
        chipTier: row.chip_tier,
        notes: row.notes,
      })),
    });
  }),
);

router.post(
  '/devices',
  asyncHandler(async (req, res) => {
    const body = deviceSchema.parse(req.body);
    const row = await one<{ id: string }>(
      `INSERT INTO devices (brand, platform, category, model, aliases, screen_inches, resolution, refresh_rate, chip_tier, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [
        body.brand,
        body.platform,
        body.category,
        body.model,
        body.aliases,
        body.screenInches,
        body.resolution,
        body.refreshRate,
        body.chipTier,
        body.notes ?? null,
      ],
    );
    res.status(201).json({ device: { id: row?.id } });
  }),
);

router.patch(
  '/devices/:id',
  asyncHandler(async (req, res) => {
    const body = deviceSchema.partial().parse(req.body);
    const row = await one<{ id: string }>(
      `UPDATE devices SET
         brand = COALESCE($1, brand),
         platform = COALESCE($2, platform),
         category = COALESCE($3, category),
         model = COALESCE($4, model),
         aliases = COALESCE($5, aliases),
         screen_inches = COALESCE($6, screen_inches),
         resolution = COALESCE($7, resolution),
         refresh_rate = COALESCE($8, refresh_rate),
         chip_tier = COALESCE($9, chip_tier),
         notes = COALESCE($10, notes),
         updated_at = now()
       WHERE id = $11 RETURNING id`,
      [
        body.brand ?? null,
        body.platform ?? null,
        body.category ?? null,
        body.model ?? null,
        body.aliases ?? null,
        body.screenInches ?? null,
        body.resolution ?? null,
        body.refreshRate ?? null,
        body.chipTier ?? null,
        body.notes ?? null,
        req.params.id,
      ],
    );
    if (!row) throw notFound('Không tìm thấy thiết bị.');
    res.json({ device: { id: row.id } });
  }),
);

router.delete(
  '/devices/:id',
  asyncHandler(async (req, res) => {
    const row = await one<{ id: string }>('DELETE FROM devices WHERE id = $1 RETURNING id', [req.params.id]);
    if (!row) throw notFound('Không tìm thấy thiết bị.');
    res.json({ ok: true });
  }),
);

router.get(
  '/presets',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ key: string; config: unknown }>('SELECT key, config FROM presets');
    res.json({
      presets: PRESET_KEYS.map((key) => {
        const stored = rows.find((row) => row.key === key);
        return mergePreset(stored?.config, key);
      }),
    });
  }),
);

const presetPatchSchema = z.object({
  label: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().min(1).max(300).optional(),
  base: z.record(z.coerce.number().min(0).max(200)).optional(),
  bands: z.record(z.tuple([z.coerce.number().min(0).max(200), z.coerce.number().min(0).max(200)])).optional(),
  fireButtonBase: z.coerce.number().min(20).max(100).optional(),
  hudFingers: z.coerce.number().int().min(2).max(5).optional(),
});

router.put(
  '/presets/:key',
  asyncHandler(async (req, res) => {
    const key = req.params.key as PresetKey;
    if (!PRESET_KEYS.includes(key)) throw badRequest('Preset không hợp lệ.');

    const patch = presetPatchSchema.parse(req.body);
    const stored = await one<{ config: unknown }>('SELECT config FROM presets WHERE key = $1', [key]);
    const current = mergePreset(stored?.config, key);

    const next = {
      ...current,
      ...patch,
      key,
      base: { ...current.base, ...(patch.base ?? {}) },
      bands: { ...current.bands, ...(patch.bands ?? {}) },
    };

    for (const [sliderKey, band] of Object.entries(next.bands)) {
      if (!Array.isArray(band) || band[0] >= band[1]) {
        throw badRequest(`Giới hạn của "${sliderKey}" không hợp lệ (min phải nhỏ hơn max).`);
      }
    }

    await many(
      `INSERT INTO presets (key, label, description, config) VALUES ($1, $2, $3, $4)
       ON CONFLICT (key) DO UPDATE SET label = $2, description = $3, config = $4, updated_at = now()`,
      [key, next.label, next.description, JSON.stringify(next)],
    );

    res.json({ preset: next });
  }),
);

router.get(
  '/algorithm',
  asyncHandler(async (_req, res) => {
    const row = await one<{ weights: unknown; updated_at: string }>(
      'SELECT weights, updated_at FROM algorithm_settings WHERE id = 1',
    );
    res.json({ settings: mergeAlgorithmSettings(row?.weights), updatedAt: row?.updated_at ?? null });
  }),
);

const algorithmSchema = z.object({
  categoryBase: z.object({ phone: z.coerce.number().min(0).max(1), tablet: z.coerce.number().min(0).max(1) }).partial().optional(),
  refresh: z
    .array(z.object({ hz: z.coerce.number().int().min(30).max(240), score: z.coerce.number().min(0).max(0.5) }))
    .min(1)
    .max(8)
    .optional(),
  screen: z
    .object({
      phone: z.tuple([z.coerce.number().min(3).max(9), z.coerce.number().min(3).max(9), z.coerce.number().min(0).max(0.5)]),
      tablet: z.tuple([z.coerce.number().min(5).max(18), z.coerce.number().min(5).max(18), z.coerce.number().min(0).max(0.5)]),
    })
    .partial()
    .optional(),
  chipScale: z.coerce.number().min(0).max(0.5).optional(),
  iosNudge: z.coerce.number().min(-0.2).max(0.2).optional(),
  signatureAmplitude: z.coerce.number().min(0).max(10).optional(),
  sliderWeights: z.record(z.coerce.number().min(0).max(120)).optional(),
  confidenceFloor: z.coerce.number().min(0).max(1).optional(),
  fireButton: z
    .object({
      screenGain: z.coerce.number().min(0).max(10),
      refreshGain: z.coerce.number().min(0).max(10),
      tabletPenalty: z.coerce.number().min(0).max(30),
      min: z.coerce.number().min(10).max(60),
      max: z.coerce.number().min(40).max(120),
    })
    .partial()
    .optional(),
});

router.put(
  '/algorithm',
  asyncHandler(async (req, res) => {
    const patch = algorithmSchema.parse(req.body);
    const stored = await one<{ weights: unknown }>('SELECT weights FROM algorithm_settings WHERE id = 1');
    const current = mergeAlgorithmSettings(stored?.weights);

    const next = {
      ...current,
      ...patch,
      categoryBase: { ...current.categoryBase, ...(patch.categoryBase ?? {}) },
      screen: { ...current.screen, ...(patch.screen ?? {}) },
      sliderWeights: { ...current.sliderWeights, ...(patch.sliderWeights ?? {}) },
      fireButton: { ...current.fireButton, ...(patch.fireButton ?? {}) },
    };

    await many(
      `INSERT INTO algorithm_settings (id, weights) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET weights = $1, updated_at = now()`,
      [JSON.stringify(next)],
    );

    res.json({ settings: next });
  }),
);

router.get(
  '/content',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ key: string; value: unknown; updated_at: string }>(
      'SELECT key, value, updated_at FROM site_content',
    );
    const content: Record<string, unknown> = { ...DEFAULT_CONTENT };
    const updatedAt: Record<string, string> = {};
    for (const row of rows) {
      content[row.key] = row.value;
      updatedAt[row.key] = row.updated_at;
    }
    res.json({ content, updatedAt, editableKeys: Object.keys(DEFAULT_CONTENT) });
  }),
);

router.put(
  '/content/:key',
  asyncHandler(async (req, res) => {
    const key = req.params.key;
    if (!(key in DEFAULT_CONTENT)) throw badRequest('Nội dung không hợp lệ.');
    const body = z.object({ value: z.unknown() }).parse(req.body);

    const serialized = JSON.stringify(body.value ?? null);
    if (serialized.length > 20_000) throw badRequest('Nội dung quá dài (tối đa 20.000 ký tự).');

    await many(
      `INSERT INTO site_content (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
      [key, serialized],
    );

    res.json({ ok: true });
  }),
);

router.get(
  '/errors',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ id: string; level: string; message: string; detail: string | null; path: string | null; created_at: string }>(
      'SELECT id, level, message, detail, path, created_at FROM error_logs ORDER BY created_at DESC LIMIT 50',
    );
    res.json({
      errors: rows.map((row) => ({
        id: row.id,
        level: row.level,
        message: row.message,
        detail: row.detail,
        path: row.path,
        createdAt: row.created_at,
      })),
    });
  }),
);

router.delete(
  '/errors',
  asyncHandler(async (_req, res) => {
    await many('DELETE FROM error_logs');
    res.json({ ok: true });
  }),
);

export default router;
