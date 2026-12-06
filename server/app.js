import express from 'express';
import cors from 'cors';
import schemesRouter from './routes/schemes.js';
import statsRouter from './routes/stats.js';
import eligibilityRouter from './routes/eligibility.js';
import chatRouter from './routes/chat.js';

export function createApp() {
  const app = express();

  const allowedOrigin = process.env.CLIENT_ORIGIN || '*';
  app.use(
    cors({
      origin: allowedOrigin === '*' ? true : allowedOrigin.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-admin-key'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'janaseva-api' });
  });

  app.use('/api/schemes', schemesRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/eligibility', eligibilityRouter);
  app.use('/api/chat', chatRouter);

  // 404 handler for unknown routes
  app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  // Centralized error handling middleware
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    const status = err.statusCode || err.status || 500;
    const message =
      process.env.NODE_ENV === 'production' && status === 500
        ? 'Internal server error'
        : err.message || 'Internal server error';
    res.status(status).json({ error: message });
  });

  return app;
}
