# Architecture — PasarPilot v0.2

PasarPilot is a single-process **Bun fullstack** application: one Bun runtime serves the **Elysia API** and the **React + Material UI** frontend, persists data in **SQLite** (`bun:sqlite`), validates requests with **Elysia TypeBox** schemas, and keeps client state in **Zustand** with URL state in **nuqs**. All imports use the **`~/`** alias mapped to `src/`.

## 1. System overview

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  Browser — React 19 + TypeScript + Material UI (v9) + Emotion               │
│                                                                              │
│  router.ts (History API)         nuqs (?tab=…)        Zustand stores         │
│  /  /reports/:id  /history  /sources                  app / analysis /       │
│                                                        reports / settings    │
│  AppShell · HomePage · ReportPage (7 tabs) · HistoryPage · SourcesPage       │
│  SettingsDrawer · NumberInput · ScoreRing · SignalList · primitives          │
│                         │                                                    │
│         fetch JSON / SSE (ReadableStream) + localStorage settings            │
└─────────────────────────┼────────────────────────────────────────────────────┘
                          │ same origin (one Bun process)
┌─────────────────────────▼────────────────────────────────────────────────────┐
│  Bun server                                                                  │
│                                                                              │
│  Development (src/server/dev.ts):  Bun.serve + native HTML import            │
│    routes: /api/* → Elysia app.handle   /* → src/web/index.html (bundled)    │
│    command: bun --hot src/server/dev.ts                                      │
│                                                                              │
│  Production (src/server/index.ts):                                           │
│    /api/* → Elysia app.handle    /* → dist/web static + SPA fallback         │
│    command: bun src/server/index.ts                                          │
│                                                                              │
│  Elysia app (src/server/app.ts, prefix /api)                                 │
│    onRequest: local-origin guard, CORS, nosniff, OPTIONS preflight           │
│    onError:  TypeBox validation → 422, InputError → 400, fallback → 500      │
│    routes: health, config, sources, ai/test, scrape, analyze,               │
│            analyze/stream (SSE), reports CRUD                                │
│         │                                                                    │
│         ├─► Analysis orchestrator (services/analysis.ts)                    │
│         │      ├─► Research service ──► SQLite http_cache + external free APIs│
│         │      ├─► Location scoring (shared/location.ts, pure)               │
│         │      ├─► Local narrative engine (shared/analysis/local.ts, pure)   │
│         │      ├─► LLM service ──► provider APIs (3 protocols)               │
│         │      └─► Report assembly (shared/analysis/assemble.ts, pure)       │
│         │                                                                    │
│         └─► SQLite (data/pasarpilot.sqlite)                                  │
│               tables: reports · http_cache · app_meta                        │
└──────────────────────────────────────────────────────────────────────────────┘
                          │ HTTPS (free public sources only)
        ┌─────────────────┼──────────────────────────────┐
        ▼                 ▼                              ▼
  RSS feeds & Google   Google Trends RSS           Overpass API mirrors
  News RSS queries                                  (OpenStreetMap ODbL)
```

## 2. Technology choices

| Concern | Choice | Why |
| --- | --- | --- |
| Runtime | **Bun** for server, frontend bundling, tests, and scripts | One toolchain and one process; native TypeScript, HTML imports, `bun:sqlite`, fast tests. |
| Frontend bundler | Bun's native HTML bundler (dev) and `Bun.build` (prod) | No Vite/Node layer; `bun --hot src/server/dev.ts` serves frontend and API together. Production `scripts/build.ts` outputs hashed assets to `dist/web`. |
| API framework | **Elysia** | Typed routing, lifecycle hooks, async SSE via native `Response`, low overhead on Bun. |
| Validation | **Elysia TypeBox schemas** (`src/server/schemas.ts`) | Runtime request validation with 422 details; unknown fields are stripped before handlers. Domain sanitization follows in `normalizeBrief` and `sanitizeSettings`. |
| Database | **SQLite via `bun:sqlite`** | Zero external services; synchronous prepared queries; WAL mode; in-memory databases for tests. |
| UI kit | **Material UI v9** + Emotion | Responsive, accessible components with a custom editorial theme (`src/web/theme.ts`). Tiny wrappers in `common/primitives.tsx` fold a few ergonomic props (`fontWeight`, `alignItems`, …) into `sx`. |
| Client state | **Zustand** | Small focused stores with selector subscriptions; no provider boilerplate. |
| URL state | **nuqs** (`useQueryState` + `parseAsStringLiteral`) | Report tab is deep-linkable (`?tab=pricing`). `enableHistorySync()` keeps nuqs in sync with the small History API router. |
| Shared pure code | `src/shared/**` | COGS, location scoring, category data, brief normalization, report assembly run in both server and browser. |
| Import alias | `~/*` → `./src/*` | Configured in `tsconfig.json` (TS 7 path mapping without `baseUrl`), resolved by Bun runtime, bundler and tests. |

## 3. Source map

| Path | Runs in | Responsibility |
| --- | --- | --- |
| `src/shared/types.ts` | both | Domain + API DTO types (English names). |
| `src/shared/format.ts` | both | IDR currency (`IDR 21,000`), number, percent, dates, slugs, ID generation, safe numeric coercion. |
| `src/shared/cogs.ts` | both | Unit conversion, ingredient cost, COGS, margins, fees, target-margin pricing, price ladder, break-even, scenarios, warnings. |
| `src/shared/location.ts` | both | Channel weights, budget rent modifier, 8 component scores, tier rules, OSM POI density blending, district matching helpers. |
| `src/shared/data/bandung.ts` | both | 30 districts: BPS 2024 population/growth, coordinates, hotspots, editorial indices, characters, notes. |
| `src/shared/data/categories.ts` | both | 11 category playbooks: price bands, COGS drafts, personas, menus, differentiators, validation hooks, audience weights. |
| `src/shared/llm/presets.ts` | both | 13 provider presets + URL builders + env-key helpers. |
| `src/shared/research/sources.ts` | both | 29-source registry, category labels, outlet-name → source-id mapping. |
| `src/shared/analysis/brief.ts` | both | `normalizeBrief`, `InputError`, `matchDistrictName`, `scoreLabel`, `REPORT_VERSION`. |
| `src/shared/analysis/local.ts` | both | Deterministic local narrative engine (trend, buyers, pricing rationale, positioning, financial notes, validation plan). |
| `src/shared/analysis/assemble.ts` | both | Merge AI output with local fallbacks, COGS re-computation, price guardrails, district-pick validation, source citations. |
| `src/server/db/*` | server | SQLite connection + schema (`index.ts`), reports repository (`reports.ts`), HTTP cache (`cache.ts`), metadata (`meta.ts`). |
| `src/server/services/research/http-client.ts` | server | `createTextFetcher(db)`: SQLite-cached fetch with TTL, stale fallback, `cacheIf`. |
| `src/server/services/research/rss.ts` | server | RSS/Atom parser, HTML stripping, Google News URL builder + fetchers. |
| `src/server/services/research/trends.ts` | server | Google Trends RSS parser + fetcher. |
| `src/server/services/research/overpass.ts` | server | Overpass query, multi-mirror race, POI parser, failure marker in `app_meta`. |
| `src/server/services/research/scrape.ts` | server | SSRF guard, robots.txt evaluation, article extraction, `scrapeArticle`. |
| `src/server/services/research/signals.ts` | server | Query profile, relevance/noise filtering, parallel research orchestration, dedupe, momentum, source stats. |
| `src/server/services/llm/client.ts` | server | Env/request resolution, request builders (OpenAI/Anthropic/Gemini), parameter-retry logic, response parsing, error mapping, `generateText`, `generateJson`, `testConnection`. |
| `src/server/services/llm/prompts.ts` | server | Grounded English analysis prompt + output schema outline. |
| `src/server/services/llm/parse.ts` | server | Robust JSON extraction + hand-written sanitizer (`parseAiAnalysis`). |
| `src/server/services/analysis.ts` | server | `analyzeIdea(runtime, input)`: orchestrates research → location → AI/local → COGS → report; emits progress events. |
| `src/server/schemas.ts` | server | TypeBox schemas for briefs, settings, analyze, AI test, scrape, report params. |
| `src/server/app.ts` | server | `createApp(deps)` Elysia factory (routes, validation, origin guard, SSE, report persistence). |
| `src/server/dev.ts` | server (dev) | Bun dev server with native HTML import for `src/web/index.html`. |
| `src/server/index.ts` | server (prod) | Bun production server: Elysia API + static `dist/web`. |
| `src/server/static.ts` | server | Safe static file serving with SPA fallback. |
| `src/web/main.tsx` | browser | Fonts, global CSS, `enableHistorySync()`, `NuqsAdapter`, React root. |
| `src/web/App.tsx` | browser | Config bootstrapping, route switch, progress view, toast, drawers. |
| `src/web/router.ts` | browser | History API router + Zustand pathname store (`parseRoute`, `navigate`). |
| `src/web/theme.ts` | browser | MUI theme (colors, typography, component defaults). |
| `src/web/api/client.ts` | browser | Typed API client: config, reports CRUD, AI test, SSE streaming parser. |
| `src/web/store/*` | browser | Zustand stores: `appStore` (config/toast), `settingsStore` (AI settings + drawer), `reportsStore` (history), `analysisStore` (report, progress, live COGS edits). |
| `src/web/lib/*` | browser | Settings persistence (localStorage/sessionStorage), AI mode pill computation. |
| `src/web/components/*` | browser | `layout/AppShell`, `home/*`, `report/ReportPage` + `report/tabs/*`, `history/HistoryPage`, `sources/SourcesPage`, `settings/SettingsDrawer`, `common/*`. |
| `tests/*.test.ts` | test | 80 tests across 7 files. |

## 4. Request lifecycle: one analysis

```text
POST /api/analyze/stream { brief, settings?, refresh? }
  │ Elysia validates body with AnalyzeBodySchema (TypeBox) → sanitized body
  │ handler returns SSE Response immediately:
  ├─ progress: signals active
  │    analyzeIdea → runResearch(brief, category, { db, fetcher }, { refresh, offline })
  │      1. manual signals (article scrape via robots-aware fetcher or pasted text)
  │      2. parallel network research:
  │         • direct RSS feeds (registry engine = direct-rss)
  │         • 4 Google News RSS queries
  │         • Google Trends RSS (geo=ID)
  │         • Overpass POIs (4 mirrors raced, SQLite-cached 24h)
  │         • Reddit JSON search (best effort)
  │      3. relevance + noise filter, dedupe, freshness filter, top 40 → s1..sN
  │      4. sourceStats (29 sources), momentum, trendKeywords, topKeywords
  ├─ progress: signals done
  ├─ progress: location active → calculateLocationScores(brief, { osmCounts }) → 30 rows
  ├─ progress: location done
  ├─ progress: ai active
  │    local = localHeuristicAnalysis(ctx)               (always computed as fallback)
  │    try resolveProvider(settings, env):
  │       null → aiMeta.status = 'local'
  │       else → buildAnalysisMessages → generateJson → parseAiAnalysis → 'ai'
  │    catch → aiMeta.status = 'local-fallback' with error message
  ├─ progress: ai done
  ├─ progress: calc active → assembleReport(...) (merge + deterministic COGS)
  ├─ progress: calc done
  ├─ progress: finalize active / done
  ├─ saveReport(db, report)                             (SQLite reports table)
  └─ event: { type: 'report', report }
```

- Heartbeat comments (`: ping`) are sent every 15 seconds; client cancellation aborts the fetch/SSE stream.
- `POST /api/analyze` performs the same analysis synchronously and saves the report.
- Input errors produce `{ type: 'error', code, message }` inside the stream, or HTTP 400/422 for the JSON endpoints.

## 5. Database

SQLite file at `DATABASE_PATH` (default `data/pasarpilot.sqlite`; `:memory:` supported in tests). `openDatabase` creates parent directories, enables foreign keys and a 5s busy timeout, sets WAL mode for file databases, and runs `CREATE TABLE IF NOT EXISTS` migrations.

```sql
CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  idea TEXT NOT NULL, category_id TEXT NOT NULL, category_label TEXT NOT NULL,
  city TEXT NOT NULL, budget INTEGER NOT NULL,
  engine TEXT NOT NULL, ai_status TEXT NOT NULL, provider_name TEXT, model TEXT,
  overall_score INTEGER NOT NULL, overall_label TEXT NOT NULL,
  recommended_price INTEGER NOT NULL, direct_cost_per_portion REAL NOT NULL,
  gross_margin_pct REAL NOT NULL, base_monthly_profit REAL NOT NULL,
  top_district TEXT NOT NULL, top_district_score REAL NOT NULL,
  brief_json TEXT NOT NULL, report_json TEXT NOT NULL
);
CREATE INDEX idx_reports_created_at ON reports (created_at DESC);

CREATE TABLE http_cache (
  cache_key TEXT PRIMARY KEY,      -- sha256(method:url:body)
  url TEXT NOT NULL, status INTEGER NOT NULL, body TEXT NOT NULL,
  fetched_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
);
CREATE INDEX idx_http_cache_expires_at ON http_cache (expires_at);

CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
```

Repositories expose prepared-statement functions: `saveReport` (upsert), `listReports`, `getReport`, `deleteReport`, `clearReports`, `countReports`, `summarizeReport`; cache `getCacheEntry`, `setCacheEntry`, `deleteCacheEntry`, `pruneExpiredCache`, `countCacheEntries`; meta `getMeta`, `setMeta`, `deleteMeta`.

## 6. Research and caching

- **`createTextFetcher(db)`** implements `TextFetcher`: checks `http_cache`; returns fresh entries; fetches with `AbortController` timeout; caches 2xx bodies only when `cacheIf` passes; falls back to stale cached bodies on HTTP/network failures; returns structured errors when nothing is cached.
- **TTLs:** RSS and Google News 15 min; Google Trends 30 min; articles 60 min; robots.txt 6 h; Overpass 24 h. Overpass responses are cached only when they parse to ≥ 30 POIs.
- **Overpass failure marker:** stored in `app_meta` key `overpass_unavailable_until` for 45 minutes after all mirrors fail, so repeat analyses do not wait; cleared on the next success.
- **Offline mode:** `PASARPILOT_OFFLINE=1` (or `createApp({ offline: true })` in tests) skips network research; manual text signals still flow through and location scoring uses the editorial baseline.
- **Relevance:** title-first scoring using idea tokens (weight 3), category keywords (1.8, phrases 2.4), synonyms (0.9–1.1); snippet contributes 30%; noise regex drops crime, accident, fire, and clickbait stories (Indonesian and English keywords).
- **Dependency injection:** research functions receive a `fetcher` and `db`, so tests exercise the full live pipeline with fixtures and no network.

## 7. AI provider layer

### Protocols

| Protocol | Providers | Endpoint | Auth | JSON mode |
| --- | --- | --- | --- | --- |
| `openai` | OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, custom | `${base}/chat/completions` | `Authorization: Bearer` (omitted when key empty) | `response_format: { type: 'json_object' }` |
| `anthropic` | Anthropic Claude | `${base}/v1/messages` | `x-api-key` + `anthropic-version: 2023-06-01` | Instructed in system prompt |
| `gemini` | Google Gemini | `${base}/v1beta/models/{model}:generateContent` | `x-goog-api-key` | `generationConfig.responseMimeType` |

### Resolution order

1. Request settings from the UI (`provider`, `apiKey`, `model`, `baseUrl`).
2. Server environment (`env` is injectable for tests): provider keys; local/custom base URLs (`OLLAMA_BASE_URL`, `LMSTUDIO_BASE_URL`, `CUSTOM_BASE_URL`); model overrides (`<PROVIDER>_MODEL`, `OLLAMA_MODEL`, `LMSTUDIO_MODEL`, `CUSTOM_MODEL`).
3. Preset defaults (`src/shared/llm/presets.ts`).

`provider: 'auto'` checks env keys in `AUTO_ENV_ORDER` (gemini, openai, anthropic, openrouter, groq, deepseek, mistral, xai, together, cerebras); if none exists `resolveProvider` returns `null` and the analysis runs with the local engine.

### Resilience

- **Parameter retries:** on HTTP 400/422 mentioning `temperature`, `response_format`, `json_object`, `responseMimeType`, `max_tokens`, or `max_completion_tokens`, retry once without temperature/JSON mode and, for OpenAI-compatible protocols, once more with `max_completion_tokens`.
- **Truncation and empty answers:** `finish_reason` of `length` / `max_tokens` / `MAX_TOKENS` or empty content becomes a `bad_response` error.
- **Error taxonomy:** `no_key, auth, rate_limit, quota, not_found, network, timeout, bad_response, config, validation`; messages are actionable English strings.
- **Fallback:** any failure during AI analysis sets `ai.status = 'local-fallback'` with `ai.error`; the report still completes via the local engine and the UI shows the error banner with **Retry with AI**.

### Prompt and output sanitization

`buildAnalysisMessages` supplies the brief, category benchmark, official Bandung data (30 district names), up to 28 research signals, Google Trends, top-10 location scores with weights, the baseline COGS draft, and the required JSON schema. The system prompt requires English, grounded facts, valid signal IDs, real district names, IDR numeric amounts, and a 4–8 ingredient COGS draft.

`parseAiAnalysis` never throws on individual bad fields: `extractJson` handles code fences, prose, trailing commas, and braces inside strings; helper sanitizers coerce numbers (`"IDR 21,000"` → `21000`), clamp percentages, validate enums, limit array sizes, drop invalid ingredients, and generate deterministic ingredient IDs (`ai-ingredient-N`).

## 8. Shared analysis and merge rules

| Report section | Primary | Fallback | Notes |
| --- | --- | --- | --- |
| `executiveSummary` | AI (if > 20 chars) | `buildLocalExecutiveSummary` with final numbers | |
| `trend` | AI score/verdict/stage/drivers/risks/opportunities | `localTrend` | AI score clamped 0–100; driver `sourceIds` filtered to real signals |
| `buyers` | AI personas/primary/sizing note | `localBuyers` | Max 5 personas |
| `positioning` | AI fields | `localPositioning` | Empty arrays fall back |
| `pricing` | user target price → AI price → baseline market price | `computeBaselinePricing` | AI price below direct COGS (when no target price) is replaced by a safe benchmark price + warning |
| `cogs` | AI draft merged over category template | Template | AI ingredients used only if ≥ 2 valid; numbers merged; final result always from `computeCogs` |
| `location` | Deterministic engine rows/ranking | Engine | AI contributes `aiStrategyNote`, `channelFit`, and validated `aiPicks`; unknown district names dropped + warning |
| `financialNotes`, `validation` | AI | Local templates | Plan sorted by week |
| `sourceInsights` | AI insights with valid signal IDs | Local insights from top signals | |
| `scores` | Deterministic | — | `0.4 × trend + 0.35 × top location + 0.25 × clamp(grossMargin × 1.6)` |

`engine` is `hybrid` when `ai.status === 'ai'`, otherwise `local`.

## 9. Frontend architecture

### Routing and URL state

- `src/web/router.ts` — Zustand store `{ pathname, navigate, syncFromLocation }`; `parseRoute` maps `/`, `/reports/:id`, `/history`, `/sources`. Back/forward handled via `popstate`.
- **nuqs** — `main.tsx` calls `enableHistorySync()` and wraps the app in `NuqsAdapter`. `ReportPage` uses `useQueryState('tab', parseAsStringLiteral(REPORT_TABS).withDefault('overview'))`; changing tabs updates `?tab=…` with `history: 'replace'`, and deep links/refresh restore the tab.

### Zustand stores

| Store | State & actions |
| --- | --- |
| `appStore` | `config`, `configLoading`, `configError`, `loadConfig`, toast (`notify`, `dismissToast`). |
| `settingsStore` | persisted `StoredSettings` (`provider`, `model`, `baseUrl`, `apiKey`, `rememberKey`), `hydrate`, `save`, `drawerOpen`, `setDrawerOpen`. |
| `reportsStore` | `reports` summaries from SQLite, `loading`, `loaded`, `error`, `fetchAll`, `remove`, `clearAll`. |
| `analysisStore` | `report`, `reportLoading`, `reportError`, `analyzing`, `steps` (5 progress steps), `expectedMode`, `loadingIdea`, `lastBrief`, `retrying`, live `cogsInput`, `isEdited`; actions `analyze`, `cancel`, `retryWithAI`, `loadReport`, `setCogsInput`, `resetCogs`. |

Live calculator edits live in `analysisStore` and are shared by the score hero, Overview, and Pricing tabs. `computeCogs` is pure and re-runs on each edit via `useMemo`; **Reset** restores `report.cogs.input`.

### UI composition

- `AppShell` — sticky dark-green MUI `AppBar` with brand, desktop nav, mobile second nav row, AI mode pill, settings button; footer disclaimer.
- `HomePage` — editorial hero, key stats, `IdeaForm` (MUI inputs, custom `NumberInput`, example chips, channel toggles, advanced accordion with manual signals, refresh switch).
- `AnalysisProgress` — stepper-style card with live SSE details, progress bar, idea quote, expected mode, cancel.
- `ReportPage` — action bar, title/meta chips, AI fallback/local alerts, `ScoreHero`, sticky MUI `Tabs`, active tab panel, footer metadata.
- Seven tabs: `OverviewTab`, `TrendsTab`, `BuyersTab`, `PricingTab` (live calculator with fixed-layout ingredient table, price band bar, price ladder, break-even, scenarios, projection chart), `LocationsTab` (top three cards, full ranking table, district detail, methodology accordion), `ActionTab`, `SourcesTab`.
- `HistoryPage`, `SourcesPage`, `SettingsDrawer` (MUI `Drawer` with provider select, env badges, API key field, model/base URL, test connection, save).
- Common: `NumberInput`, `ScoreRing` (SVG), `SignalList`, `StatCard`, `SectionHeading`, and `primitives.tsx` (`Stack`/`Typography` wrappers that move extra style props into `sx` for MUI v9).

### Theme and responsiveness

`theme.ts` configures warm paper background, forest green primary, chili orange secondary, Fraunces display headings, Plus Jakarta Sans body, pill buttons, bordered cards/inputs, compact tables. Layouts use CSS grid via `sx` with `minmax(0, 1fr)` tracks so tables scroll inside `TableContainer` rather than widening the page. Verified at 1440 px and 390 px with zero horizontal overflow on all main pages and tabs. Print styles hide navigation/actions and preserve the hero score panel.

## 10. Extension guides

### Add an AI provider

1. Add a `ProviderPreset` entry in `src/shared/llm/presets.ts` (`id`, `name`, `protocol`, `baseUrl`, `defaultModel`, `modelSuggestions`, `envKeys`, `requiresKey`, optional `local`, `description`, `keyUrl`).
2. For a new protocol, add a request builder in `client.ts` (`buildProviderRequest`), a response parser (`parseProviderCompletion`), and URL/env helpers.
3. UI, `/api/config`, env detection, and settings drawer update automatically.
4. Add adapter tests against a mock server.

### Add a data source

Add a `SourceDef` to `src/shared/research/sources.ts`. Engines `direct-rss` (requires `feedUrl`), `google-news` (via `googleNewsSite` mapping), `embedded`, and `reference` work without code changes; add custom handling in `signals.ts` for genuinely new engines. Map Google News outlet names in `mapSourceNameToId`.

### Add a category

Append a `CategoryTemplate` to `CATEGORIES` and audience weights to `CATEGORY_AUDIENCE_WEIGHTS` in `src/shared/data/categories.ts`. All UIs, prompts, location scoring, and the template sanity test pick it up automatically.

### Add a city (roadmap)

Create a city dataset module (districts, BPS source, coordinates, editorial indices), parameterize `calculateLocationScores` and `buildQueryProfile` with city data, add the city to `/api/config` and `normalizeBrief`, update Overpass bbox, and add tests.

## 11. Security controls

| Layer | Control |
| --- | --- |
| Origin | `isLocalOrigin`: no Origin allowed (curl/same-origin); localhost/127.0.0.1/[::1] origins echoed in CORS headers; any other Origin → 403 `forbidden_origin` on all `/api` routes. |
| Validation | TypeBox schemas enforce types, lengths, numeric ranges, enums, array limits; Elysia strips unknown fields before handlers; `normalizeBrief` performs domain sanitation (trim, defaults, Bandung-only guard, URL scheme filter for manual signals). |
| Scraper | `assertSafeUrl` blocks non-http(s), credentials in URL, localhost/private/link-local/metadata hosts; robots.txt checked with longest-match semantics; no JS execution; no login/paywall/CAPTCHA bypass. |
| Secrets | API keys never persisted or logged server-side; errors contain provider messages truncated to 500 chars; settings are trimmed before use. |
| Static files | Path normalized and confined to `dist/web`; SPA fallback only for extension-less paths. |
| Frontend | No `dangerouslySetInnerHTML`; external links use `rel="noopener noreferrer"`; keys stored in browser storage according to user's "remember" preference. |

## 12. Testing and quality gates

| File | Focus |
| --- | --- |
| `tests/cogs.test.ts` | Unit conversion, ingredient cost, COGS, margins, fees, target-margin price, ladder, break-even, scenarios, warnings, sanitization, template sanity. |
| `tests/location.test.ts` | Dataset integrity (30 districts, BPS total), channel weights, budget modifier, deterministic ranking, tiers, OSM POI assignment/blending, distance math. |
| `tests/research.test.ts` | RSS/Atom, Google News URL/title cleaning, Trends parser, Overpass parser, robots.txt, URL safety, article extraction, registry mapping, relevance/noise filter, injected-fetcher live research, offline mode, SQLite fetcher caching/stale fallback. |
| `tests/llm.test.ts` | Presets/URL builders, env resolution, request builders for 3 protocols, response parsing, error mapping, mock HTTP server end-to-end for OpenAI/Anthropic/Gemini, parameter retry, timeout, `testConnection`, JSON extraction + sanitizer. |
| `tests/analysis.test.ts` | Brief normalization, district matching, local analysis invariants, target price handling, manual signals, progress ordering, mock-AI merge, price guardrail, district validation, fallbacks. |
| `tests/db.test.ts` | Report upsert/list/get/delete/clear, cache get/set/prune, metadata. |
| `tests/api.test.ts` | Elysia health/config/sources, origin guard + CORS, TypeBox validation, analyze + reports CRUD, SSE stream events + persistence, AI test endpoint, scrape guard. |

Quality gates: `bun run typecheck`, `bun test` (80 tests), `bun run build`, plus headless browser QA across desktop and mobile.

## 13. Build and runtime deployment

- **Dev:** `bun --hot src/server/dev.ts` → `Bun.serve({ development: true, routes: { '/api/*': app.handle, '/*': indexHtml } })`.
- **Build:** `bun run scripts/build.ts` deletes `dist/web`, calls `Bun.build({ entrypoints: ['src/web/index.html'], outdir: 'dist/web', target: 'browser', minify: true, publicPath: '/' })`, then rewrites `./` asset URLs in `index.html` to absolute `/` so deep links resolve.
- **Prod:** `bun src/server/index.ts` serves `/api/*` through Elysia and everything else from `dist/web` with cache headers (`/assets/*` immutable, HTML no-cache) and SPA fallback.
- Local tool only: the server binds to localhost by default through Bun and rejects non-local Origin headers. For remote hosting, add authentication and a reverse proxy.
