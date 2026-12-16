import { Elysia } from 'elysia';
import type { AppContext } from '~/server/context';
import { testConnection } from '../application/generate-completion';
import { sanitizeSettings } from '../application/sanitize-settings';
import { TestConnectionBodySchema } from './ai.schema';

/** AI provider HTTP boundary: connection testing only. */
export function createAiRoutes(context: Pick<AppContext, 'env' | 'fetchImpl'>) {
  return new Elysia({ name: 'ai' }).post(
    '/ai/test',
    ({ body }) => testConnection(sanitizeSettings(body.settings), { env: context.env, fetchImpl: context.fetchImpl }),
    { body: TestConnectionBodySchema },
  );
}
