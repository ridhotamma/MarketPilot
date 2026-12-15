import { Elysia } from 'elysia';
import { REPORT_VERSION } from '~/shared/analysis/brief';

export function createHealthRoutes() {
  return new Elysia({ name: 'health' }).get('/health', () => ({
    ok: true,
    name: 'PasarPilot',
    version: REPORT_VERSION,
    time: new Date().toISOString(),
  }));
}
