# Product Requirements — MarketPilot

**Status:** MVP · Active development  
**Version:** 0.2.0

MarketPilot is a local-first, AI-agnostic business research copilot for founders anywhere. One short brief produces a structured, editable report covering market signals, target buyers, positioning, pricing and unit economics, candidate-area scores, and a 30-day validation plan.

## 1. Problem and positioning

Founders across any business model face the same linked questions before committing money:

1. **Fragmented research:** news, search trends, community discussions, map activity, and local context are scattered.
2. **Pricing by intuition:** founders often forget packaging, labor, utilities, overhead, wastage, fees, and fixed costs.
3. **Location guesswork:** an area can be busy or affordable yet a poor fit for the offer or channel.
4. **Unclear next step:** research rarely turns into a cheap validation plan.
5. **Costly tools:** research databases, map APIs, and news APIs are expensive for early-stage founders.

MarketPilot combines free public data, deterministic calculations, an optional AI layer, and a local fallback engine into one local-first workflow. It is **not limited to food & beverage, Indonesia, Bandung, or any currency**. Defaults are generic business-model templates and neutral amounts; users supply any location and local numbers.

## 2. Goals

| Goal                                                  | Success measure                                                                                                       |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Answer the core questions before capital is committed | Every report includes trends, buyers, positioning, pricing/unit economics, candidate-area ranking, and an action plan |
| Every money figure is traceable and editable          | Cost inputs are editable; direct cost, margin, break-even, and scenarios recompute live in the browser                |
| Work for any business model and location              | 9 generic business templates; free-text location; ISO region code; optional candidate areas; no embedded city dataset |
| Work without paid APIs or an AI key                   | 6 free source entries; local deterministic engine produces a complete report offline and without AI                   |
| Be transparent about limits                           | Source statuses, OSM vs neutral baseline, data gaps, calculation warnings, and grounding rules in prompts/UI          |
| Keep user data local                                  | SQLite database and browser settings; AI keys never stored on the server                                              |

## 3. Users

### Primary — early-stage founder or side-business builder

- Has a concrete business idea and a place where they want to test it.
- Has limited capital and little appetite for paid research tools.
- Needs a clear price, cost structure, validation step, and first location(s) to test.

### Secondary — small business owner or operator

- Wants to test a new offer, channel, or expansion area.
- Needs unit economics and local observations to compare options.

### Operators and evaluators

- Want to run the app locally, use any AI provider or none, inspect calculations, and export reports as JSON.

## 4. Product scope

### 4.1 Included in v0.2

- **Brief intake:** idea, optional business-model template (auto or 9 options), free-text location, optional ISO region code (default `US`), optional candidate areas, sales channels (`online`, `in-person`, `delivery`, `partnerships`), starting budget, optional target price, notes, up to 3 manual signals, refresh switch.
- **Research:** Google News RSS (region-aware), Google Trends RSS, OpenStreetMap/Nominatim geocoding + Overpass activity/transit counts per candidate area, Reddit public JSON (best effort), manual signals, World Bank reference.
- **Deterministic engine:** unit economics (generic cost items, packaging, labor, utilities, overhead, wastage, fees, fixed costs), price ladder, break-even, three scenarios, location scoring (4 components), opportunity score, local narrative, experiments, 4-week plan, KPIs.
- **AI layer (optional):** any OpenAI-compatible provider, Anthropic, Gemini, local runtimes, or custom endpoint; grounded prompt; lenient JSON sanitizer; automatic local fallback.
- **UI:** minimal responsive MUI dashboard (warm paper canvas, Inter, flat panels), single-column idea form with an optional More options section, spinner-only loading screens, Pixabay illustrations for empty/error states, local settings drawer, editable cost calculator, candidate-area explorer, history with delete/clear, sources page, JSON export, print/PDF, URL-addressable report tabs. All controls are Material UI components (no native select/option/datalist elements).
- **Persistence:** local SQLite via Drizzle ORM with versioned migrations; HTTP cache and metadata tables.

### 4.2 Out of scope in v0.2

- User accounts, multi-user collaboration, or remote hosting.
- Paid data sources or automatic scraping of platforms that require login.
- Automatic data ingestion/backfill of official statistics datasets.
- Financial, legal, licensing, or permit advice.
- Native mobile apps.

## 5. User stories

| ID    | As a…    | I want to…                                                     | So that…                                                              | Priority |
| ----- | -------- | -------------------------------------------------------------- | --------------------------------------------------------------------- | -------- |
| US-01 | Founder  | describe an idea for any business model and location           | I can start research without being restricted to one category or city | Must     |
| US-02 | Founder  | optionally choose candidate areas to compare                   | location scoring focuses on places I care about                       | Must     |
| US-03 | Founder  | see which free sources were used or unavailable                | I understand evidence quality                                         | Must     |
| US-04 | Founder  | add manual links or notes                                      | I can include findings from platforms not scraped automatically       | Should   |
| US-05 | Founder  | run research without an AI key                                 | I still get a complete local report                                   | Must     |
| US-06 | Founder  | edit cost items, fees, fixed costs, price, and volume          | I can test scenarios and watch margins/break-even update live         | Must     |
| US-07 | Founder  | compare candidate areas with component scores and data caveats | I can judge which area to test first                                  | Must     |
| US-08 | Founder  | review personas, offer ideas, positioning, and channel fit     | I can shape the offer message                                         | Must     |
| US-09 | Founder  | follow a 30-day validation plan and KPI list                   | I know the cheapest next experiments                                  | Must     |
| US-10 | Founder  | retry a report with AI after a provider error                  | I don't lose the report because of an AI/network issue                | Should   |
| US-11 | Founder  | export JSON, print, and reopen saved reports                   | I can keep, share, or archive results locally                         | Should   |
| US-12 | Operator | configure any AI provider or local runtime                     | I can choose cost, privacy, and quality trade-offs                    | Could    |

## 6. Functional requirements

### 6.1 Brief and validation

- **FR-01** Idea is required (3–400 chars), whitespace-normalized.
- **FR-02** `location` is required free text (1–120 chars), normalized and accepted for any city/region/market; no city allow-list.
- **FR-03** Optional `categoryId` resolves against the 9 templates; unknown/auto triggers keyword-based template detection with `general` fallback.
- **FR-04** `regionCode` is optional ISO 3166-1 alpha-2 (uppercased; defaults to `US`); invalid format is rejected.
- **FR-05** Optional `areas` (max 8) are trimmed, deduplicated case-insensitively, max 80 chars each; defaults to `[location]` during scoring.
- **FR-06** Channels are a multi-select subset of `online`, `in-person`, `delivery`, `partnerships`; defaults to `online`, `in-person`, `delivery` when empty.
- **FR-07** Starting budget defaults to 10,000 neutral units (clamped 0–1e9); optional target price must be positive when used.
- **FR-08** Notes max 800 chars; up to 3 manual signals with optional title/url/text; non-http(s) URLs dropped.
- **FR-09** TypeBox validation rejects malformed bodies with 422 and strips unknown fields; domain `InputError` returns 400.

### 6.2 Research

- **FR-10** Source registry has 6 free/global sources with category, credibility, description, engine, and notes.
- **FR-11** Google News RSS runs up to 4 deduplicated queries (idea + location, template + location, template trends, idea/template trends + region) using region-aware locale params; responses cached 15 min.
- **FR-12** News relevance uses weighted idea/template tokens, requires a strong title match, demotes snippet-only matches, and drops crime/accident/fire/clickbait noise.
- **FR-13** Google Trends uses `geo=<regionCode>` daily RSS; matching topics are recorded and general trends kept for context.
- **FR-14** OpenStreetMap: Nominatim geocodes each candidate; Overpass counts activity and transit groups around a 2.5 km radius across 4 raced mirrors; caches geocoding 30 days and Overpass 24 h; records a 45-minute failure marker in `app_meta`.
- **FR-15** Reddit public JSON search on `r/smallbusiness` and `r/entrepreneur` is best effort; 403/timeout sets status `error` without failing research.
- **FR-16** Manual signal URLs are scraped with SSRF protections and `robots.txt` compliance; offline mode skips network sources and retains manual text.
- **FR-17** Final signals are deduplicated, freshness-filtered, sorted by relevance/recency, and capped at 40 with IDs `s1..sN`.
- **FR-18** Source stats, momentum metrics, top keywords, region code, location observations, and research notes are stored on the report.

### 6.3 Location scoring

- **FR-20** Candidate areas are the brief’s areas or `[location]`; each gets a stable ID from its name.
- **FR-21** Observations map area → `{source: 'osm'|'baseline', activityCount?, transitCount?, displayName?, latitude?, longitude?, note?}`.
- **FR-22** Live OSM components are computed relative to candidate set: activity and transit ratios across rows; fallback rows use neutral 50 on all four components.
- **FR-23** Component weights adapt to channels and budget; weights always sum to exactly 1.
- **FR-24** Scores sort descending with stable ties; tiers are Top pick ≥70, Strong option ≥60, Worth exploring ≥50, Backup otherwise; top 3 rows exposed as `top`.
- **FR-25** Data notes explicitly state candidate count, OSM coverage, baseline fallback, relative scoring, and field-validation caveat.

### 6.4 Unit economics and pricing

- **FR-30** Cost items support `qtyPerUnit`, `unit`, `packPrice`, `packSize`, `packUnit`; supported unit families: mass (`mg`, `g`, `kg`, `oz`, `lb`), volume (`ml`, `l`), count aliases (`unit`, `pcs`, `serving`, `set`, `sheet`, `pack`, etc.).
- **FR-31** Incompatible units fall back to same-unit assumption with a warning; pack size ≤ 0 returns cost 0 with a warning.
- **FR-32** Variable cost = Σ cost item costs; wastage cost = variable × wastage %; direct cost = variable + wastage + packaging + labor + utilities + overhead.
- **FR-33** Fees = selling price × (platformFee % + otherVariable %); gross profit = price − direct cost; net profit = price − direct cost − fees; gross/net margins and variable cost % computed.
- **FR-34** Contribution margin = price × (1 − fee rate) − direct cost; target-margin price = direct cost ÷ (1 − fee rate − target margin) with impossible-target warning; price ladder at target ±10 (clipped 5–88%); friendly rounding by magnitude (no currency-specific thresholds).
- **FR-35** Break-even units = fixed monthly costs ÷ contribution margin (null when ≤ 0); break-even/day = units ÷ operating days; break-even revenue = units × price.
- **FR-36** Scenarios: conservative/realistic/optimistic with units/month, revenue, direct costs, fees, fixed costs, monthly/yearly profit, net margin.
- **FR-37** Automatic warnings cover missing/zero cost items, zero price, price below direct cost, non-positive net profit, non-positive contribution, wastage >12%, fees >30%, target margin <15%, impossible margin+fees, unit mismatch, pack size ≤ 0.
- **FR-38** UI lets users add/remove/edit cost items, other per-unit costs, fixed costs, volumes, operating days, price, and target margin; all metrics update live and Reset restores the saved model.
- **FR-39** Amounts are displayed currency-agnostically via `formatAmount` (no hardcoded symbol). Saved summary rounds `recommendedPrice` and `directCostPerUnit` appropriately.

### 6.5 AI and report assembly

- **FR-40** Optional AI step resolves settings/env provider; no key → local mode; provider failure → `local-fallback` with error captured and report still completed.
- **FR-41** Prompt includes brief (idea, template, location, region code, candidate areas, budget, price, channels, notes), template benchmark, research signals, Trends, location observations/scores, baseline cost model, and required schema.
- **FR-42** Prompt rules require JSON only, English, grounded facts, valid signal IDs, candidate area names only, local-currency plain numbers, and generic cost items.
- **FR-43** Output parser tolerates fences/prose/trailing commas; sanitizes numbers, enums, percentages, array limits, cost draft items (`costModelDraft.costItems`), offer ideas, top areas, KPIs, experiments, and plan.
- **FR-44** Report merge uses AI narrative when present, otherwise local engine; final economics always computed deterministically; AI cost draft merges over template draft (fixed costs/units merged fieldwise).
- **FR-45** Price guardrail: AI price below direct cost when user gave no target is replaced with baseline benchmark price plus warning; user target price is honored with warnings when thin.
- **FR-46** AI area picks must match candidate rows (loose punctuation/case/substring); invalid names dropped with warning; engine ranking stays authoritative.
- **FR-47** Opportunity score = 0.40 × trend score + 0.35 × top location score + 0.25 × clamp(gross margin × 1.6); engine is `hybrid` when AI succeeded else `local`.

### 6.6 Persistence, API, and UI

- **FR-50** `POST /api/analyze` runs synchronously and returns `{ report }`; saves summary/report.
- **FR-51** `POST /api/analyze/stream` emits SSE `progress` events for stages `signals`, `location`, `ai`, `calc`, `finalize`, then a `report` event or `error` event.
- **FR-52** `GET /api/reports` returns summaries; `GET /api/reports/:id` returns full report (404 JSON otherwise); `DELETE /api/reports/:id` deletes one; `DELETE /api/reports` clears all.
- **FR-53** `GET /api/health` returns app name/version/time; `GET /api/config` returns app metadata, providers, env status, 9 categories, 6 sources, labels, examples, offline flag; `GET /api/sources` returns registry/labels.
- **FR-54** `POST /api/ai/test` tests a provider connection; `POST /api/scrape` returns scrape result/error code with safe URL guard.
- **FR-55** Origin guard allows no-origin requests and localhost origins only; sets CORS headers for allowed origins.
- **FR-56** SQLite `reports` summary columns include `location`, `direct_cost_per_unit`, `top_area`, `top_area_score`; migrations `0000_init` + `0001_business_agnostic`.
- **FR-57** UI includes minimal Home (idea form + optional recent reports), spinner-only Analysis Progress, Report (minimal header, summary strip, 7 tabs), History, Sources, and Settings drawer; report tab persisted in `?tab=`. Loading/splash screens show only a spinner and one text line; empty/error states use local Pixabay illustrations; alerts and privacy notes align icons and copy vertically centered.
- **FR-58** Report tabs: Overview, Trends, Buyers, Pricing & costs, Locations, Action plan, Sources. All interactive inputs/selects/lists use Material UI components, not native HTML controls.
- **FR-59** JSON export includes app/version/time/brief/report and live edited calculator when modified; filenames `marketpilot-<slug>-<date>.json`; print styles hide navigation/tabs/actions.
- **FR-60** Responsive UI works at 320–1920 px with no page-level horizontal overflow; tables scroll inside containers; no custom CSS.

## 7. Data model (shared types)

| Type                  | Key fields                                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IdeaBrief`           | `idea`, `categoryId`, `location`, `regionCode`, `budget`, `targetPrice?`, `channels[]`, `notes?`, `manualSignals?`, `areas?`                                                                                                                                              |
| `CostItem`            | `id`, `name`, `qtyPerUnit`, `unit`, `packPrice`, `packSize`, `packUnit`                                                                                                                                                                                                   |
| `CostModelInput`      | `costItems[]`, packaging/labor/utility/overhead per unit, `wastagePct`, `platformFeePct`, `otherVariablePct`, `fixedCostsMonthly`, `sellingPrice`, `targetMarginPct`, `unitsPerDay`, `operatingDaysPerMonth`                                                              |
| `CostModelDraft`      | editable template/AI draft with optional fixed costs, units, margin, notes, assumptions                                                                                                                                                                                   |
| `EconomicsResult`     | variable/wastage/direct/fee/total costs per unit, profit/margin metrics, target prices, break-even, `costBreakdown[]`, `priceLadder[]`, `scenarios[]`, `warnings[]`, `isValid`                                                                                            |
| `LocationObservation` | `source: 'osm'\|'baseline'`, `activityCount?`, `transitCount?`, `displayName?`, `latitude?`, `longitude?`, `note?`                                                                                                                                                        |
| `AreaScore`           | `id`, `name`, `rank`, `score`, `tier`, `components{marketActivity,competition,access,audienceFit}`, `raw`, `strengths[]`, `watchouts[]`, `rationale`                                                                                                                      |
| `LocationResult`      | `location`, `focusLabel`, `weights`, `rows[]`, `top[]`, `dataNotes[]`, `osmStatus`, `generatedAt`, optional `aiStrategyNote`, `channelFit`, `aiPicks`                                                                                                                     |
| `ResearchBundle`      | `generatedAt`, `queryTerms[]`, `regionCode`, `signals[]`, `trendKeywords[]`, `sourceStats[]`, `trendsStatus`, `locationObservations?`, `momentum`, `topKeywords[]`, `notes[]`                                                                                             |
| `AnalysisReport`      | `id`, `createdAt`, `brief`, `engine`, `ai`, `executiveSummary`, `scores`, `trend`, `buyers`, `positioning`, `pricing`, `economics`, `location`, `financialNotes`, `validation`, `sourceInsights`, `confidence`, `dataGaps`, `research`, `sourcesUsed`, `warnings`, `meta` |
| `ReportSummary`       | `id`, `createdAt`, `idea`, `categoryId`, `categoryLabel`, `location`, `budget`, `engine`, `aiStatus`, provider/model, `overallScore`, `overallLabel`, `recommendedPrice`, `directCostPerUnit`, `grossMarginPct`, `baseMonthlyProfit`, `topArea`, `topAreaScore`           |

## 8. API summary

| Method | Path                  | Purpose                                                                    |
| ------ | --------------------- | -------------------------------------------------------------------------- |
| GET    | `/api/health`         | Health/name/version                                                        |
| GET    | `/api/config`         | App config, providers, env status, 9 templates, sources, examples, offline |
| GET    | `/api/sources`        | Source registry and category labels                                        |
| POST   | `/api/analyze`        | Run analysis and save report                                               |
| POST   | `/api/analyze/stream` | Streaming analysis with SSE progress/report                                |
| GET    | `/api/reports`        | List report summaries (30 latest)                                          |
| GET    | `/api/reports/:id`    | Get full report                                                            |
| DELETE | `/api/reports/:id`    | Delete report                                                              |
| DELETE | `/api/reports`        | Clear all reports                                                          |
| POST   | `/api/ai/test`        | Test AI provider connection                                                |
| POST   | `/api/scrape`         | Polite article scraping for manual signals                                 |

## 9. Non-functional requirements

- **Local-first:** data stays in local SQLite; no telemetry; no server-side key storage.
- **AI-agnostic:** no AI key required; all supported protocols degrade to local fallback.
- **Performance:** parallel research with SQLite caching; pure memoized economics recompute; single Bun process.
- **Accessibility/usability:** clear labels, keyboard-focusable controls, concise English copy, warnings before destructive actions (confirm clear all).
- **Responsive design:** desktop sidebar + mobile drawer; MUI theme + `sx` only; verified 320–1920 px.
- **Maintainability:** modular monolith with DDD-style layers, strict TypeScript unused checks, `~/` alias only, zero relative imports, generated migrations, 80+ automated tests.

## 10. Testing and acceptance

| Test file                 | Focus                                                                                                                                                                                                                                                     |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/economics.test.ts` | Unit conversion, cost item cost, direct cost/margins/fees/ladder/break-even/scenarios, warnings, sanitization, builder defaults, margin score, template baseline sanity                                                                                   |
| `tests/location.test.ts`  | Candidate area defaults/dedup, observation lookup, channel weights/budget modifier, neutral baseline, live OSM components/ranking, single-location briefs                                                                                                 |
| `tests/research.test.ts`  | RSS/Atom parsing, region-aware Google News/Trends URLs, Overpass query/counts, geocoding/observation fallback, robots/URL safety/article extraction, source registry, query profile/relevance, live mocked pipeline, offline mode, SQLite fetcher caching |
| `tests/llm.test.ts`       | Provider presets/URLs/env resolution, protocol request builders, response parsing/error mapping, mock server flows, retries/timeouts, connection test, JSON extraction and output sanitization                                                            |
| `tests/analysis.test.ts`  | Brief normalization, area matching, complete offline local report invariants, target price handling, manual signals, SSE progress order, mock AI merge/guardrails/fallbacks                                                                               |
| `tests/db.test.ts`        | Report upsert/list/get/delete/clear/summary, cache get/set/prune, metadata                                                                                                                                                                                |
| `tests/api.test.ts`       | Health/config/sources, origin guard/CORS, TypeBox validation, analyze + history CRUD, SSE stream/persistence, AI test, scrape guard                                                                                                                       |

Quality gates: `bun run format:check`, `bun run typecheck`, `bun test`, `bun run build`, and responsive browser QA.

## 11. Roadmap

- Optional richer location observations (more OSM tag groups, custom radii, multiple sampled points per area) while keeping neutral fallback.
- More business templates and optional user-defined templates.
- CSV/Excel cost-model import/export and direct PDF generation.
- Optional public data providers and official statistics connectors where terms allow.
- Side-by-side comparison of ideas/locations and primary-research capture forms.
