import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import schemesRouter from './routes/schemes.js';
import statsRouter from './routes/stats.js';
import eligibilityRouter from './routes/eligibility.js';
import chatRouter from './routes/chat.js';
import authRouter from './routes/auth.js';
import accountRouter from './routes/account.js';

export function createApp() {
  const app = express();

  const allowedOrigins = new Set(
    (process.env.CLIENT_ORIGIN || 'http://localhost:3000,http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin && origin !== '*')
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'x-admin-key'],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;
    res.status(databaseConnected ? 200 : 503).json({
      status: databaseConnected ? 'ok' : 'degraded',
      service: 'janaseva-api',
      database: databaseConnected ? 'connected' : 'disconnected',
      chat: process.env.GEMINI_API_KEY ? 'gemini-or-database-fallback' : 'database-fallback',
      schemeManagement: (process.env.ADMIN_SCHEME_SECRET || '').length >= 32,
    });
  });

  app.use('/api/schemes', schemesRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/eligibility', eligibilityRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/account', accountRouter);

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
