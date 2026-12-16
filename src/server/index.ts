/**
 * Production server: Elysia API + static frontend from dist/web in one Bun process.
 * Build the frontend first with `bun run build`.
 */
import { createApp } from '~/server/app';
import { openDatabase } from '~/server/kernel/database';
import { serveStatic } from '~/server/static';

const port = Number(process.env.PORT) || 8787;
const db = openDatabase();
const app = createApp({ db });

const server = Bun.serve({
  port,
  idleTimeout: 255,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return app.handle(request);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    const staticResponse = await serveStatic(url.pathname);
    if (staticResponse) return staticResponse;
    if (url.pathname === '/') {
      return new Response('MarketPilot API is running. Build the frontend with `bun run build` and reload.', {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
    return new Response('Not Found', { status: 404 });
  },
});

console.log(`[MarketPilot] Production server ready at http://localhost:${server.port}`);
