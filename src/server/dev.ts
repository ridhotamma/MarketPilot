/**
 * Development server: one Bun process serves both the Elysia API and the React
 * frontend via Bun's native HTML bundler (with hot reload through `bun --hot`).
 */
import index from '~/web/index.html';
import { createApp } from '~/server/app';
import { openDatabase } from '~/server/kernel/database';

const port = Number(process.env.PORT) || 8787;
const db = openDatabase();
const app = createApp({ db });

const server = Bun.serve({
  port,
  development: true,
  idleTimeout: 255,
  routes: {
    '/api/*': (request) => app.handle(request),
    '/*': index,
  },
  fetch(request) {
    return app.handle(request);
  },
});

console.log(`[MarketPilot] Dev server ready at http://localhost:${server.port}`);
