import type { Db } from '~/server/kernel/database';

export type Env = Record<string, string | undefined>;

export interface AppDeps {
  db: Db;
  env?: Env;
  fetchImpl?: typeof fetch;
  offline?: boolean;
}

export interface AppContext {
  db: Db;
  env: Env;
  fetchImpl: typeof fetch;
  offline: boolean;
}

/** Normalize injectable app dependencies once at the composition root. */
export function resolveAppContext(deps: AppDeps): AppContext {
  const env = deps.env ?? process.env;
  return {
    db: deps.db,
    env,
    fetchImpl: deps.fetchImpl ?? fetch,
    offline: deps.offline ?? env.MARKETPILOT_OFFLINE === '1',
  };
}
