# Architecture — MarketPilot v0.2

MarketPilot is a single-process **Bun fullstack** application with a **modular monolith, DDD-style backend** (`src/server/modules/*` with domain/application/infrastructure/presentation layers per bounded context). One Bun runtime serves the **Elysia API** and the **React + Material UI** frontend, persists data in **SQLite** via **Drizzle ORM** with versioned migrations (`drizzle/`), validates requests with **Elysia TypeBox** schemas, and uses **TanStack React Query** for server state, **Zustand** for client/UI state, **nuqs** for URL state, and a **minimal dashboard Material UI theme** with no custom CSS. All internal imports use the **`~/`** alias mapped to `src/` — no relative `./` or `../` imports.

## 1. System overview

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  Browser — React 19 + TypeScript + Material UI v9 (minimal dashboard)       │
│                                                                              │
│  React Query (server state)      Zustand (client only)     nuqs (?tab=…)    │
│  config · reports list/detail    toast · settings/drawer   report tab URL   │
│  analyze/retry/delete mutations  analysis progress/session                  │
│  app/App · layout/AppShell · features/{config,analysis,reports,settings,    │
│  sources} · components/ui · api/{http,sse}                                  │
└─────────────────────────┬────────────────────────────────────────────────────┘
                          │ same origin (one Bun process)
┌─────────────────────────▼────────────────────────────────────────────────────┐
│  Bun server (modular monolith, DDD)                                          │
│                                                                              │
│  Dev: src/server/dev.ts (Bun HTML bundler) · Prod: src/server/index.ts      │
│  src/server/app.ts — composition root: local-origin guard/CORS, TypeBox      │
│    validation→422, InputError→400, route plugin composition                  │
│  src/server/container.ts — wires repositories + application services         │
│                                                                              │
│  modules/platform/   presentation routes (/health,/config,/sources)          │
│  modules/reports/    presentation → application(ReportService) → domain port │
│                      → infrastructure(SqliteReportRepository)                │
│  modules/analysis/   presentation(/analyze,/analyze/stream SSE)              │
│                      → application(AnalysisService + AI step)                │
│                      → domain(brief, local engine, report assembly)          │
│                       ├─► modules/research (ResearchService: cached HTTP,    │
│                       │    RSS/Google News/Trends/Overpass, scraper)        │
│                       │    + /scrape route + SQLite cache/meta adapters      │
│                       └─► modules/ai (completion generator, prompts,        │
│                            provider resolver, protocol adapters, /ai/test)   │
│  modules/reports/application saves completed reports                         │
│                                                                              │
│  kernel/database (Drizzle client + migrations) · kernel/http (origin, SSE)   │
│  tables: reports · http_cache · app_meta — data/marketpilot.sqlite           │
└──────────────────────────────────────────────────────────────────────────────┘
                          │ HTTPS (free public sources only)
        ┌─────────────────┼──────────────────────────────┐
        ▼                 ▼                              ▼
  RSS feeds & Google   Google Trends RSS           Overpass API mirrors
  News RSS queries                                  (OpenStreetMap ODbL)
```

## 2. Technology choices

| Concern          | Choice                                                             | Why                                                                                                                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime          | **Bun** for server, frontend bundling, tests, and scripts          | One toolchain and one process; native TypeScript, HTML imports, `bun:sqlite`, fast tests.                                                                                                                                                                                                      |
| Frontend bundler | Bun's native HTML bundler (dev) and `Bun.build` (prod)             | No Vite/Node layer; `bun --hot src/server/dev.ts` serves frontend and API together. Production `scripts/build.ts` outputs hashed assets to `dist/web`.                                                                                                                                         |
| API framework    | **Elysia**                                                         | Typed routing, lifecycle hooks, async SSE via native `Response`, low overhead on Bun. Route files are small plugins composed by `createApp`.                                                                                                                                                   |
| Validation       | **Elysia TypeBox schemas** (per-module `presentation/*.schema.ts`) | Runtime request validation with 422 details; unknown fields are stripped before handlers. Domain sanitization follows in `normalizeBrief` and `sanitizeSettings`.                                                                                                                              |
| Database         | **Drizzle ORM + `bun:sqlite`**                                     | Typed schema in `src/server/kernel/database/schema.ts`, generated SQL migrations in `drizzle/` applied on startup, WAL mode, in-memory SQLite for tests; module repositories use Drizzle query builder/relational API.                                                                         |
| Server state     | **TanStack React Query v5**                                        | Query keys, caching, cache seeding after analysis, and invalidation for reports/config; mutations own streaming analysis, AI retry, delete/clear, and connection tests.                                                                                                                        |
| Client state     | **Zustand**                                                        | Only client/UI state: toast (`uiStore`), AI settings + drawer (`settings/store`), and ephemeral analysis progress/session (`analysis/sessionStore`).                                                                                                                                           |
| URL state        | **nuqs** (`useQueryState` + `parseAsStringLiteral`)                | Report tab is deep-linkable (`?tab=pricing`). `enableHistorySync()` keeps nuqs in sync with the small History API router.                                                                                                                                                                      |
| UI kit           | **Material UI v9** + Emotion                                       | Every visual style comes from the MUI theme (`src/web/app/theme.ts`) and `sx`: compact dashboard layout (fixed sidebar on desktop, Drawer on mobile), cool-grey canvas, flat white cards, sky-blue accent, Figtree + Lato fonts, compact pill buttons and micro chips. **No custom CSS file.** |
| Shared kernel    | `src/shared/**`                                                    | Cross-context types, COGS/location policies, currency/date formatting, and Bandung/category datasets reused by browser and server. Server-only analysis domain lives in `modules/analysis/domain/`.                                                                                            |
| Import alias     | `~/*` → `./src/*`                                                  | Configured in `tsconfig.json` (TS 7 path mapping without `baseUrl`), resolved by Bun runtime, bundler and tests.                                                                                                                                                                               |

## 3. Source map

| Path                                                                                                 | Runs in | Responsibility                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/types/*`                                                                                 | both    | Domain + API DTO contracts split by area; barrel `~/shared/types`.                                                                                    |
| `src/shared/format.ts`                                                                               | both    | IDR/number/percent/date formatting, slugs, IDs, safe numeric coercion.                                                                                |
| `src/shared/cogs/*`                                                                                  | both    | Unit conversion, defaults/input builders, COGS/margins/fees/price ladder/break-even/scenarios.                                                        |
| `src/shared/location/*`                                                                              | both    | Channel weights, OSM POI helpers, 8-component district scoring.                                                                                       |
| `src/shared/data/bandung/*`                                                                          | both    | 30 districts: BPS 2024 population/growth, coordinates, hotspots, editorial indices.                                                                   |
| `src/shared/data/categories/*`                                                                       | both    | 11 category playbooks (`definitions/*.ts`), shared builders, audience weights, detection.                                                             |
| `src/server/context.ts`, `container.ts`, `app.ts`                                                    | server  | Composition root: resolve injectable deps, wire repositories/services, compose route plugins and cross-cutting security/error hooks.                  |
| `src/server/kernel/database/{database,schema,index}.ts` + `drizzle/`                                 | server  | Drizzle schema (`reports`, `http_cache`, `app_meta`), `openDatabase` client + automatic migrator, versioned SQL migration/snapshot (`0000_init.sql`). |
| `src/server/kernel/http/{origin,errors,sse}.ts`                                                      | server  | Local-origin guard/CORS, validation error formatting, reusable SSE response factory.                                                                  |
| `src/server/modules/platform/`                                                                       | server  | `application/build-platform-config.ts` + `presentation/platform.routes.ts` (`/health`, `/config`, `/sources`).                                        |
| `src/server/modules/reports/domain/{report-summary,report.repository}.ts`                            | server  | Report summary policy + `ReportRepository` port.                                                                                                      |
| `src/server/modules/reports/application/report.service.ts`                                           | server  | Saved-report use cases (save/list/get/delete/clear/count).                                                                                            |
| `src/server/modules/reports/infrastructure/drizzle-report.repository.ts`                             | server  | Drizzle adapter for report persistence (upsert, list, find, delete, clear, count).                                                                    |
| `src/server/modules/reports/presentation/{reports.schema,reports.routes}.ts`                         | server  | TypeBox params + `/reports` CRUD HTTP boundary.                                                                                                       |
| `src/server/modules/analysis/domain/{brief,local/*,report-assembly}.ts`                              | server  | Brief normalization/InputError, deterministic local narrative engine, deterministic report assembly/merge policies.                                   |
| `src/server/modules/analysis/application/{analysis.service,run-ai-step,types}.ts`                    | server  | `AnalysisService` orchestrator (research → location → local/AI → assembly) and isolated AI step with fallback status.                                 |
| `src/server/modules/analysis/presentation/{analyze.schema,analyze.routes}.ts`                        | server  | TypeBox request schemas + `/analyze` and `/analyze/stream` (SSE) endpoints.                                                                           |
| `src/server/modules/ai/domain/*`                                                                     | server  | Provider catalog/URL builders, errors/types, JSON extraction, AI output sanitizer.                                                                    |
| `src/server/modules/ai/application/*`                                                                | server  | Provider resolution from settings/env, completion generator with retries/timeout, prompts, settings sanitizer.                                        |
| `src/server/modules/ai/infrastructure/{request-builder,response-parser}.ts`                          | server  | OpenAI/Anthropic/Gemini protocol adapters and HTTP error mapping.                                                                                     |
| `src/server/modules/ai/presentation/{ai.schema,ai.routes}.ts`                                        | server  | `/ai/test` connection-test endpoint.                                                                                                                  |
| `src/server/modules/research/domain/*`                                                               | server  | Source registry/outlet mapping, query profile/tokenizer, relevance/noise rules, URL safety + robots.txt policy.                                       |
| `src/server/modules/research/application/{ports,scrape-article,research-runner,research.service}.ts` | server  | Ports (`TextFetcher`, cache/meta repos), article scraping use case, deterministic research runner, `ResearchService` facade.                          |
| `src/server/modules/research/infrastructure/*`                                                       | server  | SQLite cache/meta repositories, cached text fetcher, RSS/Trends/Overpass fetchers, Cheerio article extractor.                                         |
| `src/server/modules/research/presentation/{research.schema,research.routes}.ts`                      | server  | `/scrape` endpoint + schema.                                                                                                                          |
| `src/server/dev.ts` / `index.ts` / `static.ts`                                                       | server  | Bun dev HTML-bundler server, production server, static/SPA fallback.                                                                                  |
| `src/web/main.tsx`                                                                                   | browser | Fonts, `QueryClientProvider`, `enableHistorySync()`, `NuqsAdapter`, React root.                                                                       |
| `src/web/app/*`, `layout/AppShell.tsx`                                                               | browser | App routing/load states/toast, React Query client defaults, History API router, theme, dashboard shell (sidebar + mobile Drawer).                     |
| `src/web/api/*`, `components/ui/*`, `store/uiStore.ts`                                               | browser | HTTP/SSE transport, MUI-only shared components, toast-only Zustand store.                                                                             |
| `src/web/features/{config,settings,analysis,reports,sources}/*`                                      | browser | Feature modules: APIs, React Query queries/mutations, Zustand client stores, dashboard pages, report tabs and pricing/location subcomponents.         |
| `tests/*.test.ts`                                                                                    | test    | 80 tests across 7 files.                                                                                                                              |

## 3.1 Backend architecture: DDD modular monolith

- **Bounded contexts (`src/server/modules/`)** are vertically sliced and own their layers:
  - `platform` — supporting context for health, config DTO assembly, source catalog exposure.
  - `reports` — report persistence; `domain` owns summary policy and the `ReportRepository` port, `application` exposes `ReportService`, `infrastructure` provides `DrizzleReportRepository`, `presentation` owns schema/routes.
  - `analysis` — core context for idea-to-report orchestration; `domain` owns brief normalization, local fallback engine, and report assembly/merge policies; `application` owns `AnalysisService` and the isolated AI step; `presentation` owns analyze schemas and routes.
  - `ai` — generic LLM provider context; `domain` owns provider catalog, errors, output extraction/sanitization; `application` owns provider resolution, completion generation (retries/timeouts), prompts, settings sanitization; `infrastructure` implements protocol adapters; `presentation` exposes `/ai/test`.
  - `research` — free-source research context; `domain` owns source registry/outlet mapping, query profile, relevance rules, scraping/robots policy; `application` defines ports (`TextFetcher`, `HttpCacheRepository`, `MetaRepository`), scraping use case, research runner, and `ResearchService`; `infrastructure` owns SQLite cache/meta repositories, cached fetcher, RSS/Trends/Overpass adapters, article extraction; `presentation` exposes `/scrape`.
- **Dependency direction:** presentation → application → domain; infrastructure implements application/domain ports; cross-context calls use each module's `index.ts` public barrel (e.g., `AnalysisService` depends on research's `ResearchService` and AI's completion generator; reports does not depend on analysis).
- **Composition root:** `server/context.ts` resolves injectable dependencies, `server/container.ts` constructs repositories/services once, and `server/app.ts` is a thin Elysia app that only wires modules, origin/CORS security, and error translation. Routes never touch SQLite directly.
- **Kernel:** `server/kernel/database` owns the Drizzle schema, SQLite connection, and migration runner (`drizzle/`); `server/kernel/http` owns technical HTTP/SSE helpers. `src/shared/*` is the cross-context shared kernel for types, pure calculation policies, and datasets used by both browser and server.
- **Removed duplication:** old flat `server/routes`, `server/services/*`, `server/schemas`, `server/db/repositories` and shared analysis/provider/source libraries were consolidated into the module layout and typed ports.

## 4. Request lifecycle: one analysis

```text
POST /api/analyze/stream { brief, settings?, refresh? }
  │ Elysia validates body with AnalyzeBodySchema (TypeBox) → sanitized body
  │ handler returns SSE Response immediately:
  ├─ progress: signals active
  │    analyzeIdea → ResearchService.run(brief, category, { refresh, offline })  (modules/research/application)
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
  │    local = localHeuristicAnalysis(ctx)               (modules/analysis/domain/local, always fallback)
  │    try resolveProvider(settings, env):
  │       null → aiMeta.status = 'local'
  │       else → buildAnalysisMessages → generateJson → parseAiAnalysis (modules/ai) → 'ai'
  │    catch → aiMeta.status = 'local-fallback' with error message
  ├─ progress: ai done
  ├─ progress: calc active → assembleReport(...) (merge + deterministic COGS)
  ├─ progress: calc done
  ├─ progress: finalize active / done
  ├─ saveReport(db, report)                             (SQLite reports table)
  └─ event: { type: 'report', report }
```

- Heartbeat comments (`: ping`) are sent every 15 seconds; client cancellation aborts the fetch/SSE stream. The SSE framing lives in `server/kernel/http/sse.ts`; `/analyze` routes live in `modules/analysis/presentation/analyze.routes.ts`.
- On the client, `useAnalyzeMutation` stores the report in React Query's detail cache (`queryKeys.detail(id)`), invalidates the reports list, completes the progress session store, and `HomePage` navigates to `/reports/:id` so the report renders immediately from cache.
- `POST /api/analyze` performs the same analysis synchronously and saves the report.
- `GET /api/reports/:id` returns `{ report: AnalysisReport }` (the UI fetches this through `useReportQuery`).
- Input errors produce `{ type: 'error', code, message }` inside the stream, or HTTP 400/422 for the JSON endpoints.

## 5. Database

SQLite file at `DATABASE_PATH` (default `data/marketpilot.sqlite`; `:memory:` supported in tests). `openDatabase` (`src/server/kernel/database/database.ts`) creates parent directories, enables foreign keys and a 5s busy timeout, sets WAL mode for file databases, constructs a Drizzle `BunSQLiteDatabase` from `schema.ts`, and applies pending migrations with `drizzle-orm/bun-sqlite/migrator` from `drizzle/` (tracked in `__drizzle_migrations`). Module-owned adapters implement ports with Drizzle query builder: `DrizzleReportRepository` (`modules/reports/infrastructure/`), `DrizzleCacheRepository` and `DrizzleMetaRepository` (`modules/research/infrastructure/`).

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

Persistence is exposed through typed ports/classes: `ReportRepository`/`DrizzleReportRepository` (`save`, `list`, `findReportById`, `delete`, `clear`, `count`) with `summarizeReport` domain policy; `HttpCacheRepository`/`DrizzleCacheRepository` (`get`, `set`, `delete`, `pruneExpired`, `count`); `MetaRepository`/`DrizzleMetaRepository` (`get`, `set`, `delete`).

**Migrations:** the Drizzle schema is the single source of truth (`src/server/kernel/database/schema.ts`). Run `bun run db:generate` after schema changes to emit SQL + snapshot into `drizzle/`, and `bun run db:migrate` to apply (also automatic on `openDatabase`). The baseline migration uses `IF NOT EXISTS` so an existing local database created by a pre-Drizzle build is adopted safely.

## 6. Research and caching

- **`createCachedTextFetcher(cache, defaults)` (`src/server/modules/research/infrastructure/cached-text-fetcher.ts`)** implements the `TextFetcher` port over `HttpCacheRepository`: checks `http_cache`; returns fresh entries; fetches with `AbortController` timeout; caches 2xx bodies only when `cacheIf` passes; falls back to stale cached bodies on HTTP/network failures; returns structured errors when nothing is cached.
- **TTLs:** RSS and Google News 15 min; Google Trends 30 min; articles 60 min; robots.txt 6 h; Overpass 24 h. Overpass responses are cached only when they parse to ≥ 30 POIs.
- **Overpass failure marker:** stored in `app_meta` key `overpass_unavailable_until` for 45 minutes after all mirrors fail, so repeat analyses do not wait; cleared on the next success.
- **Offline mode:** `MARKETPILOT_OFFLINE=1` (or `createApp({ offline: true })` in tests) skips network research; manual text signals still flow through and location scoring uses the editorial baseline.
- **Relevance:** title-first scoring using idea tokens (weight 3), category keywords (1.8, phrases 2.4), synonyms (0.9–1.1); snippet contributes 30%; noise regex drops crime, accident, fire, and clickbait stories (Indonesian and English keywords).
- **Dependency injection:** the research application depends on ports (`TextFetcher`, `MetaRepository`) and injectable fetchers, so tests exercise the live pipeline with fixtures and no network.
- **Module layers:** domain (`query-profile.ts`, `relevance.ts`, `source-registry.ts`, `source-outlets.ts`, `scraping-policy.ts`), application (`ports.ts`, `research-runner.ts`, `research.service.ts`, `scrape-article.ts`), infrastructure (`cached-text-fetcher.ts`, `drizzle-*-repository.ts`, `rss.ts`, `trends.ts`, `overpass.ts`, `article-extractor.ts`), presentation (`research.routes.ts`, `research.schema.ts`).

## 7. AI provider layer

### Protocols

AI provider code lives in `src/server/modules/ai/`: domain (`provider-catalog.ts`, `errors.ts`, `types.ts`, `extract-json.ts`, `output-parser.ts`), application (`provider-resolver.ts`, `generate-completion.ts` with `generateText`/`generateJson`/`testConnection`, `prompts.ts`, `sanitize-settings.ts`), infrastructure (`request-builder.ts`, `response-parser.ts`), presentation (`ai.routes.ts`, `ai.schema.ts`). `modules/analysis/application/run-ai-step.ts` isolates the optional AI call from the orchestrator.

| Protocol    | Providers                                                                                       | Endpoint                                        | Auth                                             | JSON mode                                  |
| ----------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------ | ------------------------------------------ |
| `openai`    | OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, custom | `${base}/chat/completions`                      | `Authorization: Bearer` (omitted when key empty) | `response_format: { type: 'json_object' }` |
| `anthropic` | Anthropic Claude                                                                                | `${base}/v1/messages`                           | `x-api-key` + `anthropic-version: 2023-06-01`    | Instructed in system prompt                |
| `gemini`    | Google Gemini                                                                                   | `${base}/v1beta/models/{model}:generateContent` | `x-goog-api-key`                                 | `generationConfig.responseMimeType`        |

### Resolution order

1. Request settings from the UI (`provider`, `apiKey`, `model`, `baseUrl`).
2. Server environment (`env` is injectable for tests): provider keys; local/custom base URLs (`OLLAMA_BASE_URL`, `LMSTUDIO_BASE_URL`, `CUSTOM_BASE_URL`); model overrides (`<PROVIDER>_MODEL`, `OLLAMA_MODEL`, `LMSTUDIO_MODEL`, `CUSTOM_MODEL`).
3. Preset defaults (`src/server/modules/ai/domain/provider-catalog.ts`).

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

Implementation (analysis domain): `modules/analysis/domain/local/{pricing,trend,buyers,positioning,financial,validation,narrative}.ts` produce the deterministic fallback; `modules/analysis/domain/report-assembly.ts` merges AI fields, validates districts/citations, recomputes COGS, and applies price guardrails.

| Report section                 | Primary                                              | Fallback                                        | Notes                                                                                                            |
| ------------------------------ | ---------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `executiveSummary`             | AI (if > 20 chars)                                   | `buildLocalExecutiveSummary` with final numbers |                                                                                                                  |
| `trend`                        | AI score/verdict/stage/drivers/risks/opportunities   | `localTrend`                                    | AI score clamped 0–100; driver `sourceIds` filtered to real signals                                              |
| `buyers`                       | AI personas/primary/sizing note                      | `localBuyers`                                   | Max 5 personas                                                                                                   |
| `positioning`                  | AI fields                                            | `localPositioning`                              | Empty arrays fall back                                                                                           |
| `pricing`                      | user target price → AI price → baseline market price | `computeBaselinePricing`                        | AI price below direct COGS (when no target price) is replaced by a safe benchmark price + warning                |
| `cogs`                         | AI draft merged over category template               | Template                                        | AI ingredients used only if ≥ 2 valid; numbers merged; final result always from `computeCogs`                    |
| `location`                     | Deterministic engine rows/ranking                    | Engine                                          | AI contributes `aiStrategyNote`, `channelFit`, and validated `aiPicks`; unknown district names dropped + warning |
| `financialNotes`, `validation` | AI                                                   | Local templates                                 | Plan sorted by week                                                                                              |
| `sourceInsights`               | AI insights with valid signal IDs                    | Local insights from top signals                 |                                                                                                                  |
| `scores`                       | Deterministic                                        | —                                               | `0.4 × trend + 0.35 × top location + 0.25 × clamp(grossMargin × 1.6)`                                            |

`engine` is `hybrid` when `ai.status === 'ai'`, otherwise `local`.

## 9. Frontend architecture

### React Query (server state)

- **Query client:** `src/web/app/query-client.ts` uses `staleTime: 60s`, `refetchOnWindowFocus: false`, `retry: 1` for queries and no mutation retry.
- **Keys:** `configKeys.all` for config; `reportKeys.list()`, `reportKeys.detail(id)` for reports. Detail queries use `retry: false` so 404s surface immediately.
- **Queries:** `useConfigQuery()` (App boot/gating + settings drawer), `useReportsQuery()` (header badge + History), `useReportQuery(id)` (ReportPage).
- **Mutations:** `useAnalyzeMutation` (streams analysis; tracks progress in `analysis/sessionStore`, seeds `reportKeys.detail(id)`, invalidates `reportKeys.list()`), `useRetryReportMutation` (re-runs with AI settings, seeds+invalidates), `useDeleteReportMutation` / `useClearReportsMutation` (remove detail caches + invalidate list, optimistic toast feedback), and `useMutation(testAiConnection)` inside `SettingsDrawer`.
- Cache seeding means navigating to a new report renders instantly without refetching; mutations keep their side effects inside `mutationFn` so an in-flight analysis completes even while `HomePage` is unmounted by the progress view.

### Zustand (client state only)

| Store                               | State & actions                                                                                                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `store/uiStore.ts`                  | Transient toast (`toast`, `notify`, `dismissToast`).                                                                                                                                                        |
| `features/settings/store.ts`        | Persisted `StoredSettings` (`provider`, `model`, `baseUrl`, `apiKey`, `rememberKey`), `save`, `drawerOpen`, `setDrawerOpen`. Storage helpers live in `features/settings/storage.ts`.                        |
| `features/analysis/sessionStore.ts` | Ephemeral analysis progress (`analyzing`, `loadingIdea`, `expectedMode`, `steps`, `controller`), `lastBrief`, `lastReportId`, actions `begin`, `applyProgress`, `complete`, `fail`, `cancel`, `clearBrief`. |

Live calculator edits (`cogsDraft`, `isEdited`) are local React state in `ReportPage`, shared by `ScoreHero`, Overview, and Pricing via props. `computeCogs` is pure and memoized; **Reset** clears the draft back to `report.cogs.input`.

### Routing and URL state

- `src/web/app/router.ts` — History API router + Zustand pathname store (`parseRoute`, `navigate`, `useRoute`). `/` home, `/reports/:id` report, `/history`, `/sources`.
- `nuqs` — `main.tsx` calls `enableHistorySync()` and wraps the app in `NuqsAdapter`. `ReportPage` uses `useQueryState('tab', parseAsStringLiteral(REPORT_TABS).withDefault('overview'))`; deep links restore the tab.

### Feature structure and UI composition

- `app/App.tsx` gates on `useConfigQuery`, switches route views, shows `AnalysisProgress` while analyzing, hosts `SettingsDrawer` and the MUI `Snackbar` toast.
- `app/layout/AppShell.tsx` — minimal dashboard shell: fixed 232px white sidebar on desktop with brand, workspace nav (New analysis, History count, Sources), bottom AI provider/settings button; mobile/tablet shows a compact topbar with hamburger opening a temporary left Drawer + brand + AI settings icon. Main area sits on a cool-grey canvas with a slim topbar, page content, and one-line footer disclaimer.
- `features/analysis` — dashboard HomePage with compact `PageHeader`, idea form card on the left and Snapshot / “Every report includes” / Recent reports cards on the right (stacks on smaller screens); compact IdeaForm; minimal progress card. No marketing sections or CTA banners.
- `features/reports` — ReportPage (compact title/meta header, status chips, AI alerts, compact white ScoreHero with score ring + summary + live metrics, flat segmented tab track); seven tabs; PricingTab composed from `tabs/pricing/{IngredientTable,PricingCostCards,PriceRecommendationCard,PriceLadderCard,DraftNotesCard,ScenarioProjectionCard,PriceBandBar}`; LocationsTab composed from `tabs/locations/{TopDistrictCards,AdditionalPicks,DistrictRankingTable,DistrictDetail,LocationMethodology,tierColor}`; HistoryPage responsive card grid with React Query delete/clear.
- `features/sources` — compact dashboard: 4 metric cards, official BPS dataset accordion, grouped source cards (1/2/3 columns), research ground rules and warning note.
- `features/settings` — provider selector, auto-mode env chips, key/model/base URL fields, remember switch, test connection mutation, privacy note, save/cancel footer in a 480px drawer (full-width mobile).
- `components/ui/*` — `PageContainer` (max 1400px column), `PageHeader` (title + one-line context + actions), compact `SectionHeading`, `StatCard`, `ScoreRing` (SVG), `SignalList`, `NumberInput` (locale grouping on blur).

### Theme and responsiveness

`src/web/app/theme.ts` defines the compact dashboard design tokens and MUI theme: `#f6f9fa` dashboard canvas with white cards, hairline borders, flat shadow-free cards, one accent sky blue `#249edc` with deep blue `#11567f`; Figtree (700–800) for UI hierarchy/buttons/key numbers and Lato (400/700) for body; compact 32–40px pill buttons, 4–16px radii, uppercase micro chips, compact tables, flat accordions. **No custom CSS file is imported** — fonts load from `@fontsource`, all styling is theme overrides + `sx`, and print hiding uses `sx` media queries. CSS grid tracks use `minmax(0, 1fr)` and tables scroll inside `TableContainer`; pages were verified at 320, 375, 390, 430, 768, 1024, 1280, 1440, and 1920 px widths with zero document-level horizontal overflow.

## 10. Extension guides

### Add an AI provider

1. Add a `ProviderPreset` entry in `src/server/modules/ai/domain/provider-catalog.ts` (`id`, `name`, `protocol`, `baseUrl`, `defaultModel`, `modelSuggestions`, `envKeys`, `requiresKey`, optional `local`, `description`, `keyUrl`).
2. For a new protocol, add a request builder in `src/server/modules/ai/infrastructure/request-builder.ts`, a response parser in `response-parser.ts`, and URL helpers in `domain/provider-catalog.ts`.
3. UI, `/api/config`, env detection, and settings drawer update automatically.
4. Add adapter tests against a mock server.

### Add a data source

Add a `SourceDef` to `src/server/modules/research/domain/source-registry.ts`. Engines `direct-rss` (requires `feedUrl`), `google-news` (via `googleNewsSite` mapping), `embedded`, and `reference` work without code changes; add custom handling in `src/server/modules/research/application/research-runner.ts` for genuinely new engines. Map Google News outlet names in `domain/source-outlets.ts`.

### Change the database schema

1. Edit the typed tables in `src/server/kernel/database/schema.ts`.
2. Run `bun run db:generate` to create the next SQL migration + snapshot in `drizzle/` (inspect the generated SQL; add data backfills if needed).
3. Restart the app or run `bun run db:migrate`; `openDatabase` applies pending migrations automatically.
4. Update the module repository under `modules/<context>/infrastructure/` to use the typed Drizzle columns.

### Add a category

Add a `CategoryTemplate` definition in `src/shared/data/categories/definitions/<id>.ts`, import and add it to `CATEGORIES`, and add audience weights to `CATEGORY_AUDIENCE_WEIGHTS` in `src/shared/data/categories/index.ts`. All UIs, prompts, location scoring, and the template sanity test pick it up automatically.

### Add a city (roadmap)

Create a city dataset module (districts, BPS source, coordinates, editorial indices), parameterize `calculateLocationScores` and `buildQueryProfile` with city data, add the city to `/api/config` and `normalizeBrief`, update Overpass bbox, and add tests.

## 11. Security controls

| Layer        | Control                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Origin       | `isLocalOrigin`: no Origin allowed (curl/same-origin); localhost/127.0.0.1/[::1] origins echoed in CORS headers; any other Origin → 403 `forbidden_origin` on all `/api` routes.                                                                   |
| Validation   | TypeBox schemas enforce types, lengths, numeric ranges, enums, array limits; Elysia strips unknown fields before handlers; `normalizeBrief` performs domain sanitation (trim, defaults, Bandung-only guard, URL scheme filter for manual signals). |
| Scraper      | `assertSafeUrl` blocks non-http(s), credentials in URL, localhost/private/link-local/metadata hosts; robots.txt checked with longest-match semantics; no JS execution; no login/paywall/CAPTCHA bypass.                                            |
| Secrets      | API keys never persisted or logged server-side; errors contain provider messages truncated to 500 chars; settings are trimmed before use.                                                                                                          |
| Static files | Path normalized and confined to `dist/web`; SPA fallback only for extension-less paths.                                                                                                                                                            |
| Frontend     | No `dangerouslySetInnerHTML`; external links use `rel="noopener noreferrer"`; keys stored in browser storage according to user's "remember" preference.                                                                                            |

## 12. Testing and quality gates

| File                     | Focus                                                                                                                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/cogs.test.ts`     | Unit conversion, ingredient cost, COGS, margins, fees, target-margin price, ladder, break-even, scenarios, warnings, sanitization, template sanity.                                                                                                  |
| `tests/location.test.ts` | Dataset integrity (30 districts, BPS total), channel weights, budget modifier, deterministic ranking, tiers, OSM POI assignment/blending, distance math.                                                                                             |
| `tests/research.test.ts` | RSS/Atom, Google News URL/title cleaning, Trends parser, Overpass parser, robots.txt, URL safety, article extraction, registry mapping, relevance/noise filter, injected-fetcher live research, offline mode, SQLite fetcher caching/stale fallback. |
| `tests/llm.test.ts`      | Presets/URL builders, env resolution, request builders for 3 protocols, response parsing, error mapping, mock HTTP server end-to-end for OpenAI/Anthropic/Gemini, parameter retry, timeout, `testConnection`, JSON extraction + sanitizer.           |
| `tests/analysis.test.ts` | Brief normalization, district matching, local analysis invariants, target price handling, manual signals, progress ordering, mock-AI merge, price guardrail, district validation, fallbacks.                                                         |
| `tests/db.test.ts`       | Report upsert/list/get/delete/clear, cache get/set/prune, metadata.                                                                                                                                                                                  |
| `tests/api.test.ts`      | Elysia health/config/sources, origin guard + CORS, TypeBox validation, analyze + reports CRUD, SSE stream events + persistence, AI test endpoint, scrape guard.                                                                                      |

Quality gates: `bun run typecheck`, `bun test` (80 tests), `bun run build`, plus headless browser QA across desktop and mobile.

## 13. Build and runtime deployment

- **Dev:** `bun --hot src/server/dev.ts` → `Bun.serve({ development: true, routes: { '/api/*': app.handle, '/*': indexHtml } })`.
- **Build:** `bun run scripts/build.ts` deletes `dist/web`, calls `Bun.build({ entrypoints: ['src/web/index.html'], outdir: 'dist/web', target: 'browser', minify: true, publicPath: '/' })`, then rewrites `./` asset URLs in `index.html` to absolute `/` so deep links resolve.
- **Prod:** `bun src/server/index.ts` serves `/api/*` through Elysia and everything else from `dist/web` with cache headers (`/assets/*` immutable, HTML no-cache) and SPA fallback.
- **Formatting:** `bun run format` / `bun run format:check` run Prettier over source, tests, scripts, and docs (config in `.prettierrc.json`).
- Local tool only: the server binds to localhost by default through Bun and rejects non-local Origin headers. For remote hosting, add authentication and a reverse proxy.
