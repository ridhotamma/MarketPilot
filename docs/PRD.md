# PRD — MarketPilot

**Local-first, AI-agnostic business research copilot for food & beverage founders in Bandung, West Java.** One idea in → target buyers, pricing, COGS and margin, strategic districts across Bandung City, and a 30-day action plan — built from free data sources.

| Field            | Value                                                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document version | 1.2                                                                                                                                                               |
| Date             | 2026-12-16                                                                                                                                                        |
| Status           | MVP v0.2 implemented and tested (modular structure + minimal dashboard MUI redesign + React Query)                                                                |
| Product name     | MarketPilot                                                                                                                                                       |
| Target market    | Aspiring food & beverage founders and small businesses in Bandung City, West Java, Indonesia                                                                      |
| Language         | UI, reports, API, code, tests, and docs: English (local proper nouns retained)                                                                                    |
| Runtime          | Bun ≥ 1.4 — single process for API and frontend                                                                                                                   |
| Backend          | Modular monolith (DDD bounded contexts: platform, reports, analysis, ai, research) · Elysia + TypeBox validation + `bun:sqlite`                                   |
| Frontend         | React 19 + TypeScript + Material UI v9 + Emotion + TanStack React Query v5 + Zustand + nuqs (no custom CSS)                                                       |
| Import alias     | `~/*` → `./src/*`                                                                                                                                                 |
| Data             | Free sources only: RSS, Google News RSS, Google Trends, OpenStreetMap/Overpass, BPS Bandung City, manual signals                                                  |
| AI               | Optional, provider-agnostic: OpenAI, Anthropic, Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, custom OpenAI-compatible |
| Persistence      | SQLite (`reports`, `http_cache`, `app_meta`) + browser storage for AI settings                                                                                    |
| Repository       | `~/Desktop/kerjaan/marketpilot`                                                                                                                                   |

---

## 1. Summary

MarketPilot is a research copilot for local business founders. A user writes one business idea (for example “Sell smashed fried chicken with garlic chili oil and jumbo portions”), chooses sales channels, a starting budget, and an optional target price. In seconds to two minutes, MarketPilot returns a structured, editable report answering five questions before money is committed:

1. **Is there market momentum?** — news signals, Google Trends, and other evidence relevant to the idea.
2. **Who will buy?** — buyer personas, needs, buying triggers, price sensitivity, sales channels, and market-size context.
3. **What should I charge and what does it cost?** — an interactive COGS calculator with ingredient unit conversion, packaging, labor, utilities, overhead, wastage, platform fees, fixed costs, break-even, profit scenarios, and a price ladder.
4. **Where should I sell?** — all 30 Bandung City districts scored on official BPS 2024 population and growth plus buyer-segment fit, commercial traffic, competition, rent affordability, access, and delivery readiness, with micro-locations and watch-outs.
5. **What should I do next?** — low-cost validation experiments, a 30-day plan, KPIs, assumptions, and risks.

Two principles anchor the product:

- **Grounded, not fortune-telling.** AI does not invent numbers or sources. It receives research signals and deterministic engine results, then writes analysis around them. COGS, pricing, break-even, and location scores are always computed by auditable code the user can edit.
- **Provider-agnostic and local-first.** Users can bring any LLM (including free local models) or no LLM at all. Without an API key, MarketPilot still produces the full report using its built-in local engine. API keys are never stored on the server.

---

## 2. Problem & Opportunity

### 2.1 Problem

Aspiring food business owners in Bandung face five linked questions that are usually answered by guesswork:

1. **Fragmented market research.** Food news lives across dozens of outlets; trends sit in Google Trends and social media; population data sits with BPS; competitors sit on maps. Combining them takes hours and analytical skill.
2. **Pricing by gut feeling.** Many founders never calculate full COGS: wastage, packaging, delivery commissions (15–25%), labor, and fixed costs. Prices end up too low or margins too thin.
3. **Wrong location, wrong segment.** A populous district may still be a poor fit because rent is high, competition is dense, or the local buyer profile does not match the product’s price.
4. **Generic AI advice.** General chatbots give generic advice without local data, verifiable numbers, or a consistent cost model.
5. **Paid tools.** Market-research databases, map APIs, news APIs, and AI subscriptions are out of reach for businesses with IDR 5–15 million in starting capital.

### 2.2 Opportunity

- Free public data is rich enough for directional research: BPS Bandung City publishes district-level population data; credible media publish RSS feeds; Google News RSS and Google Trends RSS are open; OpenStreetMap provides food & drink POIs; and LLMs are available through free tiers or local runtimes.
- No Indonesian-market tool combines **signal research + COGS calculator + 30-district location scoring + action plan** in one flow, with swap-able AI and a full local fallback.
- The need is growing as ingredient prices and platform commissions rise while many new businesses start with small budgets.

---

## 3. Goals, Success Metrics, Non-goals

### 3.1 Product goals

| #   | Goal                                                       | How we know (v0.2)                                                                                                                                                                                                     |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Answer the five core questions before capital is committed | Every report includes trends, personas, pricing/COGS/margin, a 30-district ranking, and an action plan                                                                                                                 |
| G2  | Every money figure is traceable and editable               | All calculator inputs are editable; COGS, margin, break-even, and scenarios recompute live in the browser                                                                                                              |
| G3  | AI is useful but never required                            | Missing key or provider failure → complete report via `ai.status = local` or `local-fallback`                                                                                                                          |
| G4  | Provider-agnostic                                          | 13 provider presets across 3 protocols (OpenAI-compatible, Anthropic Messages, Gemini generateContent)                                                                                                                 |
| G5  | Free data only                                             | No paid APIs or subscriptions; full source registry shown in the app                                                                                                                                                   |
| G6  | Local-first and secure                                     | Single local Bun process; non-local origins rejected; keys not stored server-side; robots-aware scraper with SSRF guard                                                                                                |
| G7  | Clear for non-technical users                              | English UI, one form → one report with 7 URL-addressable tabs, example ideas, mobile-friendly MUI layout                                                                                                               |
| G8  | Clean, maintainable engineering                            | Single Bun runtime, Elysia + TypeBox validation, SQLite repositories, split shared/server/web modules, `~/` alias, React Query server state, Zustand only for settings/UI/progress, nuqs URL state, 80 automated tests |

### 3.2 Launch success criteria (4-week dogfood)

| Metric                                           | Target                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------- |
| Time to first report (local mode, live research) | ≤ 10 seconds on a normal connection                                       |
| Time to first report (AI mode)                   | ≤ 90 seconds with a fast provider; hard timeout 120 seconds               |
| Report success when the AI provider fails        | 100% (local fallback, no crash)                                           |
| Calculator arithmetic accuracy                   | 100% tests pass for COGS, margins, break-even, scenarios, unit conversion |
| Official data coverage                           | 30/30 Bandung City districts, 2024 population total 2,528,163 (BPS)       |
| Usability                                        | ≥ 5 target users understand the score and pricing without help (≥ 80%)    |
| Ethical scraping complaints                      | 0                                                                         |

### 3.3 Non-goals (v0.2)

- Not a replacement for primary market research (customer surveys and real taste tests are still needed).
- Not financial, legal, tax, or licensing advice.
- No ordering, POS, accounting, or inventory features.
- No automatic scraping of TikTok, Instagram, X, or Google Maps (login walls / terms). Findings from those platforms are entered as manual signals.
- No mass scraping, paywall bypass, CAPTCHA solving, or proxy rotation.
- No multi-user accounts, cloud sync, or billing.
- No cities other than Bandung City in v0.2.

---

## 4. Personas

### 4.1 Primary — “Rina”, aspiring food stall owner (28–38, Bandung)

- Office worker or homemaker planning a side food business with IDR 5–20 million in capital.
- Has a family recipe (smashed fried chicken, seblak, fried rice) but is unsure about pricing, location, and whether the idea has demand.
- Unfamiliar with COGS/break-even; previous attempts with paper or spreadsheets failed because delivery commissions and hidden costs were missed.
- **Needs:** plain language, concrete IDR amounts, clear locations, and a cheap first step.

### 4.2 Secondary — “Dimas”, young cafe/food shop owner (24–34)

- Already runs a small business or opened 3–6 months ago; wants to expand the menu or location or improve margins.
- Comfortable with technology; has an OpenAI/Gemini key or wants to run Ollama locally.
- **Needs:** deeper analysis, price benchmarks, profit scenarios, and fast idea comparisons.

### 4.3 Tertiary — “Sari”, SME mentor or local consultant

- Works at a cooperative office, incubator, or community organization supporting many small businesses.
- **Needs:** structured reports that can be exported/printed, verifiable sources, and transparent methodology.

### 4.4 Anti-persona

- Users seeking guaranteed profit or investment advice.
- Users wanting to scrape social media at scale.

---

## 5. User Stories

| ID    | As a                    | I want to                                                                                                     | So that                                     | Priority |
| ----- | ----------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------- |
| US-01 | Aspiring founder        | describe my idea in plain language and choose sales channels                                                  | I don't fill a complicated form             | Must     |
| US-02 | User without an API key | still get a complete report without configuring AI                                                            | I can try it immediately                    | Must     |
| US-03 | Technical user          | pick an AI provider (OpenAI/Gemini/Claude/Ollama/etc.) and test the connection                                | I use the account or model I already have   | Must     |
| US-04 | User                    | see the news/trend signals behind the analysis and open the original sources                                  | I can judge credibility myself              | Must     |
| US-05 | User                    | see buyer personas, needs, and sales channels                                                                 | I know who to target and how to reach them  | Must     |
| US-06 | User                    | edit ingredient prices, packaging, fees, or selling price and see COGS, margin, break-even, and profit update | I can test my own scenarios                 | Must     |
| US-07 | User                    | see all 30 districts ranked with reasons and component details                                                | I can compare locations objectively         | Must     |
| US-08 | User                    | read a 30-day action plan and cheap validation experiments                                                    | I know the first concrete step              | Must     |
| US-09 | User                    | add links or text from social media or field notes as manual signals                                          | I can include data that cannot be scraped   | Should   |
| US-10 | User                    | export the report as JSON or print it as PDF                                                                  | I can share it with partners                | Should   |
| US-11 | User                    | reopen saved reports from the local database                                                                  | I can compare ideas over time               | Should   |
| US-12 | User                    | refresh or share a link to a specific report tab                                                              | I can bookmark the pricing or location view | Should   |
| US-13 | User                    | still receive a report when AI fails and retry with AI                                                        | I don't lose the result                     | Must     |
| US-14 | User                    | see a disclaimer that estimates are not guarantees                                                            | I decide carefully                          | Must     |

---

## 6. Scope & Releases

### 6.1 MVP v0.2 (implemented)

- **Runtime & stack:** Bun single process (dev HTML bundler + prod static), Elysia, TypeBox schemas grouped by area, SQLite via Drizzle ORM + `bun:sqlite` repositories with versioned migrations, React 19, Material UI v9, TanStack React Query for server state, Zustand for client/UI/progress state, nuqs, `~/` alias, English everywhere.
- **Idea intake:** idea text, category (auto or 11 options), city (Bandung City), sales channels, budget, optional target price, notes, up to 3 manual signals, force-refresh switch.
- **Research engine:** 6 direct RSS feeds, 4 Google News RSS queries, Google Trends RSS, Overpass OSM (4 mirrors), Reddit JSON, robots-aware article scraper, SQLite HTTP cache.
- **AI layer:** 13 presets + auto mode, 3 protocol adapters, parameter retries, typed error mapping, connection test, resilient JSON extraction + sanitizer, grounded English prompt, merge with local fallback, citation validation.
- **Deterministic engines:** COGS/pricing/break-even/scenarios/price ladder; 30-district location scoring with 8 components and adaptive weights; opportunity score; local narrative engine; experiments; 30-day plan; KPIs.
- **Persistence:** SQLite reports history (SQL CRUD), HTTP cache, app metadata. Browser storage only for AI settings and session key.
- **UI:** Minimal Material UI dashboard (no custom CSS): fixed desktop sidebar + compact mobile topbar/drawer, cool-grey dashboard canvas with flat white cards, single sky-blue accent, concise typography (Figtree + Lato), compact pill buttons. Dashboard home with idea form + snapshot/included/recent reports, SSE progress, report page with compact header + live score summary + 7 flat tabs, URL-addressable tab state (nuqs), interactive COGS editor split into modular cards/tables, district explorer split into cards/table/detail/methodology, AI settings drawer, history card grid with query mutations, sources page, JSON export, print/PDF via sx, snackbar toasts.
- **Quality:** 80 tests across 7 files, strict typecheck, production build, headless browser QA on desktop and mobile.

### 6.2 Next (v0.3+)

- Expand to other West Java cities/regencies (Cimahi, Bandung Barat, Bogor, Depok, Bekasi) using BPS datasets.
- Non-food categories (services, retail) and finer food sub-categories.
- Import/export COGS templates (CSV/Excel) and direct PDF generation.
- User-adjustable location weights in the UI.
- Automatic model discovery from provider `/models` endpoints.
- PWA / offline-first mode.
- Semi-automatic ingredient price checks from public catalogs where terms allow.

### 6.3 Out of scope

See §3.3.

---

## 7. End-to-End Flow

```text
[Home: idea form]  brief
   │
   ▼
POST /api/analyze/stream  ── Elysia TypeBox validation → SSE progress ──► [Progress view: 5 stages]
   │
   ├─ 1. signals   runResearch() → RSS, Google News, Trends, OSM, Reddit, manual
   │                → normalize, dedupe, filter noise, relevance score, momentum, sourceStats
   ├─ 2. location  calculateLocationScores() → 30 districts, weights by channel × budget, OSM blending
   ├─ 3. ai        resolveProvider(settings, env)
   │                ├─ AI available → prompt → generateJson → parseAiAnalysis
   │                ├─ no key (auto) → local engine
   │                └─ failure/timeout/invalid JSON → local engine + ai.error
   ├─ 4. calc      merge COGS draft (AI/base) → buildCogsInput → computeCogs → merge pricing & scores
   └─ 5. finalize  validate district names, filter citations, build AnalysisReport → save to SQLite
   ▼
[ReportPage 7 tabs]  ── live calculator edits in browser (computeCogs) ──►  JSON export / print
   │
   └─ navigation: /reports/:id?tab=overview|trends|buyers|pricing|locations|action|sources
```

Key behaviors:

- **Progressive feedback** via Server-Sent Events (`progress` → `report` | `error`), heartbeat every 15 seconds, and **Cancel** (AbortController).
- **AI failure isolation:** provider failures never fail the report.
- **Live calculator:** edits are computed entirely in the browser with the shared pure `computeCogs`; the score hero and Overview reflect edits immediately; Reset restores the original recommendation.
- **Export JSON** includes `brief`, `report`, and — when edited — `liveCalculator: { input, result }`.

---

## 8. Functional Requirements

Priority: **M** must, **S** should, **C** could. All M/S requirements below are implemented in v0.2.

### 8.1 Brief intake, validation, and sanitation

| ID    | Requirement                                                                                                                                          | Acceptance criteria                                                                                                                               | P   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| FR-01 | Elysia validates the request with TypeBox schemas; invalid payloads return 422 with structured details; unknown fields are stripped before handlers. | `POST /api/analyze` with `{idea: "x"}` → 422 `validation_error`; extra `unexpected` field ignored and absent from the stored brief.               | M   |
| FR-02 | Form accepts idea text 3–400 characters; category auto-detects from keywords or is chosen manually.                                                  | “Sell creamy seblak…” → category `spicy-snacks`; input shorter than 3 characters rejected with a clear message.                                   | M   |
| FR-03 | Sales channels are multi-select: dine-in, takeaway, delivery, catering; at least one required.                                                       | Client validates non-empty; server defaults to takeaway + delivery + dine-in when empty.                                                          | M   |
| FR-04 | Starting budget (default IDR 15M) and optional target price.                                                                                         | Negative/NaN normalized; target price 0/empty means automatic.                                                                                    | M   |
| FR-05 | Only Bandung City is supported; other cities are rejected clearly.                                                                                   | `normalizeBrief({ city: 'Surabaya' })` throws `InputError`; API returns 400; UI lists only Bandung City with “More West Java cities coming soon.” | M   |
| FR-06 | Advanced options: notes (≤800 chars) and up to 3 manual signals (URL and/or text).                                                                   | Non-http(s) URLs dropped; text/URL truncated; manual signals enter research as `type: 'manual'`.                                                  | S   |
| FR-07 | “Force fresh research data” switch bypasses cache.                                                                                                   | `refresh: true` propagates to all research fetches.                                                                                               | S   |

### 8.2 Research engine

| ID    | Requirement                                                                                                                                                                                                                                                   | Acceptance criteria                                                                                                            | P   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --- |
| FR-10 | Direct RSS from six sources: detikFood, CNN Indonesia, Tribun Jabar, Hipwee, GNFI, Katadata (timeout 10s, cached 15 min in SQLite).                                                                                                                           | One failing feed never fails research; status `error`/`empty` recorded in `sourceStats`.                                       | M   |
| FR-11 | Up to 4 Google News RSS queries (idea + city, category + city food scene, category + SME/trends, category trends Indonesia), 100 items per query, top 10 relevant kept per query.                                                                             | Queries deduplicated and URL-encoded (`hl=id&gl=ID&ceid=ID:id`); cache 15 min.                                                 | M   |
| FR-12 | News relevance scoring: idea tokens (weight 3), category keywords (1.8, phrases 2.4), synonyms (0.9–1.1); at least one strong keyword must appear in the **title**; snippet weighs 30%; crime/accident/fire/clickbait noise dropped (Indonesian and English). | Tests: relevant title accepted; crime story mentioning the dish rejected; weak title mentioning only “food” rejected.          | M   |
| FR-13 | Google Trends RSS (`geo=ID`); trends matched to idea/category; general trends kept as context (max 12).                                                                                                                                                       | `trendKeywords` have `matched`; matched count feeds momentum.                                                                  | M   |
| FR-14 | Overpass API (OSM) with 4 mirrors raced in parallel, 7s timeout per mirror, SQLite cache 24h only for responses with ≥ 30 POIs; POIs mapped to nearest district centroid (≤ 5 km).                                                                            | Total POIs < 30 or all mirrors fail → editorial baseline fallback; failure marker in `app_meta` skips Overpass for 45 minutes. | S   |
| FR-15 | Reddit public JSON for `r/indonesia` and `r/bandung` (best effort, 6s timeout) with the same relevance filter.                                                                                                                                                | 403/timeout → status `error`; research continues.                                                                              | C   |
| FR-16 | Manual signals: URLs are scraped for title/description/paragraphs with robots.txt respected; failures keep the link as a manual signal with an explanation.                                                                                                   | Text-only manual signals always become signals with relevance ≥ 0.55; local/private URLs rejected.                             | S   |
| FR-17 | Deduplicate by normalized title; drop items older than 900 days when ≥ 12 fresher signals exist; sort by relevance × 10 + recency; cap at 40 signals; assign IDs `s1..sN`.                                                                                    | No duplicate titles; AI citations use these IDs.                                                                               | M   |
| FR-18 | Research momentum 0–100 = 25 + min(25, recent30d×2.2) + min(20, sources×2.2) + min(18, matchedTrends×6) + min(12, highRelevance×2).                                                                                                                           | Shown in Trends and Sources tabs; offline test yields 25.                                                                      | S   |
| FR-19 | All source statuses (ok/empty/error/skipped + note) reported in UI; offline mode (`MARKETPILOT_OFFLINE=1`) skips all network calls.                                                                                                                           | `sourcesUsed` contains 29 sources with status; offline tests make zero fetches.                                                | M   |

### 8.3 AI analysis layer

| ID    | Requirement                                                                                                                                                                                                                           | Acceptance criteria                                                                                                                | P   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --- |
| FR-20 | Registry of 12 providers + auto mode: OpenAI, Anthropic, Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, Custom.                                                                             | `PROVIDER_PRESETS` includes all; each preset has protocol, base URL, default model + suggestions, env keys, description, key link. | M   |
| FR-21 | Three protocol adapters: OpenAI Chat Completions, Anthropic Messages, Gemini generateContent with correct headers, bodies, and normalized URLs.                                                                                       | Unit tests verify request builders and a mock HTTP server for all three protocols.                                                 | M   |
| FR-22 | Resolution order: UI settings override env; auto picks the first configured env key in documented order; no env key → local mode; explicit provider without key → `LlmError('no_key')`.                                               | `resolveProvider` tests cover auto order, env fallback, overrides, local/custom.                                                   | M   |
| FR-23 | Automatic parameter retry on 400/422 for rejected optional parameters: retry without `temperature`/JSON mode, then with `max_completion_tokens` for OpenAI-compatible protocols.                                                      | Mock test: initial `response_format` 400 followed by a successful retry (2 attempts).                                              | S   |
| FR-24 | Structured error codes: `no_key, auth, rate_limit, quota, not_found, network, timeout, bad_response, config, validation` with actionable English messages.                                                                            | Tests cover 401/403, 429 rate limit vs quota, 402, 404, 400, 5xx.                                                                  | M   |
| FR-25 | Grounded prompt: system + brief, category benchmark, official Bandung data, up to 28 signals, trends, top-10 location scores, baseline COGS draft, and full JSON schema.                                                              | Integration test verifies prompt contains every grounding section; all output content is English.                                  | M   |
| FR-26 | Resilient parsing: JSON extracted from code fences/prose/trailing commas; hand-written sanitizer coerces numbers, clamps percentages, drops invalid ingredients, limits arrays, validates enums.                                      | Messy JSON test yields clean object; non-JSON → `LlmError('validation')`.                                                          | M   |
| FR-27 | Report merge: narrative sections use AI when present and valid, else local fallback; AI COGS draft used only with ≥ 2 valid ingredients; final numbers always recomputed by `computeCogs`.                                            | Mock test verifies narrative merge, COGS draft, and deterministic formulas.                                                        | M   |
| FR-28 | Price guardrail: AI price below direct COGS (without a user target price) is replaced by a safe benchmark price + warning; user target price is always honored, with warnings for thin margins.                                       | Lowball mock → price IDR 24,000 + warning; target 5,000 → kept + “below direct COGS” warning.                                      | M   |
| FR-29 | District guardrail: AI district picks accepted only if they match one of the 30 official districts (tolerates spacing, “Kecamatan” prefix, “Bandung” suffix); invalid names dropped + warning; numeric ranking stays with the engine. | “Kecamatan Coblong, Bandung” matched; “Kecamatan Fiktif” dropped + warning.                                                        | M   |
| FR-30 | Total fallback: provider failure (network/500/auth/bad JSON/missing key) → complete local report with `ai.status = 'local-fallback'`, `ai.error`, and **Retry with AI** button.                                                       | Four fallback tests; UI shows error banner and retry action.                                                                       | M   |
| FR-31 | Connection test endpoint (`POST /api/ai/test`) sends one tiny request and returns `ok`, provider, model, latency, or error.                                                                                                           | Mock success and auth failure; UI displays result in drawer.                                                                       | S   |
| FR-32 | AI settings in browser: provider groups (cloud/local/other), API key with show/hide, model (suggestions datalist), base URL, remember-in-browser or session-only key; keys never stored server-side.                                  | Browser test: switching provider fills default model/base URL; settings persisted appropriately.                                   | M   |

### 8.4 COGS, pricing & financial projection

| ID    | Requirement                                                                                                                                                                                                                                                            | Acceptance criteria                                                                                              | P   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --- |
| FR-40 | Unit conversion: mass (mg/g/ons/kg), volume (ml/liter/cc), count (pcs, piece, portion, sheet, pack, set, box, slice, etc.); mismatched units fall back with a per-row warning.                                                                                         | Unit tests for all cases; template test confirms no unit warnings in category drafts.                            | M   |
| FR-41 | Direct COGS per portion = Σ ingredient cost + wastage% × Σ ingredient cost + packaging + labor + utilities + overhead.                                                                                                                                                 | Exact test: 1,000 + 100 + 500 + 400 + 200 + 100 = 2,300.                                                         | M   |
| FR-42 | Gross margin = (price − COGS)/price; fees = (platformFee% + otherVariable%) × price; net profit/portion = price − COGS − fees; food cost% = ingredients/price.                                                                                                         | Exact test (price 5,000, fee 12% → gross 54%, net 42%).                                                          | M   |
| FR-43 | Target-margin price = COGS ÷ (1 − fee% − target margin%); price ladder at target−10 / target / target+10 (clipped 5–88%); rounded up to IDR 500 below IDR 50K and IDR 1,000 above.                                                                                     | Test: 2,300 ÷ 0.53 = 4,339.62 → IDR 4,500; ladder margins [25, 35, 45].                                          | M   |
| FR-44 | Break-even units = monthly fixed costs ÷ contribution margin per portion (price × (1−fee%) − COGS); break-even/day = break-even ÷ operating days; break-even revenue = break-even units × price; `null` when contribution ≤ 0.                                         | Exact test; warning when contribution ≤ 0.                                                                       | M   |
| FR-45 | Three scenarios (conservative, realistic, optimistic): units/month, revenue, total COGS, fees, monthly/yearly net profit, net margin.                                                                                                                                  | Test verifies arithmetic identities and yearly = monthly × 12.                                                   | M   |
| FR-46 | Automatic warnings: no ingredients, zero cost, zero price, price < COGS, net profit ≤ 0, contribution ≤ 0, wastage > 12%, fees > 30%, target margin < 15%, impossible margin+fee combination, unit mismatch, pack size ≤ 0.                                            | Unit tests + browser test (changing a unit to liter shows warnings).                                             | M   |
| FR-47 | Interactive calculator in Pricing & COGS tab: edit ingredients (add/remove/rename/units/packs), other costs, fixed costs, volume, price, target margin; live metrics, scenario table, bar chart, break-even, price ladder, market band chart, edited badge, and Reset. | Browser test: edit price 24,000 → 26,000 updates metrics, break-even, profit, hero score; Reset restores 24,000. | M   |
| FR-48 | Numeric inputs display thousands separators when not focused and accept plain numeric/decimal typing with clamping.                                                                                                                                                    | Browser test: type 26000 → blur → “26,000”.                                                                      | S   |
| FR-49 | Ingredient table fits desktop width and scrolls horizontally inside its card on mobile without widening the page.                                                                                                                                                      | Headless checks: desktop table width ≤ container; mobile document scrollWidth = 390.                             | S   |

### 8.5 Location scoring

| ID    | Requirement                                                                                                                                                                                                                                                            | Acceptance criteria                                                                                | P   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --- |
| FR-50 | Dataset of all 30 Bandung City districts: BPS code, name, 2024 population, 2020–2024 growth, coordinates, character, hotspots, four segment scores, five editorial indices, notes.                                                                                     | Population total = 2,528,163; 30 unique IDs; dataset test.                                         | M   |
| FR-51 | Eight 0–100 components: population (log-normalized), growth (20–100), audience (weighted segment affinity), traffic = commercialIndex, competition = 100 − effective density, rentAffordability = 100 − rentIndex, access, delivery.                                   | Every component visible in UI; tests verify audience and competition direction.                    | M   |
| FR-52 | Channel weights (dine-in, takeaway, delivery, catering table in §11.4); multi-channel averages; budget modifier on rent weight (< IDR 15M ×1.6, 15–40M ×1.15, ≥ 75M ×0.7); normalized to 1.                                                                            | Weight sum ≈ 1; lower budget increases rent weight; delivery increases population/delivery weight. | M   |
| FR-53 | Tiers: top 3 are **Top priority**; remaining score ≥ 68 top priority, ≥ 58 strong candidate, ≥ 50 worth considering, else secondary.                                                                                                                                   | Tests: 30 sorted rows, top 3 always Top priority.                                                  | S   |
| FR-54 | OSM blending: when live POIs ≥ 30, effective density = 30% baseline + 70% relative OSM score; live status displayed.                                                                                                                                                   | Synthetic test: 120 POIs in Coblong raises density and lowers competition; status live.            | S   |
| FR-55 | UI: location strategy, top-3 cards (engine rationale, AI notes when present, micro-locations, watch-outs), extra AI picks, full 30-district ranking table, detail panel with 8 components + weights + contribution, hotspots, strengths, risks, methodology accordion. | Browser test: clicking row 5 changes the detail panel to Cibeunying Kidul.                         | M   |

### 8.6 Buyers, positioning, action plan

| ID    | Requirement                                                                                                                                                                                                                                                      | Acceptance criteria                                                                          | P   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --- |
| FR-60 | Buyer personas (name, segment, age range, description, needs, buying triggers, price sensitivity, where to find, estimated share); primary persona highlighted; market-size note cites BPS 2024 and explicit volume scenarios as illustrations, not market size. | 3 fallback personas per category; AI can replace (max 5); UI persona cards + primary banner. | M   |
| FR-61 | Positioning: value proposition, differentiators, menu ideas (name, description, price, role), branding ideas, fit for four sales channels.                                                                                                                       | Category template fallback; AI merge; complete UI.                                           | M   |
| FR-62 | Action plan: 3–5 validation experiments (hypothesis, method, cost, duration, success criteria), 30-day plan with 4 weeks (focus, tasks, deliverable), KPIs, financial assumptions, financial risks, data gaps.                                                   | Fallback yields 4 experiments + 4 weeks; AI merge preserves shape.                           | M   |
| FR-63 | Opportunity score = 0.40 × trend + 0.35 × top location score + 0.25 × margin score (gross margin% × 1.6, clipped 0–100), with a qualitative label.                                                                                                               | Integration test recomputes the score and matches.                                           | M   |

### 8.7 UI, history, export, sources, routing

| ID    | Requirement                                                                                                                                                                                               | Acceptance criteria                                                                   | P   |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | --- |
| FR-70 | Home page explains the product, examples, features, steps, sources; form lives on one card.                                                                                                               | Desktop/mobile screenshots; example chip fills form; validation errors shown.         | M   |
| FR-71 | Progress view shows 5 stages with SSE status/detail, expected mode, progress bar, and Cancel.                                                                                                             | Browser test: submit → progress → report; Cancel returns to prefilled form.           | M   |
| FR-72 | Report page: actions (export JSON, print), local/fallback banners, score hero + live metrics, 7 sticky tabs.                                                                                              | Desktop & mobile: all tabs open without errors; no horizontal overflow at 390 px.     | M   |
| FR-73 | Report history stored in SQLite via API; list, open, delete one, clear all; empty/loading/error states.                                                                                                   | Browser test: history card appears, reopening loads the report; API tests cover CRUD. | M   |
| FR-74 | Export JSON includes version, exported time, brief, report, and liveCalculator when edited. Print styles hide navigation/tabs/actions.                                                                    | Download filename `marketpilot-<slug>-<date>.json`; print styles verified in CSS.     | S   |
| FR-75 | Sources page (`/sources`): registry of 29 sources grouped by category with credibility badges, access method, notes; 30-district table; ground rules. Sources tab shows per-run statuses and all signals. | Browser test: source cards rendered; report Sources tab lists statuses.               | M   |
| FR-76 | Toast notifications for success/info/warning/error, auto-dismiss, manual close.                                                                                                                           | Shown for settings saved, deletes, errors.                                            | S   |
| FR-77 | English routes with deep links: `/`, `/reports/:id?tab=…`, `/history`, `/sources`; report tab persisted in URL via nuqs and survives refresh/back-forward.                                                | Browser test: clicking tabs updates `?tab=`; opening deep link loads the correct tab. | M   |

---

## 9. Data Sources & Research Rules

Full details: [`DATA-SOURCES.md`](DATA-SOURCES.md). Summary:

1. **Free and public only.** No paid APIs.
2. **Credibility labels** on every source: official, credible media, platform, community.
3. **Editorial estimates labeled explicitly.** Location indices and ingredient prices are planning estimates.
4. **Robots-aware scraping:** public http/https only, private/localhost blocked, robots.txt longest-match, no login/paywall/CAPTCHA bypass, timeouts and cache.
5. **Social media:** TikTok/Instagram/X/Google Maps are not scraped automatically; users paste links or text as manual signals (max 3).
6. **Cache (SQLite `http_cache`):** RSS/Google News 15 min, Trends 30 min, articles 60 min, robots 6 h, Overpass 24 h (valid responses only); Overpass failure marker 45 min in `app_meta`.

---

## 10. AI Provider-Agnostic Layer

### 10.1 Protocols

| Protocol    | Providers                                                                                       | Endpoint                                        | Auth                                                      | JSON mode                                  |
| ----------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------- | ------------------------------------------ |
| `openai`    | OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, Custom | `${base}/chat/completions`                      | `Authorization: Bearer <key>` (omitted for keyless local) | `response_format: { type: 'json_object' }` |
| `anthropic` | Anthropic Claude                                                                                | `${base}/v1/messages`                           | `x-api-key` + `anthropic-version: 2023-06-01`             | Instructed in system prompt                |
| `gemini`    | Google Gemini                                                                                   | `${base}/v1beta/models/{model}:generateContent` | `x-goog-api-key`                                          | `generationConfig.responseMimeType`        |

### 10.2 Resolution rules

- Sources: request settings → environment → preset defaults.
- `auto`: Gemini → OpenAI → Anthropic → OpenRouter → Groq → DeepSeek → Mistral → xAI → Together → Cerebras; no key → local engine (not an error).
- Explicit provider: UI key or env key; model from UI → env (`<PROVIDER>_MODEL`) → default; base URL from UI → local/custom env → default. Missing required key → `LlmError('no_key')` → local fallback + banner.
- Local providers (Ollama, LM Studio) require no key. Custom requires base URL and model (key optional).

### 10.3 Prompt & output contract

- **Input:** user brief; category benchmark (price band, menus, differentiators, default personas); official Bandung data; up to 28 signals (ID, source, title, snippet ≤ 260 chars, date, URL, relevance); Google Trends + top keywords; top-10 location scores with weights and notes; baseline COGS draft; full JSON schema.
- **System rules:** JSON only, no markdown; English; only facts from supplied data; no invented URLs or statistics; cite only existing signal IDs; district names must come from the 30 listed; IDR money values as raw JSON numbers; `cogsDraft` with 4–8 ingredients using `qtyPerPortion/unit` + `packPrice/packSize/packUnit`; minimum 3 personas, 3–4 menu ideas, 3–5 experiments, 4-week plan, 5–6 KPIs.
- **Generation parameters:** temperature 0.35, output tokens 6,000, timeout 120 s, automatic parameter retries.
- **Validation:** `extractJson` → `parseAiAnalysis` sanitizers → `AiAnalysis`.
- **Merge:** each narrative field uses AI when present, else local fallback. COGS draft merges over the category template; AI ingredients used only when ≥ 2 are valid; final numbers always come from `computeCogs`.
- **Citations:** `drivers[].sourceIds` and `sourceInsights[].sourceId` are filtered to real signal IDs; insights without a valid ID are discarded and fall back to local insights.

### 10.4 Failure taxonomy & UX

| Condition                                                                               | `ai.status`      | What the user sees                                                                                          |
| --------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------- |
| AI succeeds                                                                             | `ai`             | Chip “Provider · model”, hybrid report (engine `hybrid`)                                                    |
| Auto with no env key                                                                    | `local`          | Info alert “Local engine mode (no external AI)” + Configure AI button                                       |
| Wrong key / quota / rate limit / model 404 / timeout / 5xx / invalid JSON / missing key | `local-fallback` | Error alert with specific reason + AI settings + Retry with AI buttons; full local report (`engine: local`) |

---

## 11. Deterministic Engines & Methodology

### 11.1 COGS & pricing formulas

For each ingredient:

```text
conversion factor = (1 qty unit expressed in pack unit)
ingredient cost / portion = (pack price × qty per portion × conversion factor) ÷ pack size
```

If units are incompatible (e.g. gram vs liter), assume equal units and flag a row warning plus a global warning.

```text
direct COGS        = Σ ingredient cost + (wastage% × Σ ingredient cost) + packaging + labor + utilities + overhead
fee per portion    = (platform fee% + other variable%) × selling price
gross profit       = selling price − direct COGS
gross margin%      = gross profit ÷ selling price × 100
net profit/portion = selling price − direct COGS − fee per portion
net margin%        = net profit/portion ÷ selling price × 100
food cost%         = Σ ingredient cost ÷ selling price × 100
contribution margin = selling price × (1 − fee%) − direct COGS
target-margin price = direct COGS ÷ (1 − fee% − target margin%)   (when denominator > 0.02)
minimum healthy price = direct COGS ÷ (1 − fee% − min(20%, target margin%))
```

Rounding: round up to IDR 500 below IDR 50,000; IDR 1,000 at or above IDR 50,000.

```text
monthly fixed costs = rent + salaries + utilities + equipment depreciation + marketing + other
break-even units    = monthly fixed costs ÷ contribution margin        (null if contribution ≤ 0)
break-even/day      = break-even units ÷ operating days
break-even revenue  = break-even units × selling price
scenario units      = units per day × operating days
scenario revenue    = units per month × selling price
monthly profit      = revenue − (units × direct COGS) − (revenue × fee%) − fixed costs
yearly profit       = monthly profit × 12
```

Price ladder: margins `{target−10, target, target+10}` clipped to 5–88%, price = COGS ÷ (1 − fee% − margin), rounded, showing net profit per portion before fixed costs.

### 11.2 Opportunity score

```text
margin score      = clamp(round(gross margin% × 1.6), 0, 100)
opportunity score = round(0.40 × trend score + 0.35 × best location score + 0.25 × margin score)
```

Labels: ≥75 **Strong opportunity**; 65–74 **Promising — validate quickly**; 55–64 **Reasonably promising**; 45–54 **Needs caution**; <45 **High risk**.

**Local trend fallback score:** no signals → 48 + min(8, matched trends × 3). With signals → 34 + 0.36 × momentum + min(9, matched trends × 3) + min(8, positive signals × 2) − min(14, negative signals × 3.5), clipped 15–90. Stage: `Growing` when positives ≥ 2 and score ≥ 58 or score ≥ 66; `Declining` when negatives ≥ 3 and score < 50; otherwise `Mature` (also `Mature` with no signals). Positive/negative words include both Indonesian and English terms because source articles are Indonesian.

### 11.3 Location scoring components

| Key                 | Formula / source                                                                        | Range  |
| ------------------- | --------------------------------------------------------------------------------------- | ------ |
| `population`        | Log-normalized 2024 population against the 30-district min/max                          | 0–100  |
| `growth`            | 20 + (growth − min)/(max − min) × 80 (BPS 2020–2024)                                    | 20–100 |
| `audience`          | Σ segment affinity × category segment weights (`CATEGORY_AUDIENCE_WEIGHTS`)             | 0–100  |
| `traffic`           | Editorial `commercialIndex`                                                             | 0–100  |
| `competition`       | 100 − effective density (editorial baseline, or 30% baseline + 70% OSM score when live) | 0–100  |
| `rentAffordability` | 100 − editorial `rentIndex`                                                             | 0–100  |
| `access`            | Editorial `accessIndex`                                                                 | 0–100  |
| `delivery`          | Editorial `deliveryIndex`                                                               | 0–100  |

### 11.4 Location weights by channel

| Component         | Dine-in | Takeaway | Delivery | Catering |
| ----------------- | ------- | -------- | -------- | -------- |
| audience          | 0.25    | 0.20     | 0.15     | 0.25     |
| population        | 0.10    | 0.20     | 0.25     | 0.25     |
| growth            | 0.05    | 0.05     | 0.05     | 0.05     |
| traffic           | 0.25    | 0.15     | 0.05     | 0.10     |
| competition       | 0.10    | 0.15     | 0.15     | 0.10     |
| rentAffordability | 0.10    | 0.10     | 0.15     | 0.05     |
| access            | 0.10    | 0.05     | 0.05     | 0.15     |
| delivery          | 0.05    | 0.10     | 0.15     | 0.05     |

- Multi-channel = average of selected channel weights; empty = default takeaway + delivery + dine-in.
- Budget modifier on the `rentAffordability` weight: `< IDR 15M ×1.6`; `15–39.9M ×1.15`; `≥ IDR 75M ×0.7`; otherwise ×1. Normalized so weights sum to 1.
- Tiers: top 3 are always **Top priority**; remaining rows: ≥68 top priority, ≥58 strong candidate, ≥50 worth considering, <50 secondary.
- Scores are relative to the selected weights and data; all components are displayed so users can critique them.

### 11.5 Category audience weights and price bands

| Category (id)                         | Students | Young professionals | Families | Tourists | Standard band (IDR) |
| ------------------------------------- | -------- | ------------------- | -------- | -------- | ------------------- |
| Fried chicken (`fried-chicken`)       | 0.25     | 0.28                | 0.30     | 0.17     | 18,000–24,000       |
| Coffee drinks (`coffee-drinks`)       | 0.32     | 0.34                | 0.08     | 0.26     | 17,000–24,000       |
| Spicy snacks (`spicy-snacks`)         | 0.36     | 0.28                | 0.24     | 0.12     | 16,000–22,000       |
| Dimsum (`dimsum-frozen`)              | 0.28     | 0.30                | 0.27     | 0.15     | 18,000–25,000       |
| Chicken noodles (`chicken-noodles`)   | 0.25     | 0.25                | 0.38     | 0.12     | 17,000–23,000       |
| Fried rice (`fried-rice`)             | 0.24     | 0.28                | 0.28     | 0.20     | 19,000–26,000       |
| Banana fritters (`banana-fritters`)   | 0.28     | 0.24                | 0.30     | 0.18     | 13,000–18,000       |
| Healthy bowls (`healthy-bowls`)       | 0.24     | 0.38                | 0.24     | 0.14     | 25,000–35,000       |
| Desserts & bakery (`desserts-bakery`) | 0.26     | 0.28                | 0.18     | 0.28     | 23,000–32,000       |
| Meatball soup (`meatball-soup`)       | 0.24     | 0.24                | 0.36     | 0.16     | 18,000–24,000       |
| General (`general`)                   | 0.25     | 0.28                | 0.29     | 0.18     | 21,000–32,000       |

Each category also has a COGS draft (4–6 ingredients, packaging, labor, utilities, overhead, wastage, platform fees, target margin, daily units, fixed costs), three personas, menu ideas, differentiators, branding ideas, and validation hooks. All figures are editable planning assumptions.

### 11.6 Demand assumptions (anti-false-precision)

- Initial daily volume scenarios per category (e.g. fried chicken 15/30/50 portions/day) are starting points to test, not predictions.
- Default recommended price (without a user target) = `roundToNice(clamp(target-margin price, standard band low, standard band high))`.
- Baseline ingredient prices and location indices are 2025–2026 Bandung estimates; the UI repeatedly tells users to verify 2–3 suppliers/markets.

---

## 12. Data Model & SQLite

### 12.1 SQLite tables (Drizzle schema + migrations)

The typed schema lives in `src/server/kernel/database/schema.ts`, generated migrations in `drizzle/` (`bun run db:generate` / `bun run db:migrate`), and `openDatabase` applies pending migrations automatically.

| Table        | Columns (summary)                                                                                                                                                                                                                                                                                                                                                           | Purpose                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `reports`    | `id` PK, `created_at`, `updated_at`, `idea`, `category_id`, `category_label`, `city`, `budget`, `engine`, `ai_status`, `provider_name`, `model`, `overall_score`, `overall_label`, `recommended_price`, `direct_cost_per_portion`, `gross_margin_pct`, `base_monthly_profit`, `top_district`, `top_district_score`, `brief_json`, `report_json`; index on `created_at DESC` | Saved reports and summary queries.                    |
| `http_cache` | `cache_key` PK (`sha256(method:url:body)`), `url`, `status`, `body`, `fetched_at`, `expires_at`; index on `expires_at`                                                                                                                                                                                                                                                      | Polite research cache with TTL and stale fallback.    |
| `app_meta`   | `key` PK, `value`, `updated_at`                                                                                                                                                                                                                                                                                                                                             | Runtime markers such as `overpass_unavailable_until`. |

### 12.2 Domain entities (TypeScript, `src/shared/types/*` barrel `~/shared/types`; server-only analysis domain in `src/server/modules/analysis/domain/*`)

| Entity                           | Key fields                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IdeaBrief`                      | `idea`, `categoryId`, `city`, `budget`, `targetPrice?`, `channels[]`, `notes?`, `manualSignals[{title?,url?,text?}]`                                                                                                                                                                                                                                                                                                                                                                                              |
| `Ingredient`                     | `id`, `name`, `qtyPerPortion`, `unit`, `packPrice`, `packSize`, `packUnit`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `CogsInput`                      | `ingredients[]`, packaging/labor/utility/overhead per portion, `wastagePct`, `platformFeePct`, `otherVariablePct`, `fixedCostsMonthly{rent,salaries,utilities,equipmentDepreciation,marketing,other}`, `sellingPrice`, `targetMarginPct`, `unitsPerDay{conservative,base,optimistic}`, `operatingDaysPerMonth`                                                                                                                                                                                                    |
| `CogsResult`                     | `ingredientCostPerPortion`, `wastageCostPerPortion`, `directCostPerPortion`, `feesPerPortion`, `totalCostPerPortion`, `sellingPrice`, `grossProfitPerPortion`, `grossMarginPct`, `netProfitPerPortion`, `netMarginPct`, `foodCostPct`, `targetMarginPrice`, `recommendedPriceRounded`, `minimumHealthyPrice`, `contributionMarginPerPortion`, `breakEvenUnitsPerMonth/Day`, `breakEvenRevenueMonthly`, `fixedCostsMonthlyTotal`, `ingredientBreakdown[]`, `priceLadder[]`, `scenarios[]`, `warnings[]`, `isValid` |
| `DistrictProfile`                | `id`, `code`, `name`, `population2024`, `growthPct`, `latitude`, `longitude`, `character`, `hotspots[]`, `segments{students,youngProfessionals,families,tourists}`, `commercialIndex`, `rentIndex`, `foodDensity`, `accessIndex`, `deliveryIndex`, `notes`                                                                                                                                                                                                                                                        |
| `LocationResult`                 | `weights`, `focusLabel`, `rows[30]`, `top[3]`, `dataNotes[]`, `osmStatus`, `osmMatchedCount?`, `aiStrategyNote?`, `channelFit?`, `aiPicks[]?`                                                                                                                                                                                                                                                                                                                                                                     |
| `ResearchBundle`                 | `generatedAt`, `queryTerms[]`, `signals[]`, `trendKeywords[]`, `sourceStats[]`, `trendsStatus`, `poiStatus`, `osmCounts?`, `momentum`, `topKeywords[]`, `notes[]`                                                                                                                                                                                                                                                                                                                                                 |
| `ResearchSignal`                 | `id` (`s1..`), `sourceId`, `sourceName`, `type`, `title`, `snippet?`, `url?`, `publishedAt?`, `relevance`                                                                                                                                                                                                                                                                                                                                                                                                         |
| `AnalysisReport`                 | `id`, `createdAt`, `brief`, `engine`, `ai{status, providerId?, providerName?, model?, latencyMs?, error?, note?}`, `executiveSummary`, `scores{overall,trend,margin,location,label}`, `trend`, `buyers`, `positioning`, `pricing`, `cogs{input,result,draftNotes,draftAssumptions}`, `location`, `financialNotes`, `validation`, `sourceInsights`, `confidence`, `dataGaps[]`, `research`, `sourcesUsed[]`, `warnings[]`, `meta{durationMs,researchMs,aiMs,version}`                                              |
| `ReportSummary` / `ReportRecord` | Summary columns for history cards + internal `ReportRecord` (summary + brief + full report) used by the repository. The HTTP detail endpoint returns `{ report: AnalysisReport }` directly.                                                                                                                                                                                                                                                                                                                       |
| `ProviderPreset` / `LlmSettings` | Provider id, name, protocol, base URL, default model, suggestions, env keys, requires key/local flags, description, key link / `provider`, `apiKey?`, `model?`, `baseUrl?`                                                                                                                                                                                                                                                                                                                                        |

Browser storage: `marketpilot.settings.v1` (provider, model, base URL, optional remembered key, remember flag) and `marketpilot.session-key.v1` (session-only key). Reports and research cache live in SQLite, not browser storage.

---

## 13. API Specification

All endpoints are served by Elysia under `/api`. Requests with a non-local `Origin` header are rejected with 403 `forbidden_origin`. CORS headers are returned only for localhost origins. Unknown body fields are stripped by TypeBox sanitation. Validation failures return 422 with `{ error, code: 'validation_error', details }`. Domain `InputError` returns 400 `{ error, code: 'invalid_input' }`.

| Method | Path                  | Request                              | Response                                                                                                                                                 |
| ------ | --------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`         | —                                    | `{ ok, name, version, time }`                                                                                                                            |
| GET    | `/api/config`         | —                                    | `{ app, providers[13], env{configured, autoProviderId}, categories[11], city{…districts[30]}, sources[29], sourceCategoryLabels, examples[5], offline }` |
| GET    | `/api/sources`        | —                                    | `{ sources, labels }`                                                                                                                                    |
| POST   | `/api/ai/test`        | `{ settings?: LlmSettings \| null }` | `TestConnectionResult { ok, providerId?, providerName?, model?, latencyMs?, error?, code? }`                                                             |
| POST   | `/api/scrape`         | `{ url, refresh? }`                  | `{ ok: true, article, robotsAllowed }` or `{ ok: false, error, code? }`                                                                                  |
| POST   | `/api/analyze`        | `{ brief, settings?, refresh? }`     | `{ report }` (saved to SQLite)                                                                                                                           |
| POST   | `/api/analyze/stream` | same as analyze                      | `text/event-stream`: `{ type: 'progress', stage, status, detail? }` events → `{ type: 'report', report }` or `{ type: 'error', message, code }`          |
| GET    | `/api/reports`        | —                                    | `{ reports: ReportSummary[] }` (latest 30)                                                                                                               |
| GET    | `/api/reports/:id`    | `id` pattern `^[A-Za-z0-9_-]+$`      | `{ report: AnalysisReport }` or 404 `not_found`                                                                                                          |
| DELETE | `/api/reports/:id`    | id params                            | `{ deleted: true, id }` or 404                                                                                                                           |
| DELETE | `/api/reports`        | —                                    | `{ deleted: count }`                                                                                                                                     |

**SSE stages:** `signals` → `location` → `ai` → `calc` → `finalize`, each with `active` and `done` status and a detail string. Heartbeat `: ping` every 15 seconds. Client uses fetch + `ReadableStream` (not EventSource) because the request is POST.

**Elysia / TypeBox schemas (per-module `src/server/modules/*/presentation/*.schema.ts`):** `BriefSchema` (idea 3–400 chars, optional categoryId ≤60, optional city ≤80, budget 0–1e12, optional targetPrice 0–1e8, channels enum array max 4, notes ≤800, manualSignals array max 3 with title ≤200 / url ≤500 / text ≤1200, `additionalProperties: false`), `SettingsSchema`, `AnalyzeBodySchema`, `TestConnectionBodySchema`, `ScrapeBodySchema`, `ReportIdParamsSchema`. After validation, `normalizeBrief` trims strings, rejects non-Bandung cities, resolves auto category, clamps budgets, filters URL schemes, and applies defaults; `sanitizeSettings` trims provider credentials.

---

## 14. UX & UI

### 14.1 Information architecture

- **Header (AppBar, sticky):** brand → home; desktop nav **New analysis**, **History** (badge with report count), **Sources**; AI mode pill (opens settings); settings icon. On mobile: brand + pill + settings on the first row, a three-button nav row below.
- **Dashboard shell:** fixed 232px sidebar on md+ (brand, workspace nav with history count, bottom AI provider/settings button); mobile/tablet gets a 56px sticky topbar with menu button opening a temporary Drawer; slim topbar controls (Local-first chip + AI settings icon) and one-line footer disclaimer on a `#f6f9fa` canvas.
- **Home (`/`):** compact header “New analysis”; two-column dashboard layout on lg+ — idea form on the left; Snapshot stats, “Every report includes” shortcuts, and Recent reports on the right; stacks to one column below 1200px.
- **Progress view:** compact centered card with inline spinner, idea, mode chip, progress bar, five live steps, and Cancel.
- **Report (`/reports/:id`):** compact action bar (New analysis, Export JSON, Print/PDF), concise title + meta chips, local/fallback alerts, flat white ScoreHero (ring + summary + live metrics grid), sticky flat pill tab track, active tab content, footer metadata.
- **History (`/history`):** compact responsive card grid (1/2/3 columns) with date, score chip, idea, 3 metrics, Open report and Delete; Clear all; empty state.
- **Sources (`/sources`):** stat cards, official dataset card with expandable 30-district table, registry grouped by category, ground rules, warning disclaimer.
- **Settings drawer (right, 560 px desktop / full width mobile):** privacy notice, native-styled provider select with optgroups, auto-mode explanation + env badges, provider card + key link, API key field with visibility toggle, remember switch, model + base URL fields with suggestions, test connection button + result alert, clear/cancel/save.

### 14.2 Design system

- **Design system:** minimal dashboard aesthetic applied entirely through the MUI theme (`src/web/app/theme.ts`) and `sx` — **no custom CSS file**. Cool-grey dashboard canvas `#f6f9fa`, flat white cards with hairline borders, `#ecf1f5` tag fill, single sky-blue accent `#249edc` + deep blue `#11567f`; compact spacing and concise copy.
- **Typography:** Figtree (weights 700–800) for compact titles, eyebrows, buttons and key numbers; Lato (400/700) for body copy, labels, and fields (bundled via `@fontsource`).
- **Components:** MUI theme defaults (compact 32–40px pill buttons filled/outlined blue, flat white cards with hairline borders, compact outlined fields, flat pill tab track with blue active pill, compact tables, flat accordions, micro chips), shared `PageContainer` (max 1400px), `PageHeader`, compact `SectionHeading`, `StatCard`, `ScoreRing` (SVG), `SignalList`, `NumberInput` (display formatting on blur, plain typing).
- **Accessibility:** semantic MUI components, form labels, `aria-label` on icon buttons and inputs, tab roles via MUI Tabs, alert/snackbar status roles, visible focus styles, reduced-motion-friendly transitions.
- **Responsive breakpoints:** xs < 600, sm ≥ 600, md ≥ 900 (sidebar switches to mobile drawer below 900), lg ≥ 1200 (home grid splits two columns), xl ≥ 1536; CSS grid tracks use `minmax(0, 1fr)`; tables scroll inside bordered containers; verified at 320, 375, 390, 430, 768, 1024, 1280, 1440, and 1920 px with zero page-level horizontal overflow.
- **Print:** hides app bar, tabs, action buttons, alerts' actions, and footer via `sx` print media queries; preserves score hero colors; avoids breaking cards across pages.

### 14.3 Microcopy principles

- Plain English, short sentences; technical terms explained on first use (“Direct COGS / portion”, “Break-even point”, “Conservative / Realistic / Optimistic”).
- Honest sourcing: every estimate names its origin (BPS 2024, OSM, editorial, AI/category draft, recalculated in browser).
- Risks always paired with mitigations.
- AI output is labeled by engine and status; failures explain what to do next.

---

## 15. Non-functional Requirements

| Category        | Requirement                                                  | Implementation v0.2                                                                                                                                                                                                                                                                                     |
| --------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Privacy         | Local data; keys never stored on the server                  | Reports & cache in local SQLite; AI settings in browser storage; keys sent per request only                                                                                                                                                                                                             |
| Security        | Prevent local CSRF, SSRF, path traversal, oversized payloads | Origin guard on all `/api` routes; SSRF guard in scraper; robots.txt; static path normalization; TypeBox length/numeric limits                                                                                                                                                                          |
| Performance     | Fast local reports; instant calculator; quick loads          | Parallel research; SQLite-cached fetches; pure COGS recompute on each edit; Bun single process; production JS ~792 KB minified (MUI + React), CSS ~186 KB, fonts bundled locally                                                                                                                        |
| Reliability     | One failing source/provider never fails the report           | Per-source error capture; stale cache fallback; Overpass failure marker; AI fallback to local engine + retry                                                                                                                                                                                            |
| Maintainability | Modular, typed, tested, English naming                       | Clear `shared/server/web` boundaries with domain folders and barrels; server routes/services schemas split; frontend feature folders with React Query hooks/mutations and split pricing/location components; strict TypeScript; Prettier formatting; `~/` alias; 80 tests; no dead Vite/Node/RPC layers |
| Portability     | Runs on macOS/Linux with Bun                                 | Single dependency on Bun ≥ 1.4; SQLite via built-in module; no external database                                                                                                                                                                                                                        |
| Cost            | IDR 0 for data and core features                             | No paid APIs; AI optional via user's provider or local models                                                                                                                                                                                                                                           |
| Language        | English across code, routes, UI, reports, docs               | All labels, prompts, AI outputs, tests, and docs are English                                                                                                                                                                                                                                            |

---

## 16. Testing & Quality

### 16.1 Automated tests (`bun test` → 80 pass, 7 files)

| File                     | Coverage                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/cogs.test.ts`     | Unit conversion, ingredient cost, COGS, margins, fees, target-margin price, price ladder, break-even, scenarios, warnings, malformed input sanitization, `buildCogsInput` defaults, margin score, template sanity across all 11 categories.                                                                                                                                                                          |
| `tests/location.test.ts` | 30-district dataset & BPS total; channel weights; budget rent modifier; deterministic ranking; tiers; category/channel differences; OSM POI assignment + density/competition blending; fallback with too few POIs.                                                                                                                                                                                                   |
| `tests/research.test.ts` | RSS/Atom parser; HTML stripping; Google News URL + title clean; Trends parser; Overpass query + parser; robots.txt group precedence; URL safety; article extraction; registry + outlet mapping; tokenizer; query profile; relevance/noise filtering; full research run with injected fetcher (RSS, Google News, Trends, Overpass, Reddit error); offline mode + manual signals; SQLite fetcher cache/stale fallback. |
| `tests/llm.test.ts`      | Presets + URL builders; `resolveProvider` (auto order, env, overrides, local/custom, errors); request builders for OpenAI/OpenRouter/Anthropic/Gemini; response parsing; HTTP error mapping; real mock server for all three protocols; parameter retry; timeout; `testConnection`; JSON extraction; messy AI JSON sanitization.                                                                                      |
| `tests/analysis.test.ts` | Brief normalization; district name matching; complete offline local report invariants (scores, COGS, pricing, location, narrative, no NaN); target price handling; manual signals; SSE progress order; mock-AI integration (narrative merge, COGS draft, location picks, citations, prompt grounding); low-price override; fallback for provider error, non-JSON prose, and missing key.                             |
| `tests/db.test.ts`       | SQLite report save/list/get/summarize/delete/clear/upsert; cache upsert/prune/delete; metadata set/get/delete.                                                                                                                                                                                                                                                                                                       |
| `tests/api.test.ts`      | Health/config/sources; origin guard + CORS; TypeBox validation (422) + unknown-field stripping + domain 400; analyze + reports list/get/delete/clear; SSE stream events + persistence; AI test endpoint with mock fetch; scrape guard.                                                                                                                                                                               |

### 16.2 Browser QA (headless Chrome, done)

- Desktop 1440×1000 and mobile 390×844: home renders, example chip fills form, submit → progress → report.
- All 7 tabs open without console or page errors; tab URLs update (`?tab=trends`, `pricing`, …) and deep links such as `/reports/:id?tab=pricing` work after a full reload.
- Price edit 24,000 → 26,000 updates metrics, break-even, profit, and hero; Reset restores 24,000.
- React Query cache seeding makes freshly analyzed reports open instantly; History delete/clear invalidates queries; Settings test-connection mutation returns provider results.
- Verified in the minimal dashboard UI across 320–1920 px widths (all pages and report tabs) with zero console/page errors and zero horizontal overflow, including mobile drawer navigation.
- Locations table row click switches the detail panel to the chosen district.
- Settings drawer switches provider and fills default model/base URL.
- History shows saved reports and reopens them; Sources page renders all sources.
- Mobile: home, report, all tabs, history, and sources have no document-level horizontal overflow from 320 px upward.
- Dev server (`bun --hot src/server/dev.ts`) serves the HTML-bundled React app and API from one port.

### 16.3 Definition of Done (v0.2)

- [x] All M/S functional requirements implemented.
- [x] `bun run typecheck` clean.
- [x] `bun test` 80/80 passing.
- [x] `bun run build` succeeds; production server serves API + frontend + SPA fallback.
- [x] Main flow works without an API key and with a mock AI provider.
- [x] Documentation: README, PRD, ARCHITECTURE, DATA-SOURCES (all English).

---

## 17. Risks & Mitigations

| Risk                                                           | Impact                                       | Mitigation                                                                                                                              |
| -------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Ingredient prices and location indices are editorial estimates | Users decide on inaccurate figures           | Explicit labels; fully editable calculator; verify 2–3 suppliers; show all score components                                             |
| Overpass / Reddit / feeds blocked or slow                      | Fewer signals/POIs                           | Research continues with baseline; visible source statuses; failure marker; SQLite cache & stale fallback                                |
| AI model names change or are deprecated                        | AI call fails                                | Editable model & base URL; clear 404 error; local fallback; documented model churn                                                      |
| AI hallucinates numbers or citations                           | Misleading report                            | Grounded prompt; source-ID filtering; district name validation; final numbers computed deterministically; disclaimers                   |
| AI API costs grow                                              | Unexpected bills                             | Cheap default models; bounded prompt (~45K chars) and output (6,000 tokens); free local options (Ollama/LM Studio); no background calls |
| Google News / publisher terms                                  | Issues at commercial scale                   | Personal local use; notice to use official news API for products; links to original sources                                             |
| Scraper misuse                                                 | Ethical/legal issues                         | robots.txt enforced; public http(s) only; private hosts blocked; no login/paywall/CAPTCHA bypass; no automatic social scraping          |
| Location score bias                                            | Imperfect recommendations for niche concepts | All components visible; AI limited to qualitative notes; field validation advice; roadmap: user-adjustable weights                      |
| SQLite file growth / stale cache                               | Disk usage                                   | Cache expiry pruning; reports list capped at 30; WAL mode                                                                               |
| Non-local origin attacks                                       | Local API abuse                              | Origin guard (403), CORS only for localhost, no server-stored keys                                                                      |
| Bun/version lock-in                                            | Hosting constraints                          | Standard TypeScript + Elysia/SQLite modules; architecture allows adapters                                                               |

---

## 18. Roadmap

| Version            | Focus                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v0.2 (current)** | Bun fullstack architecture: Elysia + TypeBox, SQLite repositories, React + MUI + React Query + Zustand + nuqs, modular domain structure, minimal dashboard MUI-only design, `~/` alias, English naming, 80 tests, headless browser QA. |
| v0.3               | Additional West Java cities/regencies with BPS datasets; database-backed city configuration; CSV COGS templates; direct PDF export.                                                                                                    |
| v0.4               | User-adjustable location weights in the UI; non-food categories; side-by-side comparison of 2–3 ideas.                                                                                                                                 |
| v0.5               | Provider model auto-discovery; streamed AI output; checkable action-plan templates; PWA/offline mode.                                                                                                                                  |
| v1.0               | Optional public ingredient price feeds where terms permit; lightweight primary-research forms (customer survey); localization (English/Indonesian); self-hosted deployment guide.                                                      |

---

## 19. Open Questions & Decision Log

| #   | Question / decision                            | Status                                                                                                                                                                                    |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Should other West Java cities be in the MVP?   | No — focus on high-quality data for 30 Bandung City districts; non-Bandung input rejected with 400.                                                                                       |
| Q2  | Must social media be scraped?                  | No automatic scraping (terms/login). Manual signals + Google Trends + Google News are used and documented.                                                                                |
| Q3  | How to handle AI output with price below COGS? | Override with benchmark price + warning (no user target); honor user target price + warning.                                                                                              |
| Q4  | Can AI override trend score?                   | Yes for narrative/trend score if valid (clamped 0–100); location and margin scores always deterministic.                                                                                  |
| Q5  | Default language?                              | English for UI, prompts, reports, API, code, tests, and docs.                                                                                                                             |
| Q6  | Where are reports and cache stored?            | SQLite (`data/marketpilot.sqlite`); browser storage only for AI settings.                                                                                                                 |
| Q7  | Frontend stack?                                | React + TypeScript + Material UI v9 + TanStack React Query (server state) + Zustand (client/UI only) + nuqs on Bun's native bundler (no Vite/Node).                                       |
| Q8  | API validation?                                | Elysia TypeBox schemas + domain sanitizers; unknown fields stripped, invalid values 422.                                                                                                  |
| Q9  | Import alias?                                  | `~/*` → `./src/*` across server, web, tests, and scripts.                                                                                                                                 |
| Q10 | Should default model IDs be pinned?            | No — defaults are suggestions; all editable in settings; revisit each release.                                                                                                            |
| Q11 | UI styling approach?                           | Minimal dashboard layout expressed entirely in the MUI theme + `sx`; fixed sidebar on desktop, Drawer navigation on mobile/tablet; no custom CSS files. Figtree + Lato via `@fontsource`. |
| Q12 | Report detail API shape?                       | `GET /api/reports/:id` returns `{ report: AnalysisReport }`; React Query keys/caches the AnalysisReport directly.                                                                         |

---

## 20. Appendices

### A. AI output JSON shape (simplified)

```json
{
  "executiveSummary": "…",
  "trend": {
    "score": 72,
    "verdict": "…",
    "stage": "Growing",
    "drivers": [{ "title": "…", "detail": "…", "sourceIds": ["s1"] }],
    "risks": [{ "title": "…", "severity": "medium", "detail": "…", "mitigation": "…" }],
    "opportunities": ["…"]
  },
  "buyers": {
    "personas": [
      {
        "name": "…",
        "segment": "…",
        "ageRange": "…",
        "description": "…",
        "needs": ["…"],
        "buyingTriggers": ["…"],
        "priceSensitivity": "medium",
        "whereToFind": ["…"],
        "estimatedSharePct": 45
      }
    ],
    "primaryPersona": "…",
    "sizingNote": "…"
  },
  "positioning": {
    "valueProposition": "…",
    "differentiators": ["…"],
    "menuIdeas": [{ "name": "…", "description": "…", "price": 25000, "role": "Signature" }],
    "brandingIdeas": ["…"],
    "salesChannels": [{ "channel": "Delivery", "fit": "high", "notes": "…" }]
  },
  "pricing": {
    "strategy": "…",
    "recommendedPrice": 23000,
    "priceMin": 19000,
    "priceMax": 26000,
    "rationale": "…",
    "psychologicalPrice": 23000,
    "bundleIdeas": ["…"],
    "competitorBandNote": "…"
  },
  "cogsDraft": {
    "ingredients": [
      { "name": "Chicken fillet", "qtyPerPortion": 130, "unit": "gram", "packPrice": 42000, "packSize": 1, "packUnit": "kg" }
    ],
    "packagingCostPerPortion": 1500,
    "wastagePct": 4,
    "platformFeePct": 10,
    "targetMarginPct": 35,
    "fixedCostsMonthly": { "rent": 1500000 },
    "unitsPerDay": { "conservative": 15, "base": 30, "optimistic": 50 },
    "notes": "…",
    "assumptions": ["…"]
  },
  "location": {
    "topDistricts": [
      { "name": "Coblong", "reason": "…", "suggestedMicroLocations": ["Jl. Dipatiukur"], "watchouts": ["High rent"] }
    ],
    "strategyNote": "…",
    "channelFit": "…"
  },
  "financialNotes": { "assumptions": ["…"], "kpis": [{ "name": "…", "target": "…", "why": "…" }], "risks": ["…"] },
  "validation": {
    "experiments": [
      { "title": "…", "hypothesis": "…", "method": "…", "cost": 350000, "durationDays": 3, "successCriteria": "…" }
    ],
    "thirtyDayPlan": [{ "week": 1, "focus": "…", "tasks": ["…"], "deliverable": "…" }]
  },
  "sourceInsights": [{ "sourceId": "s1", "insight": "…" }],
  "confidence": "medium",
  "dataGaps": ["…"]
}
```

### B. Category overview

| id                | Label                           | Price band standard (IDR) | Suggested price | Target margin | Default daily units (cons/base/opt) |
| ----------------- | ------------------------------- | ------------------------- | --------------: | ------------: | ----------------------------------- |
| `fried-chicken`   | Fried chicken / Ayam geprek     | 18,000–24,000             |          21,000 |           35% | 15/30/50                            |
| `coffee-drinks`   | Coffee & drinks                 | 17,000–24,000             |          20,000 |           38% | 20/40/65                            |
| `spicy-snacks`    | Seblak & spicy snacks           | 16,000–22,000             |          19,000 |           35% | 15/30/50                            |
| `dimsum-frozen`   | Dimsum & frozen snacks          | 18,000–25,000             |          21,000 |           35% | 15/30/45                            |
| `chicken-noodles` | Chicken noodles & bakso         | 17,000–23,000             |          20,000 |           35% | 15/30/50                            |
| `fried-rice`      | Fried rice & rice bowls         | 19,000–26,000             |          22,000 |           35% | 15/30/50                            |
| `banana-fritters` | Banana fritters & street snacks | 13,000–18,000             |          15,000 |           38% | 15/30/50                            |
| `healthy-bowls`   | Rice bowls & healthy bowls      | 25,000–35,000             |          30,000 |           35% | 12/25/40                            |
| `desserts-bakery` | Desserts, cakes & bakery        | 23,000–32,000             |          27,000 |           40% | 10/20/35                            |
| `meatball-soup`   | Meatballs & soups               | 18,000–24,000             |          21,000 |           35% | 15/30/50                            |
| `general`         | Other food business             | 21,000–32,000             |          26,000 |           35% | 15/28/45                            |

### C. Dataset summary

All 30 Bandung City districts, 2024 population total **2,528,163**, annual growth 0.91%. Full table and provenance in [`DATA-SOURCES.md`](DATA-SOURCES.md#3-official-bandung-city-dataset).

### D. Document history

| Version | Date       | Change                                                                                                                                                                                                       |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.0     | 2026-12-15 | Initial PRD for MVP v0.1 (Vite + localStorage + relative imports + Zod).                                                                                                                                     |
| 1.1     | 2026-12-15 | Refactor to v0.2: Bun fullstack, Elysia + TypeBox, SQLite, React + MUI v9 + Zustand + nuqs, `~/` alias, English-only naming/routes/docs, 80 tests.                                                           |
| 1.2     | 2026-12-16 | Deep modular refactor (shared/server/frontend feature folders), TanStack React Query server state, Prettier, and full UI redesign using a Snowflake-inspired MUI-only design system with no custom CSS.      |
| 1.3     | 2026-12-16 | Minimal dashboard redesign: sidebar + topbar shell with mobile Drawer navigation, compact dashboard home/history/sources/report views, flat cards, concise copy; verified responsive from 320 px to 1920 px. |
