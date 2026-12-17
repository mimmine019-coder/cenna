import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { attachUser } from './auth';
import { errorHandler } from './errors';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import configsRoutes from './routes/configs';
import contentRoutes from './routes/content';
import devicesRoutes from './routes/devices';
import sensitivityRoutes from './routes/sensitivity';

export function createApp(): express.Express {
  const app = express();

  // Behind the preview proxy the app is served over https on a public host.
  app.set('trust proxy', 1);

  // This service only returns JSON: the SPA sets its own headers through Vite.
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
  app.use(express.json({ limit: '96kb' }));
  app.use(cookieParser());
  app.use(attachUser);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'dodenhyff-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/devices', devicesRoutes);
  app.use('/api/sensitivity', sensitivityRoutes);
  app.use('/api/configs', configsRoutes);
  app.use('/api/content', contentRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API không tồn tại.' });
  });

  app.use(errorHandler);

  return app;
}
