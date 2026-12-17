import { Router } from 'express';
import { many } from '../db';
import { DEFAULT_CONTENT } from '../data/content';
import { asyncHandler } from '../errors';

const router = Router();

/** Public site copy. Missing keys fall back to the shipped defaults. */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const rows = await many<{ key: string; value: unknown }>('SELECT key, value FROM site_content');
    const content: Record<string, unknown> = { ...DEFAULT_CONTENT };
    for (const row of rows) {
      if (row.value !== null && row.value !== undefined) content[row.key] = row.value;
    }
    res.json({ content });
  }),
);

export default router;
