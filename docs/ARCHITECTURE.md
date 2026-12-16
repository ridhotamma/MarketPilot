# Architecture — MarketPilot

MarketPilot is a single-process **Bun fullstack** application with a **modular monolith, DDD-style backend** (`src/server/modules/*`). One Bun runtime serves the **Elysia API** and the **React + Material UI** frontend, persists data in **SQLite** via **Drizzle ORM** with versioned migrations (`drizzle/`), validates requests with **Elysia TypeBox** schemas, and uses **TanStack React Query** for server state, **Zustand** for client/UI state, and **nuqs** for URL state.

All internal imports use the **`~/`** alias mapped to `src/` — there are no relative `./` or `../` imports. `noUnusedLocals` and `noUnusedParameters` are enabled.

## 1. System overview

```text
Browser — React 19 + TypeScript + Material UI v9
  React Query (server state)   Zustand (client only)   nuqs (?tab=…)
  config · reports             toast · settings         report tab in URL
  analysis/delete mutations    analysis session/progress

Bun server — modular monolith
  src/server/app.ts        composition root, local-origin guard/CORS, error mapping
  src/server/container.ts  wires repositories + application services

  modules/platform/   /api/health, /api/config, /api/sources
  modules/reports/    ReportService → ReportRepository → DrizzleReportRepository
  modules/analysis/   AnalysisService (research → location → optional AI → local/report assembly)
    ├─ modules/research  free global sources: Google News RSS, Google Trends,
    │                     OpenStreetMap/Nominatim/Overpass, Reddit public JSON,
    │                     manual signals, World Bank reference, article scraper
    └─ modules/ai        provider catalog/resolution, OpenAI-compatible / Anthropic / Gemini,
                          prompts, JSON extraction, output sanitization

  shared kernel: types, economics calculator, location scoring, global source/template data
  kernel/database: Drizzle schema + migrations · kernel/http: origin, errors, SSE
  tables: reports · http_cache · app_meta — data/marketpilot.sqlite
```

## 2. Technology choices

| Concern          | Choice                                                    | Why                                                                                                                   |
| ---------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Runtime          | **Bun** for server, frontend bundling, tests, and scripts | One toolchain, native TypeScript, HTML imports, `bun:sqlite`, fast tests.                                             |
| Frontend bundler | Bun native HTML bundler (dev) and `Bun.build` (prod)      | Production `scripts/build.ts` outputs hashed assets to `dist/web`.                                                    |
| API framework    | **Elysia**                                                | Typed routing, lifecycle hooks, async SSE via native `Response`; small route plugins composed by `createApp`.         |
| Validation       | **Elysia TypeBox** schemas (`presentation/*.schema.ts`)   | Runtime validation with 422 details; unknown fields are stripped before handlers; domain sanitization follows.        |
| Database         | **Drizzle ORM + `bun:sqlite`**                            | Typed schema in `kernel/database/schema.ts`, generated SQL migrations in `drizzle/` applied automatically on startup. |
| Server state     | **TanStack React Query v5**                               | Query keys, caching, cache seeding after analysis, invalidation for reports/config.                                   |
| Client state     | **Zustand**                                               | Only client/UI state: toast, AI settings/drawer, ephemeral analysis progress/session.                                 |
| URL state        | **nuqs** (`useQueryState` + `parseAsStringLiteral`)       | Report tab is deep-linkable (`?tab=pricing`).                                                                         |
| UI               | **Material UI v9** + Emotion theme                        | All styling comes from the theme and `sx`; no custom CSS file; responsive 320–1920 px dashboard.                      |
| Import alias     | `~/*` → `./src/*`                                         | Configured in `tsconfig.json`, resolved by TypeScript, Bun runtime, bundler, and tests.                               |

## 3. Source map

| Path                                                                 | Responsibility                                                                                                                                                                                 |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/types/*`                                                 | Shared domain and API DTO contracts; barrel `~/shared/types`.                                                                                                                                  |
| `src/shared/format.ts`                                               | Currency-agnostic amount/number/percent/date formatting, slugs, IDs, numeric coercion (`formatAmount`, no symbol).                                                                             |
| `src/shared/economics/*`                                             | Unit conversion, cost-item and direct-cost calculations, margin, break-even, price ladder, scenarios.                                                                                          |
| `src/shared/location/*`                                              | Channel/budget weight policy and generic location scoring over candidate areas and OSM/baseline observations.                                                                                  |
| `src/shared/data/templates/*`                                        | 9 generic business-model templates (`food-beverage`, `retail`, `ecommerce`, `local-services`, `professional-services`, `saas`, `education`, `creative`, `general`), draft builders, detection. |
| `src/server/kernel/database/{database,schema,index}.ts` + `drizzle/` | Drizzle schema (`reports`, `http_cache`, `app_meta`), client, automatic migrator, migrations/snapshots.                                                                                        |
| `src/server/kernel/http/{origin,errors,sse}.ts`                      | Local-origin guard/CORS, validation details, SSE helper.                                                                                                                                       |
| `src/server/modules/platform/*`                                      | Public app config, health, source catalog.                                                                                                                                                     |
| `src/server/modules/reports/*`                                       | Summary policy, repository port, `ReportService`, Drizzle adapter, CRUD routes.                                                                                                                |
| `src/server/modules/analysis/*`                                      | Brief normalization, generic local engine, report assembly/merge, AI step, `AnalysisService`, `/analyze` routes.                                                                               |
| `src/server/modules/research/*`                                      | Source registry, query profile, relevance filters, cached fetcher, RSS/Trends/Overpass/geocoding adapters, scraper.                                                                            |
| `src/server/modules/ai/*`                                            | Provider catalog/resolution, completion generator, prompts, JSON extraction/sanitization, protocol adapters.                                                                                   |
| `src/web/**`                                                         | React Query/Zustand/nuqs dashboard, idea form, report tabs, history, sources, settings, shared UI components.                                                                                  |
| `tests/*.test.ts`                                                    | Economics, location, research, AI providers, analysis integration, persistence, API tests.                                                                                                     |

## 4. Analysis lifecycle

```text
POST /api/analyze or /api/analyze/stream
  normalizeBrief: free-text idea + location, optional ISO regionCode (default US),
                  optional candidate areas, channels, budget, manual signals
  template = getTemplate(brief.categoryId)
  1. ResearchService.run(brief, template, { refresh, offline })
     - manual signals (scrape public links with robots.txt respected, or pasted text)
     - Google News RSS queries using regionCode (en-XX / gl / ceid)
     - Google Trends RSS using geo=regionCode
     - OpenStreetMap: Nominatim geocoding + Overpass activity/transit counts per candidate area
     - Reddit public JSON search (best effort)
     - relevance/noise filter, dedupe, freshness, source statuses, momentum
  2. calculateLocationScores(brief, { observations: research.locationObservations })
     - 4 weighted components: marketActivity, competition, access, audienceFit
     - live OSM observations where available; explicit neutral 50/100 baseline otherwise
  3. localHeuristicAnalysis(ctx)
  4. runAiStep: optional provider → grounded prompt → JSON parse/sanitize;
     failure or missing key recorded as local / local-fallback
  5. assembleReport: merge AI fields with local fallback, recompute unit economics
     with computeEconomics, validate AI area names/citations, guard pricing
  6. save to SQLite reports
```

`POST /api/analyze` returns JSON synchronously; `/analyze/stream` emits SSE progress events (`signals`, `location`, `ai`, `calc`, `finalize`) and a final `report` event. The client caches the report in React Query and navigates to `/reports/:id`.

## 5. Unit economics and location scoring

- **Cost model input:** cost items (`qtyPerUnit`, `unit`, `packPrice`, `packSize`, `packUnit`), packaging/labor/utility/overhead per unit, wastage %, platform/channel fee %, other variable %, monthly fixed costs, selling price, target margin %, daily unit scenarios, operating days per month.
- **Calculations:** item cost uses compatible unit conversion (mass `mg/g/kg/oz/lb`, volume `ml/l`, count units); variable cost = Σ items; wastage = variable × wastage %; direct cost = variable + wastage + packaging + labor + utilities + overhead; fees = price × fee rate; gross/net profit; contribution margin; target-margin price; price ladder; break-even units/revenue; conservative/realistic/optimistic scenarios.
- **Field names:** `costItems`, `packagingCostPerUnit`, `laborCostPerUnit`, `utilityCostPerUnit`, `overheadCostPerUnit`, `directCostPerUnit`, `variableCostPerUnit`, `directCostsMonthly`, etc.
- **Currency-agnostic display:** `formatAmount` prints grouped numbers with no hardcoded currency symbol. Template amounts are neutral placeholder units; users replace them with local quotes.
- **Location observations:** `LocationObservation` is `{ source: 'osm' | 'baseline', activityCount?, transitCount?, displayName?, latitude?, longitude?, note? }`. Candidate areas default to the main location or come from the optional `areas` list.
- **Scoring:** OSM activity and transit counts are normalized relative to the candidate set. `marketActivity`, `competition` (competitive room), `access`, and `audienceFit` are weighted with rules adapted to selected channels and budget. Areas without observations score 50 on every component and are explicitly flagged in UI/data notes. Tiers: Top pick ≥70, Strong option ≥60, Worth exploring ≥50, Backup otherwise.
- **AI area picks:** matched against scored candidate area names/IDs; unknown names are dropped with a warning.

## 6. Research sources and caching

- Source registry has 6 global free entries: Google News RSS, Google Trends, OpenStreetMap (Nominatim + Overpass), Reddit public JSON, World Bank Open Data reference, and manual signals.
- No embedded city dataset exists. Any location works through free-text geocoding; results are relative to candidate areas and should be field-verified.
- `createCachedTextFetcher` implements the `TextFetcher` port over the SQLite `http_cache` table: TTLs per source, `refresh` bypass, stale cache fallback on network errors, and `cacheIf` validation.
- Overpass mirrors race in parallel; a failure marker (`overpass_unavailable_until` in `app_meta`) skips repeat attempts for 45 minutes. Geocoding cache 30 days, Overpass 24 hours, Google News 15 minutes, Trends 30 minutes, articles 60 minutes, robots.txt 6 hours.
- Offline mode (`MARKETPILOT_OFFLINE=1` or `offline: true`) skips all network sources; manual text signals still work and scoring uses the neutral baseline.
- `scrapeArticle` blocks private/local URLs and unsafe schemes, respects `robots.txt` with longest-match semantics, and never bypasses logins/paywalls/CAPTCHAs.

## 7. AI provider layer

- `modules/ai` supports OpenAI-compatible chat completions, Anthropic Messages, and Gemini generateContent protocols.
- Provider resolution: request settings → server environment keys/base URLs/models → preset defaults. `auto` checks env keys in a deterministic order; if none exist, analysis runs with the local engine.
- Robustness: JSON extraction from code fences/prose/trailing commas; retries when a provider rejects temperature or JSON mode; truncation/empty answer detection; actionable `LlmError` codes.
- `buildAnalysisMessages` supplies brief (location, region code, candidate areas), business-template benchmark, research signals, Google Trends (region), location observations/scores, baseline cost model, and JSON schema. Rules require English, grounded facts, valid signal IDs, candidate area names only, local-currency plain numbers, and generic cost items.
- `parseAiAnalysis` permissively sanitizes malformed output: coerces numeric strings, clamps percentages, drops invalid cost items, limits array lengths, validates enums, and uses `costModelDraft`, `offerIdeas`, and `location.topAreas` fields.
- Any AI failure yields `ai.status = 'local-fallback'`; the report still completes via the deterministic local engine and the UI offers a retry.

## 8. Merge and scoring rules

| Report section     | Primary                                            | Fallback                         | Notes                                                           |
| ------------------ | -------------------------------------------------- | -------------------------------- | --------------------------------------------------------------- |
| `executiveSummary` | AI if long enough                                  | Local summary with final numbers |                                                                 |
| `trend`            | AI score/verdict/stage/drivers/risks/opportunities | `localTrend`                     | Driver source IDs filtered to real signals                      |
| `buyers`           | AI personas/primary/sizing note                    | `localBuyers`                    | Max 5 personas                                                  |
| `positioning`      | AI fields including `offerIdeas`                   | `localPositioning`               | Empty arrays fall back                                          |
| `pricing`          | user target price → AI price → baseline price      | Baseline from template band      | AI price below direct cost without target is replaced + warning |
| `economics`        | AI `costModelDraft` merged over template draft     | Template draft                   | Final result always computed by `computeEconomics`              |
| `location`         | Deterministic engine rows/ranking                  | Engine                           | AI adds strategy note, channel fit, and validated `aiPicks`     |
| `financialNotes`   | AI                                                 | Local templates                  |                                                                 |
| `validation`       | AI                                                 | Local templates                  | Plan sorted by week                                             |
| `sourceInsights`   | AI insights with valid signal IDs                  | Local insights from signals      |                                                                 |
| `scores`           | Deterministic                                      | —                                | `0.4 × trend + 0.35 × top location score + 0.25 × margin score` |

`engine` is `hybrid` when AI succeeded, otherwise `local`.

## 9. Database

SQLite at `DATABASE_PATH` (default `data/marketpilot.sqlite`). `openDatabase` creates parent directories, enables foreign keys/busy timeout/WAL, constructs the Drizzle client from `schema.ts`, and applies pending migrations from `drizzle/`.

Tables:

- `reports` — `id`, `created_at`, `updated_at`, `idea`, `category_id`, `category_label`, `location`, `budget`, `engine`, `ai_status`, `provider_name`, `model`, `overall_score`, `overall_label`, `recommended_price`, `direct_cost_per_unit`, `gross_margin_pct`, `base_monthly_profit`, `top_area`, `top_area_score`, `brief_json`, `report_json`, index on `created_at DESC`.
- `http_cache` — cache key, URL, status, body, fetched/expires timestamps, index on `expires_at`.
- `app_meta` — key/value metadata (Overpass failure marker).

Migration baseline `0000_init.sql` contains the original schema and `0001_business_agnostic.sql` renames location/economics columns. Schema changes are generated with `bun run db:generate`; `bun run db:migrate` applies migrations manually (startup also applies them automatically).

## 10. Frontend

- **React Query** owns config, reports list/detail, analyze/retry/delete/clear mutations, and AI connection testing.
- **Zustand** owns toast notifications, AI settings persistence/drawer state, and ephemeral analysis session/progress.
- **nuqs** owns the report tab URL param.
- `ReportPage` keeps the live cost-model draft in local state; `computeEconomics` recomputes metrics on each edit and Reset restores the saved input. JSON export includes the live edited calculator when present.
- Layout: warm paper canvas, Inter font, flat hairlines, and a quiet fixed desktop sidebar / mobile top bar + Drawer (`src/web/app/theme.ts`). Every control is a Material UI component (TextField/Autocomplete/select MenuItem/ToggleButton/List/Alert); there are no native HTML controls in JSX.
- Loading/splash views show only a spinner and one line of text. Empty and error states use local Pixabay illustrations (`src/web/assets/illustrations/`, credits in `credits.json`) through `Art`, `EmptyState`, `ErrorState`, and `LoadingState`.
- Report tabs: Overview, Trends, Buyers, Pricing & costs, Locations, Action plan, Sources.
- Locations tab renders strategy, top-area cards, optional additional AI picks, ranking table (activity/transit counts and OSM/baseline data source), selected area detail with components/weights/observations, and methodology.
- Sources page explains generic location research and lists grouped source cards with ground rules.

## 11. Extension guides

- **Add a provider:** add a `ProviderPreset` to `modules/ai/domain/provider-catalog.ts`; add protocol adapter pieces only for a new protocol.
- **Add a source:** append a `SourceDef` in `modules/research/domain/source-registry.ts`; handle new engines in `application/research-runner.ts`.
- **Add a business template:** add a `BusinessTemplate` definition (cost draft, personas, offer ideas, benchmarks, validation hooks) to `src/shared/data/templates/catalog.ts`. UI/config/prompt/location tests pick it up automatically.
- **Change schema:** edit `kernel/database/schema.ts`, run `bun run db:generate`, inspect SQL migration, restart or run `db:migrate`, update repository fields.

## 12. Security and quality gates

- Local-origin guard rejects non-local `Origin` headers; CORS headers are returned for local origins only.
- TypeBox validation plus domain normalization; scraper URL validation blocks localhost/private/link-local hosts and credentials; robots.txt respected.
- API keys never stored server-side; browser storage honors remember-key preference.
- Quality gates: `bun run format:check`, `bun run typecheck`, `bun test`, `bun run build`, plus responsive browser QA (320–1920 px).
- Static production build confines file serving to `dist/web` with SPA fallback. The app is intended for local use; add authentication before exposing it remotely.
