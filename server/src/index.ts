import { createApp } from './app';
import { closePool, one } from './db';
import { env } from './env';
import { logError } from './errors';

const app = createApp();

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[api] listening on 0.0.0.0:${env.PORT}`);
});

/** Confirms the database is reachable, retrying while it finishes starting. */
async function waitForDatabase(attempt = 1): Promise<void> {
  try {
    await one('SELECT 1 AS ok');
    console.log('[api] database connection ready');
  } catch (error) {
    if (attempt < 15) {
      setTimeout(() => void waitForDatabase(attempt + 1), 2000);
      return;
    }
    console.error('[api] database unavailable', error);
    void logError('error', 'Database unavailable at boot', error);
  }
}

void waitForDatabase();

async function shutdown(signal: string): Promise<void> {
  console.log(`[api] received ${signal}, shutting down`);
  server.close(() => {
    void closePool().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
