import bcrypt from 'bcryptjs';
import { closePool, pool } from '../db';
import { DEFAULT_CONTENT } from '../data/content';
import { DEVICE_CATALOG } from '../data/deviceCatalog';
import { DEFAULT_ALGORITHM_SETTINGS, DEFAULT_PRESETS } from '../sensitivity/presets';
import { PRESET_KEYS } from '../sensitivity/types';

/**
 * Idempotent seed: inserts what is missing and never overwrites admin edits.
 * Safe to run on every deploy.
 */
async function main(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const device of DEVICE_CATALOG) {
      await client.query(
        `INSERT INTO devices (brand, platform, category, model, aliases, screen_inches, resolution, refresh_rate, chip_tier)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (model, platform) DO NOTHING`,
        [
          device.brand,
          device.platform,
          device.category,
          device.model,
          device.aliases,
          device.screenInches,
          device.resolution,
          device.refreshRate,
          device.chipTier,
        ],
      );
    }
    console.log(`[seed] devices ready (${DEVICE_CATALOG.length} in catalog)`);

    for (const key of PRESET_KEYS) {
      const preset = DEFAULT_PRESETS[key];
      await client.query(
        `INSERT INTO presets (key, label, description, config)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (key) DO NOTHING`,
        [preset.key, preset.label, preset.description, JSON.stringify(preset)],
      );
    }
    console.log('[seed] presets ready');

    await client.query(
      `INSERT INTO algorithm_settings (id, weights) VALUES (1, $1)
       ON CONFLICT (id) DO NOTHING`,
      [JSON.stringify(DEFAULT_ALGORITHM_SETTINGS)],
    );

    for (const [key, value] of Object.entries(DEFAULT_CONTENT)) {
      await client.query(
        `INSERT INTO site_content (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO NOTHING`,
        [key, JSON.stringify(value)],
      );
    }
    console.log('[seed] content ready');

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await client.query(
        `INSERT INTO users (email, password_hash, display_name, role)
         VALUES ($1, $2, $3, 'admin')
         ON CONFLICT (email) DO UPDATE SET role = 'admin'`,
        [adminEmail, passwordHash, 'Quản trị viên'],
      );
      console.log(`[seed] admin account ready: ${adminEmail}`);
    } else {
      console.warn('[seed] ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account created');
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await closePool();
  }
}

main().catch((error) => {
  console.error('[seed] failed', error);
  process.exit(1);
});
