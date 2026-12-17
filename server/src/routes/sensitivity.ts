import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth';
import { many, one } from '../db';
import { asyncHandler, notFound } from '../errors';
import { generateConfig, resolveDevice } from '../sensitivity/engine';
import { buildHudLayouts } from '../sensitivity/hud';
import { mergeAlgorithmSettings, mergePreset } from '../sensitivity/presets';
import { PRESET_KEYS, type AlgorithmSettings, type CatalogDevice, type GeneratedConfig, type PresetKey } from '../sensitivity/types';

const router = Router();

async function loadCatalog(): Promise<CatalogDevice[]> {
  const rows = await many<{
    brand: string;
    platform: 'ios' | 'android';
    category: 'phone' | 'tablet';
    model: string;
    aliases: string[];
    screen_inches: string;
    resolution: string;
    refresh_rate: number;
    chip_tier: number;
  }>(
    `SELECT brand, platform, category, model, aliases, screen_inches, resolution, refresh_rate, chip_tier
     FROM devices ORDER BY brand ASC, model ASC`,
  );

  return rows.map((row) => ({
    brand: row.brand,
    platform: row.platform,
    category: row.category,
    model: row.model,
    aliases: row.aliases ?? [],
    screenInches: Number(row.screen_inches),
    resolution: row.resolution,
    refreshRate: row.refresh_rate,
    chipTier: row.chip_tier,
  }));
}

async function loadPreset(key: PresetKey) {
  const row = await one<{ config: unknown }>('SELECT config FROM presets WHERE key = $1', [key]);
  return mergePreset(row?.config, key);
}

async function loadSettings(): Promise<AlgorithmSettings> {
  const row = await one<{ weights: unknown }>('SELECT weights FROM algorithm_settings WHERE id = 1');
  return mergeAlgorithmSettings(row?.weights);
}

const specsSchema = z
  .object({
    screenInches: z.coerce.number().min(3).max(20).optional(),
    refreshRate: z.coerce.number().int().min(30).max(240).optional(),
    brand: z.string().trim().max(40).optional(),
  })
  .optional();

const generateSchema = z.object({
  platform: z.enum(['ios', 'android']),
  category: z.enum(['phone', 'tablet']),
  model: z.string().trim().min(2, 'Vui lòng nhập tên model thiết bị.').max(80, 'Tên model quá dài.'),
  preset: z.enum(['low', 'medium', 'high']),
  specs: specsSchema,
  variant: z.coerce.number().int().min(0).max(20).optional(),
});

router.get(
  '/presets',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ key: string; label: string; description: string; config: unknown }>(
      'SELECT key, label, description, config FROM presets',
    );

    const presets = PRESET_KEYS.map((key) => {
      const stored = rows.find((row) => row.key === key);
      const merged = mergePreset(stored?.config, key);
      return { key, label: merged.label, description: merged.description };
    });

    res.json({ presets });
  }),
);

/** Reference HUD layouts used by the marketing section. */
router.get(
  '/hud',
  asyncHandler(async (_req, res) => {
    res.json({ layouts: buildHudLayouts(4) });
  }),
);

router.post(
  '/generate',
  asyncHandler(async (req, res) => {
    const body = generateSchema.parse(req.body);
    const [catalog, preset, settings] = await Promise.all([
      loadCatalog(),
      loadPreset(body.preset),
      loadSettings(),
    ]);

    const device = resolveDevice({
      platform: body.platform,
      category: body.category,
      model: body.model,
      specs: body.specs,
      catalog,
    });

    const result = generateConfig({ device, preset, settings, variant: body.variant ?? 0 });

    const config: GeneratedConfig = {
      device,
      preset: { key: preset.key, label: preset.label, description: preset.description },
      params: result.params,
      fireButton: result.fireButton,
      hud: result.hud,
      meta: result.meta,
    };

    await many(
      `INSERT INTO generations (user_id, platform, category, model_input, preset_key, resolved_source, result)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        req.user?.id ?? null,
        body.platform,
        body.category,
        body.model,
        body.preset,
        device.source,
        JSON.stringify(config),
      ],
    );

    res.json({ config });
  }),
);

router.get(
  '/history',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await many<{
      id: string;
      platform: string;
      category: string;
      model_input: string;
      preset_key: string;
      resolved_source: string;
      result: GeneratedConfig;
      created_at: string;
    }>(
      `SELECT id, platform, category, model_input, preset_key, resolved_source, result, created_at
       FROM generations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 40`,
      [req.user?.id],
    );

    res.json({
      history: rows.map((row) => ({
        id: row.id,
        platform: row.platform,
        category: row.category,
        modelInput: row.model_input,
        presetKey: row.preset_key,
        resolvedSource: row.resolved_source,
        createdAt: row.created_at,
        config: row.result,
      })),
    });
  }),
);

router.delete(
  '/history/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const row = await one<{ id: string }>(
      'DELETE FROM generations WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user?.id],
    );
    if (!row) throw notFound('Không tìm thấy bản ghi trong lịch sử.');
    res.json({ ok: true });
  }),
);

export default router;
