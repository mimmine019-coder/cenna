import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, pool } from '../db';

const here = path.dirname(fileURLToPath(import.meta.url));

async function main(): Promise<void> {
  const sql = await readFile(path.join(here, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('[migrate] schema applied');
  await closePool();
}

main().catch(async (error) => {
  console.error('[migrate] failed', error);
  await closePool();
  process.exit(1);
});
