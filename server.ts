import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { connectDatabase, disconnectDatabase } from './server/config/db.ts';
import { errorMiddleware } from './server/middleware/errorMiddleware.ts';
import authRoutes from './server/routes/authRoutes.ts';
import noteRoutes from './server/routes/noteRoutes.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  await connectDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Safe baseline security headers compatible with iframe previews (no X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'MyNotes API' });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/notes', noteRoutes);

  // Explicit 404 for unknown API paths
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Frontend serving (Vite dev middleware in development, static dist in production)
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorMiddleware);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] MyNotes running at http://0.0.0.0:${PORT}`);
  });

  const gracefulShutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}

startServer().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
