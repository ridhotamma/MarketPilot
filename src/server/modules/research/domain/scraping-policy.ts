export class ScrapeError extends Error {
  readonly code: 'invalid_url' | 'robots' | 'fetch' | 'parse';
  constructor(code: ScrapeError['code'], message: string) {
    super(message);
    this.name = 'ScrapeError';
    this.code = code;
  }
}

export function assertSafeUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ScrapeError('invalid_url', 'Invalid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ScrapeError('invalid_url', 'Only http/https URLs are supported.');
  }
  if (url.username || url.password) {
    throw new ScrapeError('invalid_url', 'URLs with embedded credentials are not allowed.');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const blocked =
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === 'metadata.google.internal' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  if (blocked) throw new ScrapeError('invalid_url', 'Local or private addresses cannot be scraped.');
  return url;
}

/* ----------------------------- robots.txt -------------------------------- */

interface RobotsRule {
  allow: boolean;
  path: string;
}

function parseRobotsGroups(txt: string, agent: string): RobotsRule[] {
  const lines = txt
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);
  const groups: { agents: string[]; rules: RobotsRule[] }[] = [];
  let current: { agents: string[]; rules: RobotsRule[] } | null = null;
  let lastWasAgent = false;

  for (const line of lines) {
    const index = line.indexOf(':');
    if (index === -1) continue;
    const key = line.slice(0, index).trim().toLowerCase();
    const value = line.slice(index + 1).trim();
    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === 'disallow' || key === 'allow') {
      if (!current) continue;
      lastWasAgent = false;
      if (value === '') continue;
      current.rules.push({ allow: key === 'allow', path: value });
    } else {
      lastWasAgent = false;
    }
  }

  const wanted = agent.toLowerCase();
  const specific = groups.filter((group) => group.agents.some((name) => name !== '*' && wanted.includes(name)));
  const wildcard = groups.filter((group) => group.agents.includes('*'));
  return (specific.length > 0 ? specific : wildcard).flatMap((group) => group.rules);
}

function ruleMatches(rulePath: string, path: string): boolean {
  const anchored = rulePath.endsWith('$');
  const raw = anchored ? rulePath.slice(0, -1) : rulePath;
  const regex = new RegExp(
    '^' +
      raw
        .split('*')
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*') +
      (anchored ? '$' : ''),
  );
  return regex.test(path);
}

/** Evaluate robots.txt for a path using the longest-match rule (RFC 9309 style). */
export function isAllowedByRobots(robotsTxt: string, pathWithQuery: string, agent = 'MarketPilot'): boolean {
  if (!robotsTxt || !robotsTxt.trim()) return true;
  const rules = parseRobotsGroups(robotsTxt, agent);
  let best: { allow: boolean; length: number } | null = null;
  for (const rule of rules) {
    if (!ruleMatches(rule.path, pathWithQuery)) continue;
    const length = rule.path.length;
    if (!best || length > best.length || (length === best.length && rule.allow)) best = { allow: rule.allow, length };
  }
  return best ? best.allow : true;
}
