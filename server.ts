import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { createApp } from './server/app.ts';
import { ensureInternshipVectors, ensureProductKbVectors } from './server/ragEngine.ts';

async function startServer(): Promise<void> {
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerLens server running on http://localhost:${PORT}`);
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      setTimeout(() => {
        ensureInternshipVectors().catch(() => {});
        ensureProductKbVectors().catch(() => {});
      }, 2000);
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
