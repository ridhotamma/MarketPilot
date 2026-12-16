# Data Sources & Research Methodology

MarketPilot uses **only free, public data sources** — no paid APIs, no subscriptions, no scraped login walls. This document lists every source, how it is accessed, its limits, and the official dataset behind the location engine.

## 1. Principles

1. **Free and public only.** RSS feeds, Google News RSS, Google Trends RSS, the public Overpass API, and embedded official statistics.
2. **Credibility hierarchy:** official statistics (BPS) → credible media (detikFood, Kompas, CNN Indonesia, Katadata, Bisnis.com, …) → platforms/aggregators (Google News, Google Trends, OpenStreetMap) → community (Reddit, manual signals). Every source shows its credibility label in the UI.
3. **Labeled estimates.** Population and growth are official BPS figures. Buyer segments, commercial traffic, rent, culinary density, access, and delivery readiness are **editorial planning indices**, clearly labeled as such in reports and UI.
4. **No invented facts.** AI prompts restrict answers to the supplied research data and require citing only existing signal IDs. Deterministic engines compute all COGS, pricing, break-even, and opportunity scores.
5. **Polite, ethical retrieval.** Caching in SQLite, request timeouts, SSRF protection, and robots.txt compliance. No attempts to bypass logins, paywalls, CAPTCHAs, or rate limits.

## 2. Source registry (29 entries)

| #   | Source                                  | Category        | Region    | Credibility    | Access method                                      | Notes                                                                                    |
| --- | --------------------------------------- | --------------- | --------- | -------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | detikFood (`food.detik.com`)            | Food reviews    | National  | Credible media | Direct RSS `food.detik.com/rss`                    | Filtered by idea relevance and noise rules.                                              |
| 2   | Kompas Food (`food.kompas.com`)         | Food reviews    | National  | Credible media | Google News RSS (`site:kompas.com`)                | Mapped via outlet names in results.                                                      |
| 3   | CNN Indonesia                           | Food reviews    | National  | Credible media | Direct RSS `cnnindonesia.com/rss`                  | Keyword filtered (general feed).                                                         |
| 4   | IDN Times Food                          | Food reviews    | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 5   | Popbela Food                            | Food reviews    | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 6   | PergiKuliner                            | Food reviews    | National  | Credible media | Google News RSS                                    | Review pages are not mass-scraped.                                                       |
| 7   | Travelingyuk                            | Food reviews    | National  | Credible media | Google News RSS                                    | Regional food and travel coverage.                                                       |
| 8   | Tribun Jabar                            | Food reviews    | West Java | Credible media | Direct RSS `jabar.tribunnews.com/rss`              | Keyword filtered (general feed).                                                         |
| 9   | Ayo Bandung                             | Food reviews    | Bandung   | Credible media | Google News RSS                                    | —                                                                                        |
| 10  | Hipwee                                  | Food reviews    | National  | Credible media | Direct RSS `hipwee.com/feed`                       | Keyword filtered.                                                                        |
| 11  | Brilio Food                             | Food reviews    | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 12  | Good News From Indonesia                | Business media  | National  | Credible media | Direct RSS                                         | Keyword filtered; SME and creative-economy stories.                                      |
| 13  | Katadata                                | Business media  | National  | Credible media | Direct RSS `katadata.co.id/rss`                    | Keyword filtered.                                                                        |
| 14  | Databoks                                | Business media  | National  | Credible media | Manual reference                                   | Not fetched automatically.                                                               |
| 15  | Kontan                                  | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 16  | Bisnis.com                              | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 17  | Marketeers                              | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 18  | SWA                                     | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 19  | CNBC Indonesia                          | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 20  | Tempo                                   | Business media  | National  | Credible media | Google News RSS                                    | —                                                                                        |
| 21  | BPS Kota Bandung (Statistics Indonesia) | Official data   | Bandung   | Official       | Embedded dataset                                   | 2024 population and growth for 30 districts.                                             |
| 22  | Bandung Open Data                       | Official data   | Bandung   | Official       | Manual reference                                   | Verification and future datasets.                                                        |
| 23  | BPS West Java                           | Official data   | West Java | Official       | Manual reference                                   | Expansion to other cities.                                                               |
| 24  | Wikipedia — Bandung districts list      | Official data   | Bandung   | Community      | Manual reference                                   | Used at build time to validate district names and codes.                                 |
| 25  | Google Trends Indonesia                 | Search trends   | Indonesia | Platform       | Public RSS `trends.google.com/trending/rss?geo=ID` | Daily trending searches.                                                                 |
| 26  | Google News RSS                         | News aggregator | Indonesia | Platform       | Public RSS search (`hl=id&gl=ID&ceid=ID:id`)       | Free feed for personal reading; use an official news API for large-scale commercial use. |
| 27  | OpenStreetMap (Overpass API)            | Maps & POIs     | Bandung   | Community      | POST query, 4 public mirrors raced in parallel     | Data © OpenStreetMap contributors, ODbL. Cached 24h; falls back to editorial baseline.   |
| 28  | Reddit (`r/indonesia`, `r/bandung`)     | Community       | Indonesia | Community      | Public JSON search                                 | Best effort; often returns 403 and is skipped.                                           |
| 29  | Manual signals                          | Community       | Bandung   | Community      | User pastes a link and/or text                     | Public links read with robots.txt respected; login-only content pasted as text.          |

### Automatic vs reference sources

- **Automatic:** direct RSS (6 feeds), Google News RSS (4 queries), Google Trends RSS, Overpass POI counts, Reddit JSON, and manual signals.
- **Embedded:** BPS Kota Bandung district dataset.
- **Reference only:** Databoks, Bandung Open Data, BPS West Java, Wikipedia list (displayed for transparency; not fetched at analysis time).

## 3. Official Bandung City dataset

**Source:** BPS Kota Bandung, _Bandung Municipality in Figures 2025_ (_Kota Bandung Dalam Angka 2025_), Table 3.1.1 — 2024 population and 2020–2024 annual growth by district (2020–2035 population projection). Portal: <https://bandungkota.bps.go.id>.

| Code     | District         | Population 2024 | Growth 2020–2024 (%/yr) | Character (editorial)                                |
| -------- | ---------------- | --------------: | ----------------------: | ---------------------------------------------------- |
| 32.73.01 | Sukasari         |          76,217 |                    0.47 | North-campus area and photogenic food spots          |
| 32.73.02 | Coblong          |         112,164 |                    0.47 | Campus cluster and Dago–Dipatiukur food scene        |
| 32.73.03 | Babakan Ciparay  |         144,970 |                    0.47 | Most populous district and Kopo market hub           |
| 32.73.04 | Bojongloa Kaler  |         122,099 |                    0.64 | Caringin market and dense residential neighborhood   |
| 32.73.05 | Andir            |          98,732 |                    0.68 | Traditional market and dense housing in west Bandung |
| 32.73.06 | Cicendo          |          93,968 |                    0.47 | Station gateway and Paskal food scene                |
| 32.73.07 | Sukajadi         |         102,457 |                    0.47 | Malls and Pasteur–Sukajadi dining scene              |
| 32.73.08 | Cidadap          |          53,639 |                    0.47 | North Bandung, UPI campus, cooler weather            |
| 32.73.09 | Bandung Wetan    |          27,331 |                    0.47 | Upscale district and Riau culinary strip             |
| 32.73.10 | Astana Anyar     |          70,193 |                    0.73 | Wholesale market and legendary street-food strip     |
| 32.73.11 | Regol            |          80,543 |                    0.47 | Wholesale hub and downtown food scene                |
| 32.73.12 | Batununggal      |         117,554 |                    0.47 | Dense housing along the Gatot Subroto corridor       |
| 32.73.13 | Lengkong         |          67,408 |                    0.47 | Classic eateries and Lengkong offices                |
| 32.73.14 | Cibeunying Kidul |         110,427 |                    0.75 | Campuses, offices, and Surapati food scene           |
| 32.73.15 | Bandung Kulon    |         141,347 |                    0.48 | Dense housing and Kopo–Cibuntu food hub              |
| 32.73.16 | Kiaracondong     |         128,908 |                    0.47 | Market and eastern transport hub                     |
| 32.73.17 | Bojongloa Kidul  |          89,551 |                    0.85 | Cibaduyut shoe hub and Kopo food strip               |
| 32.73.18 | Cibeunying Kaler |          68,297 |                    0.47 | Middle-income housing along PHH Mustofa corridor     |
| 32.73.19 | Sumur Bandung    |          34,744 |                    0.47 | Tourism and heritage heart (Braga, Alun-Alun)        |
| 32.73.20 | Antapani         |          83,722 |                    1.47 | Young-family housing and roadside food stalls        |
| 32.73.21 | Bandung Kidul    |          62,100 |                    0.93 | Buah Batu corridor and middle-income housing         |
| 32.73.22 | Buahbatu         |         105,592 |                    1.36 | Buah Batu culinary corridor and middle-upper housing |
| 32.73.23 | Rancasari        |          90,037 |                    1.98 | Fast-growing housing in south-east Bandung           |
| 32.73.24 | Arcamanik        |          83,701 |                    2.17 | Sports complex and growing east Bandung housing      |
| 32.73.25 | Cibiru           |          75,302 |                    1.17 | Campus district around UIN and eastern gateway       |
| 32.73.26 | Ujungberung      |          96,125 |                    2.48 | Historic east Bandung town center                    |
| 32.73.27 | Gedebage         |          45,704 |                    2.51 | Fast-growing area with religious tourism and events  |
| 32.73.28 | Panyileukan      |          41,503 |                    1.06 | Planned housing and eastern gateway                  |
| 32.73.29 | Cinambo          |          26,474 |                    1.15 | Emerging area with Soekarno-Hatta toll access        |
| 32.73.30 | Mandalajati      |          77,354 |                    2.15 | New housing estates along AH Nasution corridor       |
|          | **Total**        |   **2,528,163** |                **0.91** | Bandung City, 167.31 km²                             |

Notes:

- BPS projections differ slightly from civil registry (Dukcapil) totals because of methodology. The app uses the BPS 2024 projection consistently.
- District centroids (latitude/longitude) were resolved once at build time using OpenStreetMap Nominatim (ODbL) and are used to assign POIs and compute distances.
- **Editorial indices (0–100):** buyer segments (`students`, `youngProfessionals`, `families`, `tourists`), `commercialIndex`, `rentIndex`, `foodDensity`, `accessIndex`, `deliveryIndex`, plus hotspots and character notes. They are planning estimates compiled for MarketPilot, not official statistics, and can be replaced by live data in future versions.

## 4. Category benchmarks and COGS assumptions

`src/shared/data/categories/` (`definitions/*.ts`, aggregated by `index.ts`) holds 11 playbooks (10 food categories + general). Each includes an editorial price band (budget / standard / premium), suggested price, target margin, default daily demand scenarios, an ingredient-level COGS draft, three personas, menu ideas, differentiators, branding ideas, validation hooks, and segment weights.

All ingredient prices reflect estimated Bandung market levels for 2025–2026 and are editable in the Pricing & COGS tab. They are not live supplier quotes. Validate 2–3 real suppliers before setting final prices.

## 5. Caching and rate politeness

Cache entries are stored in SQLite table `http_cache` with key `sha256(method:url:body)`.

| Request type                 | TTL        | Notes                                                                     |
| ---------------------------- | ---------- | ------------------------------------------------------------------------- |
| Direct RSS feeds             | 15 minutes | Six feeds fetched in parallel.                                            |
| Google News RSS queries      | 15 minutes | Up to four queries; up to 100 items each, top 10 relevant kept per query. |
| Google Trends RSS            | 30 minutes | Daily trending topics for Indonesia.                                      |
| Article scrape (manual link) | 60 minutes | HTML pages only; max content 6,000 characters.                            |
| robots.txt                   | 6 hours    | Cached through the same SQLite cache.                                     |
| Overpass POI query           | 24 hours   | Cached only if the response parses to ≥ 30 POIs.                          |
| Overpass failure marker      | 45 minutes | Stored in `app_meta`; skips Overpass temporarily after all mirrors fail.  |
| Reddit JSON                  | 30 minutes | Best effort.                                                              |

Failed live requests fall back to stale cached responses when available. Each analysis sends one parallel batch of research requests and caps collected signals at **40**.

## 6. Scraping policy (`src/server/modules/research/domain/scraping-policy.ts`, `infrastructure/article-extractor.ts`, `application/scrape-article.ts`)

- Only `http://` and `https://` URLs without embedded credentials.
- Blocked hosts: `localhost`, `*.localhost`, `*.local`, `0.0.0.0`, `::1`, `metadata.google.internal`, `127.0.0.0/8`, `10.0.0.0/8`, `192.168.0.0/16`, `169.254.0.0/16`, `172.16.0.0/12`.
- `robots.txt` fetched (6h cache) and evaluated per user-agent group: a specific group replaces `*`; within a group the longest matching path wins, with `Allow` winning ties (RFC 9309 style). Wildcards `*` and `$` anchors are supported.
- No JavaScript execution, no login, paywall, or CAPTCHA bypass, no proxy rotation.
- Extraction removes scripts, styles, navigation, headers, footers, asides, and forms; returns title, site name, meta description, publication time, and article paragraphs.

## 7. Social media and review platforms

Automatic scraping of **TikTok, Instagram, X, and Google Maps** is intentionally not implemented because it requires login, violates platform terms, or both. Instead, users can paste up to three **manual signals**:

- a public article or review URL (fetched politely, robots.txt respected), and/or
- pasted text summarizing a social post, Google Maps review, or field observation (max 1,200 characters per signal).

Manual signals receive at least 0.55 relevance and are prioritized in ranking.

## 8. Licenses and attribution

| Data                                 | License / terms                  | Attribution                                                                                |
| ------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------ |
| BPS Kota Bandung statistics          | Public government statistics     | Cite BPS Kota Bandung, _Bandung Municipality in Figures 2025_.                             |
| OpenStreetMap / Nominatim / Overpass | Open Database License (ODbL)     | © OpenStreetMap contributors.                                                              |
| RSS feeds & media articles           | Publisher terms                  | Links always open the original article; headlines/snippets are used for personal research. |
| Google News RSS                      | Public feed for personal reading | Use an official news API for commercial-scale redistribution.                              |
| Google Trends RSS                    | Public feed                      | —                                                                                          |

## 9. Verification checklist for updates

- Re-check BPS Kota Bandung / Open Data Kota Bandung for newer district population tables and update `src/shared/data/bandung/districts.ts`.
- Spot-check ingredient prices at 2–3 Bandung markets/suppliers each quarter and adjust the category definition drafts under `src/shared/data/categories/definitions/`.
- Verify RSS URLs (`bun run dev` → analyze a sample idea and inspect the Sources tab) and update the registry if a feed moves.
- Re-run `bun run check` after data edits; the template sanity test in `tests/cogs.test.ts` and dataset test in `tests/location.test.ts` guard integrity.
- When adding sources, keep descriptions, credibility, and notes accurate and update the registry count in docs/tests if the number changes.
