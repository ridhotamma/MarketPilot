import { existsSync } from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist', 'web');

/** Serve the production build in dist/web with SPA fallback. */
export async function serveStatic(pathname: string): Promise<Response | null> {
  if (!existsSync(DIST_DIR)) return null;
  let relative: string;
  try {
    relative = decodeURIComponent(pathname);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }
  if (relative === '/' || relative === '') relative = '/index.html';
  const filePath = path.normalize(path.join(DIST_DIR, relative));
  if (!filePath.startsWith(DIST_DIR + path.sep) && filePath !== path.join(DIST_DIR, 'index.html')) {
    return new Response('Forbidden', { status: 403 });
  }
  const file = Bun.file(filePath);
  if (await file.exists()) {
    const headers: Record<string, string> = {};
    if (relative.startsWith('/assets/')) headers['cache-control'] = 'public, max-age=31536000, immutable';
    else headers['cache-control'] = 'no-cache';
    return new Response(file, { headers });
  }
  if (!path.extname(relative)) {
    const index = Bun.file(path.join(DIST_DIR, 'index.html'));
    if (await index.exists()) {
      return new Response(index, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
  }
  return null;
}
