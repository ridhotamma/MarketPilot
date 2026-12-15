# PasarPilot

**Local-first, AI-agnostic business research copilot for food & beverage founders in Bandung, West Java.** Type one idea — for example “sell smashed fried chicken with sambal matah” — and get a structured report covering **who will buy, what to charge, what it costs, where to sell, and what to do in the next 30 days.**

PasarPilot runs on a **single Bun process** (API + frontend), stores reports and HTTP cache in **SQLite**, validates every request with **Elysia + TypeBox**, and ships a clean **React + Material UI** interface driven by **Zustand** and **nuqs**. AI is optional: without an API key, a built-in deterministic engine still produces the full report.

![PasarPilot home page](docs/screenshots/home.png)

## Highlights

| Area | What you get |
| --- | --- |
| **One Bun runtime** | Bun serves both the Elysia API and the React frontend via Bun's native HTML bundler in development, and static files in production. No Vite, no Node server. |
| **Elysia + TypeBox** | Typed routes with schema validation (422 with structured details) and sanitized domain input; unknown fields never reach the domain layer. |
| **SQLite persistence** | Reports history, HTTP research cache, and app metadata live in `data/pasarpilot.sqlite` using `bun:sqlite` (WAL mode). |
| **Automated research** | Direct RSS feeds, Google News RSS queries, Google Trends Indonesia, OpenStreetMap/Overpass POIs, Reddit (best effort), and manual signals (link or text). All free, cached politely. |
| **Provider-agnostic AI** | OpenAI, Anthropic Claude, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cerebras, Ollama, LM Studio, or any OpenAI-compatible endpoint. One adapter layer, three protocols. |
| **Interactive COGS calculator** | Ingredient unit conversion (gram/kg, ml/liter, pcs/portion/sheet), packaging, labor, utilities, wastage, platform fees, fixed costs, break-even, price ladder, and three profit scenarios — recalculated live in the browser. |
| **30-district location model** | Official BPS 2024 population and growth for all 30 Bandung City districts plus editorial indices for buyer fit, traffic, competition, rent, access, and delivery; augmented by live OpenStreetMap POI counts when available. |
| **Clean UI/UX** | Responsive Material UI layout with an editorial theme (Fraunces + Plus Jakarta Sans), URL-addressable report tabs via nuqs, JSON export, and print-friendly styles. |
| **English throughout** | Code, routes, API fields, UI copy, AI outputs, tests, and docs are in English. Local proper nouns (district names, dish names, source names) are kept as-is. |

| Report overview | Pricing & COGS calculator |
| --- | --- |
| ![Report overview](docs/screenshots/report-overview.png) | ![Pricing calculator](docs/screenshots/pricing-calculator.png) |

## Quick start

Requirements: [Bun](https://bun.sh) **≥ 1.4** (project tested with Bun 1.4.4).

```bash
cd ~/Desktop/kerjaan/pasarpilot
bun install

# Optional: configure AI providers via server environment
cp .env.example .env
# edit .env and set any provider key, e.g. GEMINI_API_KEY=...

# Development: one Bun process at http://localhost:8787 (API + frontend + SQLite)
bun run dev
```

Production build:

```bash
bun run build   # bundles the React app into dist/web with Bun.build
bun run start   # one Bun server at http://localhost:8787 (Elysia API + static frontend)
```

Useful environment variables (all optional):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | HTTP port for API + frontend. |
| `DATABASE_PATH` | `data/pasarpilot.sqlite` | SQLite file (use `:memory:` for ephemeral runs). |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `MISTRAL_API_KEY`, `XAI_API_KEY`, `TOGETHER_API_KEY`, `CEREBRAS_API_KEY` | — | Optional provider keys. Auto mode picks the first configured in that order. |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `LMSTUDIO_BASE_URL`, `LMSTUDIO_MODEL`, `CUSTOM_BASE_URL`, `CUSTOM_API_KEY`, `CUSTOM_MODEL` | — | Local / custom OpenAI-compatible endpoints. |
| `PASARPILOT_OFFLINE` | `0` | Set to `1` to skip live network research (manual signals and the local engine still work). |

> No key? PasarPilot uses its **built-in local analysis engine**. All calculators, scores, personas, and the action plan are still generated from research data, category playbooks, and deterministic logic.

## How to use it

1. Open **New analysis**, describe your idea, pick a category (or auto-detect), city (Bandung City), sales channels, starting budget, and an optional target price. Advanced options accept notes and up to three manual signals (a public article link or pasted text from TikTok, Instagram, X, or Google Maps).
2. Click **Analyze idea**. Progress streams over Server-Sent Events through five stages: signals → location scoring → AI/local analysis → COGS & pricing → finalize.
3. Explore seven report tabs. Each tab has a URL, so you can refresh or share deep links:
   - **Overview** — `/reports/:id?tab=overview`
   - **Trends & Signals** — `?tab=trends`
   - **Buyers** — `?tab=buyers`
   - **Pricing & COGS** — `?tab=pricing` (edit any assumption; numbers update live)
   - **Locations** — `?tab=locations` (click any district row for its score breakdown)
   - **Action Plan** — `?tab=action`
   - **Sources** — `?tab=sources`
4. Export the report as **JSON** or **Print / PDF** from the report header.
5. Reopen saved reports from **History** (`/history`), browse the source registry at `/sources`, and configure AI at any time from the header pill or settings icon.

Screenshots: [locations](docs/screenshots/locations.png) · [trends](docs/screenshots/trends.png) · [buyers](docs/screenshots/buyers.png) · [mobile home](docs/screenshots/mobile-home.png) · [mobile pricing](docs/screenshots/mobile-pricing.png)

## Routes

### Frontend routes

| Path | Page |
| --- | --- |
| `/` | Home + idea form. |
| `/reports/:id` | Report page; `?tab=overview\|trends\|buyers\|pricing\|locations\|action\|sources` selects the section via nuqs. |
| `/history` | Saved reports from SQLite. |
| `/sources` | Source registry, dataset, and research rules. |

A small History API router handles path navigation; **nuqs** manages the report tab query state.

### API routes (Elysia, prefix `/api`)

| Method | Path | Validation | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | — | `{ ok, name, version, time }` |
| GET | `/api/config` | — | Providers, env status, categories, city dataset, sources, examples, offline flag. |
| GET | `/api/sources` | — | Source registry + category labels. |
| POST | `/api/ai/test` | `TestConnectionBodySchema` | Test an AI provider configuration with one tiny request. |
| POST | `/api/scrape` | `ScrapeBodySchema` | Polite article extraction for a public URL (robots.txt respected, private URLs blocked). |
| POST | `/api/analyze` | `AnalyzeBodySchema` | Run an analysis and save the report; returns `{ report }`. |
| POST | `/api/analyze/stream` | `AnalyzeBodySchema` | Same analysis over SSE: `progress` events, then `report` or `error`. |
| GET | `/api/reports` | — | List up to 30 saved report summaries. |
| GET | `/api/reports/:id` | `ReportIdParamsSchema` | Fetch one saved report with its brief. |
| DELETE | `/api/reports/:id` | `ReportIdParamsSchema` | Delete one report. |
| DELETE | `/api/reports` | — | Clear all saved reports. |

Security: requests with a non-local `Origin` header are rejected with 403; CORS headers are returned only for localhost origins. Invalid bodies return 422 with `{ error, code: 'validation_error', details }`. Domain validation errors (for example a city other than Bandung City) return 400 with `code: 'invalid_input'`.

## AI providers

Configure a provider in **AI settings** (stored in the browser; keys are never stored on the server), or set environment keys in `.env`. Mode **Auto** checks env keys in this order: **Gemini → OpenAI → Anthropic → OpenRouter → Groq → DeepSeek → Mistral → xAI → Together → Cerebras**; if none exists, it uses the local engine.

| Provider | Protocol | Default model (editable) | Env key |
| --- | --- | --- | --- |
| OpenAI | `openai` | `gpt-6.1-terra` | `OPENAI_API_KEY` |
| Anthropic (Claude) | `anthropic` | `claude-sonnet-5-5` | `ANTHROPIC_API_KEY` |
| Google Gemini | `gemini` | `gemini-3.5-flash-lite` | `GEMINI_API_KEY` |
| OpenRouter | `openai` | `openrouter/auto` | `OPENROUTER_API_KEY` |
| Groq | `openai` | `openai/gpt-oss-120b` | `GROQ_API_KEY` |
| DeepSeek | `openai` | `deepseek-chat` | `DEEPSEEK_API_KEY` |
| Mistral AI | `openai` | `mistral-small-latest` | `MISTRAL_API_KEY` |
| xAI (Grok) | `openai` | `grok-4-fast` | `XAI_API_KEY` |
| Together AI | `openai` | `meta-llama/Llama-3.3-70B-Instruct-Turbo` | `TOGETHER_API_KEY` |
| Cerebras | `openai` | `llama-3.3-70b` | `CEREBRAS_API_KEY` |
| Ollama (local) | `openai` | `llama3.2` | `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |
| LM Studio (local) | `openai` | `local-model` | `LMSTUDIO_BASE_URL`, `LMSTUDIO_MODEL` |
| Other OpenAI-compatible | `openai` | — | `CUSTOM_BASE_URL`, `CUSTOM_API_KEY`, `CUSTOM_MODEL` |

Model names change fast; every model name is editable in the settings drawer. The adapter layer automatically retries without optional parameters (JSON mode, temperature, `max_tokens` → `max_completion_tokens`) if a provider rejects them. If an AI call still fails (missing key, auth, quota, rate limit, timeout, truncated output, non-JSON), the report is completed by the local engine with a clear banner and a **Retry with AI** action.

## Data sources (all free)

- **BPS Kota Bandung** — 2024 population and 2020–2024 growth for all 30 districts, embedded in the location engine.
- **Direct RSS** — detikFood, CNN Indonesia, Tribun Jabar, Hipwee, Good News From Indonesia, Katadata.
- **Google News RSS** — idea, category, city, SME/trend queries mapped back to credible outlets (Kompas Food, IDN Times, Popbela, PergiKuliner, Travelingyuk, Ayo Bandung, Brilio, Kontan, Bisnis.com, Marketeers, SWA, CNBC Indonesia, Tempo, etc.).
- **Google Trends Indonesia** — daily trending topics RSS (`geo=ID`).
- **OpenStreetMap / Overpass API** — food & drink POI counts per district; public mirrors raced in parallel, cached 24h, with an editorial fallback.
- **Reddit** — public JSON search for `r/indonesia` and `r/bandung` (best effort; often 403).
- **Manual signals** — public article links or pasted text from social media / review platforms, with a robots-aware article scraper.

See [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md) for the full registry, dataset, licenses, and research rules.

## Methodology in brief

- **Direct COGS per portion** = ingredients + wastage% + packaging + labor + utilities + overhead.
- **Net profit per portion** = selling price − direct COGS − (platform fee% + other variable%) × selling price.
- **Target-margin price** = direct COGS ÷ (1 − fee% − target margin%).
- **Break-even** = monthly fixed costs ÷ contribution margin per portion.
- **Opportunity score** = 40% trend score + 35% best location score + 25% margin score (gross margin% × 1.6, capped at 100).
- **Location score** = weighted sum of eight 0–100 components (population, growth, buyer segment fit, traffic, competition, rent affordability, access, delivery). Weights adapt to selected sales channels and budget.

Full formulas, weights, and design details are in [`docs/PRD.md`](docs/PRD.md) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Project structure

```text
pasarpilot/
├── docs/
│   ├── PRD.md                  # Product requirements, formulas, API, requirements
│   ├── ARCHITECTURE.md         # System design, data flow, extension guides
│   ├── DATA-SOURCES.md         # Source registry, BPS dataset, research rules
│   └── screenshots/
├── scripts/build.ts            # Bun.build frontend production build
├── src/
│   ├── shared/                 # Pure shared code (alias `~/shared/...`)
│   │   ├── types.ts            # Domain & API types
│   │   ├── format.ts           # IDR / number / date formatting
│   │   ├── cogs.ts             # COGS, pricing, break-even, scenarios (pure)
│   │   ├── location.ts         # 8-component district scoring (pure)
│   │   ├── data/bandung.ts     # 30 districts: BPS 2024 + editorial indices
│   │   ├── data/categories.ts  # 11 category playbooks + benchmarks
│   │   ├── llm/presets.ts      # Provider presets + URL builders
│   │   ├── research/sources.ts # 29-source registry
│   │   └── analysis/           # brief normalization, local engine, report assembly
│   ├── server/
│   │   ├── app.ts              # Elysia app factory (routes, validation, SSE)
│   │   ├── schemas.ts          # TypeBox request schemas
│   │   ├── dev.ts              # Bun dev server (Elysia API + Bun HTML bundler)
│   │   ├── index.ts            # Bun production server (API + static dist/web)
│   │   ├── static.ts           # Static serving + SPA fallback
│   │   ├── db/                 # bun:sqlite schema + reports/cache/meta repositories
│   │   └── services/
│   │       ├── analysis.ts     # Orchestrator: research → location → AI → COGS → report
│   │       ├── llm/            # Provider client, prompt, JSON sanitizer
│   │       └── research/       # RSS, Google News, Trends, Overpass, scraper, signals
│   └── web/
│       ├── index.html          # Bun HTML entry
│       ├── main.tsx            # React root + nuqs adapter
│       ├── App.tsx             # App state wiring, routing, toast
│       ├── theme.ts            # Material UI theme
│       ├── router.ts           # Tiny History API router
│       ├── api/client.ts       # Typed fetch + SSE client
│       ├── store/              # Zustand stores (app, analysis, reports, settings)
│       ├── lib/                # settings storage, AI mode pill logic
│       └── components/         # AppShell, HomePage, ReportPage, tabs, SettingsDrawer…
├── tests/                      # 80 tests across 7 files (bun:test)
├── .env.example
├── package.json
└── tsconfig.json               # `~/*` → `./src/*`
```

The **`~/` import alias** maps to `src/` and is respected by TypeScript, the Bun runtime, `bun build`, and `bun test`. Example: `import { computeCogs } from '~/shared/cogs'`.

## Scripts and tests

| Command | Description |
| --- | --- |
| `bun run dev` | Single dev server (`bun --hot src/server/dev.ts`): Elysia API + React frontend via Bun's HTML bundler at `http://localhost:8787`. |
| `bun run build` | Bundles `src/web/index.html` into `dist/web` with `Bun.build` (minified JS/CSS, fonts, favicon). |
| `bun run start` | Production server: Elysia API + static `dist/web` at `http://localhost:8787`. |
| `bun run typecheck` | TypeScript strict type-check (`tsc --noEmit`). |
| `bun test` | 80 tests: COGS math, location scoring, RSS/Trends/Overpass/robots/scraper, SQLite repositories, LLM adapters against a mock server, AI JSON sanitizer, orchestrator with mock AI, Elysia API validation/persistence/SSE. |
| `bun run check` | `typecheck` + all tests. |

Browser QA (headless Chrome) covers home → loading → report, all seven tabs, deep links such as `/reports/:id?tab=pricing`, price editing and reset, district selection, settings drawer, history, sources, and mobile layouts at 390 px with zero horizontal overflow.

## Security, privacy, and limits

- **Local-first:** the server is meant for localhost. Non-local `Origin` headers are rejected (403). Do not expose port 8787 publicly without a proxy and authentication.
- **API keys:** keys entered in the UI are sent per request from the browser to the local server and then to the chosen provider; they are never persisted server-side or logged. Browser keys live in `localStorage` (or `sessionStorage` when "remember" is off).
- **Scraper:** only public http/https URLs, private/local addresses blocked (SSRF guard), `robots.txt` respected (longest match, specific user-agent group wins), no login/paywall/CAPTCHA bypass, timeouts and cache enforced.
- **Social platforms:** TikTok, Instagram, X, and Google Maps are not scraped automatically (login walls / terms). Findings are added as manual signals.
- **Google News RSS** is a public feed for personal reading; use an official news API for large-scale commercial products.
- **Planning estimates, not advice.** Ingredient prices, editorial indices, and projections need field validation. Reports are not financial, legal, or licensing advice.
- **Scope:** Bandung City only. Other West Java cities are on the roadmap.

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements, user stories, functional requirements, methodology, data model, API, risks, roadmap.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architecture, request flow, database schema, AI merge rules, extension guides (providers, sources, categories, cities).
- [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md) — source registry, credibility framework, 30-district dataset, research ethics and licenses.
