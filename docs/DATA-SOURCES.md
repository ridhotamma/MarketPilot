# Data Sources & Methodology

MarketPilot works for any business model and any location. It uses free, public sources only — no paid APIs, no login-walled scraping, and no embedded city-specific dataset.

## 1. Source registry

| Source                               | Category             | Access method                                                             | What it contributes                                                              | Caveats                                                                                                                                                             |
| ------------------------------------ | -------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google News RSS                      | News & media         | Free RSS search queries, region-aware (`hl=en-XX`, `gl=XX`, `ceid=XX:en`) | Recent news signals relevant to the idea, template, and location                 | Public RSS for personal reading; use an official news API at commercial scale.                                                                                      |
| Google Trends                        | Search trends        | Free daily trends RSS (`geo=<regionCode>`)                                | Trending search keywords matching the idea, plus regional context                | Region code defaults to `US`; availability varies by country.                                                                                                       |
| OpenStreetMap (Nominatim + Overpass) | Maps & place data    | Free geocoding + Overpass count query (4 public mirrors raced)            | Coordinates, localized display name, activity POI counts, and transit POI counts | Data © OpenStreetMap contributors (ODbL). Public services can be busy; missing areas fall back to the neutral baseline. Cached 30 days (geocode) / 24 h (Overpass). |
| Reddit public JSON                   | Community            | Public search JSON across `r/smallbusiness` and `r/entrepreneur`          | Community discussions matching the idea                                          | Best-effort; Reddit often returns 403, in which case the source is skipped without failing research.                                                                |
| World Bank Open Data                 | Official / reference | Manual reference link                                                     | Free global macro/development context                                            | Reference only — not fetched automatically in this version.                                                                                                         |
| Manual signals                       | Community            | User pastes an article link or text                                       | Reviews, social findings, field notes, or articles                               | Public links are scraped with `robots.txt` respected. TikTok, Instagram, X, and Google Maps are not scraped automatically.                                          |

Sources are listed in `src/server/modules/research/domain/source-registry.ts`. Every report records per-source status (`ok`, `empty`, `error`, `skipped`) and counts.

## 2. How location research works

1. Candidate areas come from the optional `areas` list in the brief, or default to the primary `location` string.
2. Each candidate is geocoded with OpenStreetMap Nominatim.
3. An Overpass query counts two generic groups inside a 2.5 km radius:
   - **Activity POIs:** `shop`, `amenity`, `office`, `leisure`, `tourism`.
   - **Transit POIs:** `public_transport`, `highway=bus_stop`, `railway`.
4. Counts are normalized relative to the candidate set and converted into four 0–100 components:
   - `marketActivity` — relative local activity POI volume.
   - `competition` — competitive room (higher activity lowers room).
   - `access` — relative transit POI volume.
   - `audienceFit` — combined activity, access, and channel-fit heuristic.
5. Component weights adapt to the brief’s selected channels (`online`, `in-person`, `delivery`, `partnerships`) and budget (smaller budgets put more weight on access).
6. Areas without live observations use an explicit **neutral 50/100 baseline** on all four components. Reports call this out in UI and data notes.

Scores are relative to the user’s candidate areas, not official statistics or absolute market size. Always validate foot traffic, rent, access, and local regulations in person.

## 3. Business-model templates

`src/shared/data/templates/catalog.ts` defines 9 generic templates:

`food-beverage`, `retail`, `ecommerce`, `local-services`, `professional-services`, `saas`, `education`, `creative`, `general`.

Each template provides an editable starting point: price band, suggested price, target margin, daily volume scenarios, a cost-model draft (cost items, packaging, labor, utilities, overhead, wastage, fees), personas, offer ideas, differentiators, branding ideas, search terms, and validation hooks.

Amounts are **currency-agnostic planning placeholders in neutral numeric units** and are displayed without a hardcoded symbol. Replace them with real local quotes before making decisions. The UI explicitly tells users to verify 2–3 real quotes.

## 4. Relevance and noise filtering

- Tokenizer removes English filler words and common Indonesian connectors; generic business words are ignored.
- Query weight profile: idea tokens 3, template keywords 1.8 (phrases 2.4), synonyms 0.9–1.1.
- News relevance requires at least one strong match in the title; snippets contribute 30%; crime/accident/fire/clickbait noise stories are rejected.
- Deduplication is by normalized title; signals are ranked by relevance + recency; max 40 signals kept.

## 5. Research ethics and limits

- Only public pages; `robots.txt` respected with longest-match rules; no login, paywall, or CAPTCHA bypass.
- No TikTok, Instagram, X, or Google Maps scraping — use manual signals for those findings.
- Google News RSS is for personal reading; use an official API at commercial scale.
- AI output is grounded in supplied data but can be wrong — verify citations and numbers.
- Cost inputs and location indices are planning estimates, not financial, legal, licensing, or permit advice.

## 6. Maintenance checklist

- Re-verify source endpoints/notes in `source-registry.ts` when providers change their public feeds.
- Keep template placeholder amounts internally consistent when editing `src/shared/data/templates/catalog.ts`; `tests/economics.test.ts` checks baseline sanity across every template.
- Run `bun run check` after data edits; `tests/location.test.ts` and `tests/research.test.ts` cover generic scoring and pipeline behavior.
