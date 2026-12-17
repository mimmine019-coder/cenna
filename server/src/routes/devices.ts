import { Router } from 'express';
import { many, one } from '../db';
import { asyncHandler } from '../errors';

const router = Router();

interface DeviceRow {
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
}

export interface PublicDevice {
  id: string;
  brand: string;
  platform: string;
  category: string;
  model: string;
  screenInches: number;
  resolution: string;
  refreshRate: number;
  chipTier: number;
}

export const toPublicDevice = (row: DeviceRow): PublicDevice => ({
  id: row.id,
  brand: row.brand,
  platform: row.platform,
  category: row.category,
  model: row.model,
  screenInches: Number(row.screen_inches),
  resolution: row.resolution,
  refreshRate: row.refresh_rate,
  chipTier: row.chip_tier,
});

const SELECT_DEVICE = `SELECT id, brand, platform, category, model, aliases, screen_inches, resolution, refresh_rate, chip_tier, notes FROM devices`;

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const brand = typeof req.query.brand === 'string' && req.query.brand !== 'all' ? req.query.brand : null;
    const platform = req.query.platform === 'ios' || req.query.platform === 'android' ? req.query.platform : null;
    const category = req.query.category === 'phone' || req.query.category === 'tablet' ? req.query.category : null;
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const limit = Math.min(Number(req.query.limit) || 48, 200);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (brand) {
      params.push(brand);
      conditions.push(`brand = $${params.length}`);
    }
    if (platform) {
      params.push(platform);
      conditions.push(`platform = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(model ILIKE $${params.length} OR brand ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);

    const rows = await many<DeviceRow>(
      `${SELECT_DEVICE} ${where} ORDER BY brand ASC, model ASC LIMIT $${params.length}`,
      params,
    );

    const totalRow = await one<{ count: string }>(
      `SELECT count(*)::text AS count FROM devices ${where}`,
      params.slice(0, params.length - 1),
    );

    res.json({ devices: rows.map(toPublicDevice), total: Number(totalRow?.count ?? 0) });
  }),
);

router.get(
  '/brands',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ brand: string; platform: string; count: string }>(
      `SELECT brand, min(platform) AS platform, count(*)::text AS count
       FROM devices GROUP BY brand ORDER BY count(*) DESC, brand ASC`,
    );
    res.json({ brands: rows.map((row) => ({ brand: row.brand, platform: row.platform, count: Number(row.count) })) });
  }),
);

/** Autocomplete for the model input. */
router.get(
  '/suggest',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const platform = req.query.platform === 'ios' || req.query.platform === 'android' ? req.query.platform : null;
    const category = req.query.category === 'phone' || req.query.category === 'tablet' ? req.query.category : null;

    if (search.length < 2) {
      res.json({ suggestions: [] });
      return;
    }

    const params: unknown[] = [`%${search}%`];
    const conditions = [`model ILIKE $1`];
    if (platform) {
      params.push(platform);
      conditions.push(`platform = $${params.length}`);
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    params.push(8);

    const rows = await many<DeviceRow>(
      `${SELECT_DEVICE} WHERE ${conditions.join(' AND ')} ORDER BY length(model) ASC LIMIT $${params.length}`,
      params,
    );

    res.json({
      suggestions: rows.map((row) => ({
        model: row.model,
        brand: row.brand,
        platform: row.platform,
        category: row.category,
        screenInches: Number(row.screen_inches),
        refreshRate: row.refresh_rate,
      })),
    });
  }),
);

export default router;
