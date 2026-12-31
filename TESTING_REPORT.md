# FileSure — QA & Testing Report

**Date:** 2026-12-31  
**Project:** FileSure — Indian Company Registry Search  
**Dataset:** `public/data/companies.csv` (600 fictional Indian companies; untouched source copy at `src/data/companies.csv`)  
**Repository:** `https://github.com/Soumyakhandelwal06/FileSure` (`HEAD` at commit `343b915`; 5 audit fixes currently uncommitted locally)

> **Evidence legend used throughout this report**
> - **PASS** — Executed directly (automated Vitest test, Node validation script, `vite preview`, or `vite build`) and matched expected behaviour.
> - **FAIL (Known Limit)** — Executed directly and fell outside the calibrated threshold/vocabulary boundary; documented transparently without artificial workarounds.
> - **BLOCKED** — Could not be executed in this environment due to missing tooling (`Chrome DevToolsActivePort` unavailable for automated browser inspection).
> - **NOT PERFORMED** — Outside automated reach here (e.g., live Vercel dashboard check, real-GPU WebGL FPS profiling).

---

## 1. Project Overview

| Attribute | Verified Value |
| :--- | :--- |
| **Application Name** | FileSure (`filesure-company-search` v1.0.0) |
| **Purpose** | Client-side Indian company registry search by current legal name, previous registered name (`old_name`), or 21-character CIN |
| **Dataset Size** | 600 company records (`61,117` bytes, 601 lines incl. header) |
| **Frontend & UI** | React `^19.1.0`, React DOM `^19.1.0`, Vite `^6.3.5` (ESM JavaScript), Tailwind CSS v4 (`@tailwindcss/vite` `^4.1.7`), Lucide React `^0.511.0`, Framer Motion `^15.0.3`, Three.js `^0.188.0` |
| **Data & Search** | PapaParse `^5.7.2`, Fuse.js `^7.5.0` |
| **Testing** | Vitest `^3.1.4` (`vitest run`) |
| **Typography** | `Manrope` (headings), `Inter` (UI/body), `IBM Plex Mono` (CINs & technical identifiers) |

### Architecture Summary

- **`src/data/loadCompanies.js`** — Fetches `/data/companies.csv` dynamically with `AbortController`, guards against empty files and SPA HTML fallbacks, parses headers via PapaParse (`header: true`, `skipEmptyLines: 'greedy'`), preserves raw identifiers/display text, and derives lookup/filter fields (`cinNormalized`, `stateCode`, `companyType`, `incorporatedYear`, `nameNormalized`, `nameCore`, `oldNameNormalized`, `oldNameCore`).
- **`src/search/classifyQuery.js`** — Classifies queries into `empty`, `invalid` (`too_long`, `no_searchable_chars`, `too_short_cin`), `cin` (full or partial; strips optional `CIN:` prefix and punctuation), `boilerplate_only`, or `text`.
- **`src/search/searchEngine.js`** — Deterministic tiered matching (`byCin` O(1) exact lookup → partial CIN → exact/core current name → exact/core former name → prefix → substring → two-stage Fuse.js fuzzy matching: strict `threshold: 0.26, score <= 0.28`; zero-result recovery `threshold: 0.30, score <= 0.38`), deduplicated by `cinNormalized`, followed by non-mutating state/status filtering and live facet calculation.
- **`src/search/ranking.js`** — Defines `MATCH_TIERS`, `MATCH_LABELS`, and deterministic comparators (`relevance`, `name`, `name_desc`, `newest`, `oldest`, `capital_desc`).
- **`src/hooks/`** — `useCompanies.js` (async fetch + retry), `useCompanySearch.js` (`useDeferredValue`, memoized Fuse indexes, filter-only `clearFilters`), `useCountUp.js` (once-only viewport KPI count-up).
- **`src/components/`** — 19 active components including `Header`, `SearchBar`, `ExampleQueries`, `StatsStrip`, `FilterBar`, `CompanyTable` (`md+`), `CompanyCard` (mobile), `CompanyDetailDrawer`, `SearchGuideModal`, `CorporateNetwork3D` (lazy-loaded desktop-only Three.js), `CorporateNetworkFallback`, `HighlightText`, `StatusBadge`, `InitialState`, `LoadingState`, `EmptyState`, `ErrorState`, `ErrorBoundary`, `FileSureLogo`.

---

## 2. Dataset Validation (`public/data/companies.csv`)

Verified by cross-checking `parseCompaniesCsv()` against an independent raw `Papa.parse()` pass over `public/data/companies.csv` and byte-comparing against `src/data/companies.csv` and `dist/data/companies.csv`:

| Check | Result |
| :--- | :--- |
| File integrity (`src/` == `public/` == `dist/`) | Identical (`61,117` bytes, `601` lines, UTF-8, LF, 0 non-ASCII) |
| Total data rows (excluding header) | **600** (0 skipped rows) |
| Columns (7) | `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr` |
| Missing `company_number` / `name` / `state` / `incorporated` / `status` / `paid_up_capital_inr` | **0** each |
| Missing `old_name` | **510 / 600 (85.0%)** — mapped safely to `null` |
| Populated `old_name` (renamed entities) | **90 / 600 (15.0%)** — single value per row (0 multi-value rows) |
| Duplicate `company_number` (CIN) | **0** (600 unique) |
| Duplicate exact `name` | **132** distinct names across **308 rows (51.3%)** |
| Invalid `incorporated` dates / invalid `paid_up_capital_inr` | **0** / **0** |
| Non-standard CINs (failing `^U\d{5}[A-Z]{2}\d{4}(PTC\|PLC)\d{6}$`) | **0** (`PTC`: 506, `PLC`: 94; all `U` unlisted) |
| Import warnings generated | **0** |
| Discrepancies vs independent raw CSV parse | **0** (state, status, active, inactive, renamed, and total match exactly) |

### State Distribution (10 States / UTs)

| State / UT | Count | State / UT | Count |
| :--- | :---: | :--- | :---: |
| Uttar Pradesh | 70 | Maharashtra | 60 |
| Delhi | 70 | West Bengal | 57 |
| Gujarat | 67 | Tamil Nadu | 52 |
| Rajasthan | 65 | Kerala | 52 |
| Karnataka | 62 | Telangana | 45 |

### Company Status Distribution (4 Statuses)

| Status | Count | Share |
| :--- | :---: | :---: |
| Active | 339 | 56.5% |
| Amalgamated | 91 | 15.2% |
| Strike Off | 85 | 14.2% |
| Under Liquidation | 85 | 14.2% |
| **Inactive total (non-Active)** | **261** | **43.5%** |

*Dataset anomalies preserved faithfully without fabrication: 36 of 45 Telangana (`TG`) records carry pre-2014-06-02 incorporation dates; 1 public company (`U18229DL2008PLC138497`) has paid-up capital `300000` INR (below the pre-2015 ₹5L public minimum). All 600 values are exact multiples of `100,000` INR.*

---

## 3. Search Functionality Testing (Actually Executed)

### A. Exact Company-Name Search

| Test ID | Test query | Expected result | Actual result | Status |
| :--- | :--- | :--- | :--- | :---: |
| EX-01 | `Chandika Textiles Private Limited` | Exact matches ranked #1 | `n=5`, `#1`: `U48131KA2018PTC181652 Chandika Textiles Private Limited` (`Current Name`, score `0.000`) | **PASS** |
| EX-02 | `chandika textiles private limited` | Case-insensitive exact #1 | `n=5`, `#1`: `U48131KA2018PTC181652` (`Current Name`, score `0.000`) | **PASS** |
| EX-03 | `  Chandika   Textiles   Private   Limited  ` | Extra whitespace normalized | `n=5`, `#1`: `U48131KA2018PTC181652` (`Current Name`, score `0.000`) | **PASS** |
| EX-04 | `Chandika. Textiles, (Private) - Limited!` | Punctuation ignored | `n=5`, `#1`: `U48131KA2018PTC181652` (`Current Name`, score `0.010`) | **PASS** |
| EX-05 | `Chandika Textiles Pvt Ltd` | `Pvt Ltd` → `Private Limited` | `n=5`, `#1`: `U48131KA2018PTC181652` (`Current Name`, score `0.010`) | **PASS** |
| EX-06 | `Girnar Infra India Ltd` | Matches `(India)` & `Ltd` | `n=3`, `#1`: `U75355DL2019PLC103562 Girnar Infra (India) Limited` (`Current Name`, score `0.010`) | **PASS** |
| EX-07 | `Tarangini. Chemicals, (India) - Pvt. Ltd.` | Heavy punctuation + abbrev | `n=5`, `#1`: `U63994GJ2001PTC120139 Tarangini Chemicals (India) Private Limited` (`Current Name`, score `0.010`) | **PASS** |

### B. Typo-Tolerant Search

| Test ID | Test query | Expected result | Actual result | Status |
| :--- | :--- | :--- | :--- | :---: |
| TY-01 | `yashodep agro` *(1-char sub)* | `Yashodeep Agro` #1 | `n=7`, `#1`: `U43645GJ2005PLC112878 Yashodeep Agro India Limited` (`Close Match`, score `0.163`) | **PASS** |
| TY-02 | `yashodp agor` *(2-char missing)* | `Yashodeep Agro` #1 | `n=7`, `#1`: `U43645GJ2005PLC112878` (`Close Match`, score `0.375`, recovery pass) | **PASS** |
| TY-03 | `harbrly electrcals` *(multi-char)* | `Harbourly Electricals` #1 | `n=7`, `#1`: `U53661WB1995PLC121783 Harbourly Electricals India Limited` (`Close Match`, score `0.282`) | **PASS** |
| TY-04 | `westbrok textles` *(multi-char)* | `Westbrooke Textiles` #1 | `n=3`, `#1`: `U42714GJ2022PTC149594 Westbrooke Textiles India Private Limited` (`Close Match`, score `0.306`) | **PASS** |
| TY-05 | `bluepek software` *(missing char)* | `Bluepeak Software` #1 | `n=4`, `#1`: `U33447KL1989PTC101507 Bluepeak Software India Private Limited` (`Close Match`, score `0.141`) | **PASS** |
| TY-06 | `chandiika textiles` *(extra char)* | `Chandika Textiles` #1 | `n=5`, `#1`: `U39395MH1999PTC101781 Chandika Textiles India Private Limited` (`Close Match`, score `0.130`) | **PASS** |
| TY-07 | `cahndika textiles` *(transposed)* | `Chandika Textiles` #1 | `n=5`, `#1`: `U39395MH1999PTC101781` (`Close Match`, score `0.220`) | **PASS** |
| TY-08 | `blupeaek software` *(transposed)* | `Bluepeak Software` #1 | `n=4`, `#1`: `U33447KL1989PTC101507` (`Close Match`, score `0.220`) | **PASS** |
| TY-09 | `quilon packagng` *(extra+missing)* | `Quillon Packaging` #1 | `n=3`, `#1`: `U54976MH1996PTC143292 Quillon Packaging Private Limited` (`Close Match`, score `0.241`) | **PASS** |
| TY-10 | `sahyad` *(partial brand)* | `Sahyadriya` entities #1 | `n=24`, `#1`: `U67253KL2000PLC174802 Sahyadriya Agro Limited` (`Current Name`, score `0.085`) | **PASS** |
| TY-11 | `manth logi` *(partial multi-token)* | `Manthan Logistics` #1 | `n=7`, `#1`: `U10578RJ2006PTC147813 Manthan Logistics Private Limited` (`Current Name`, score `0.185`) | **PASS** |
| TY-12 | `everln fods` *(3 deletions on 11-char)* | `Everline Foods` former hit | `n=0` (Fuse score `0.399 > 0.38` recovery cutoff — kept strict to prevent wrong-entity matches) | **FAIL (Known Limit)** |
| TY-13 | `girnar infrstructure` *(word form)* | `Girnar Infra` | `n=0` (CSV uses `Infra`, not `Infrastructure`; no synonym expansion configured) | **FAIL (Known Limit)** |

### C. Previous-Name Search (`old_name`)

| Test ID | Test query | Expected result | Actual result | Status |
| :--- | :--- | :--- | :--- | :---: |
| PN-01 | `Everline Foods Pvt Ltd` | `U91543WB1991PTC100411` (`Former Name`) | `n=1`, `Quillon Agro India Private Limited` (`old=Everline Foods Pvt Ltd`, score `0.000`) | **PASS** |
| PN-02 | `Everline Foods Private Limited` | Matches abbrev `old_name` | `n=1`, `U91543WB1991PTC100411` (`Former Name`, score `0.000`) | **PASS** |
| PN-03 | `everline food` | Partial former match | `n=1`, `U91543WB1991PTC100411` (`Former Name`, score `0.055`) | **PASS** |
| PN-04 | `evrline foods` | Mid-word typo former match | `n=1`, `U91543WB1991PTC100411` (`Former Name (Close)`, score `0.163`) | **PASS** |
| PN-05 | `evrelin foods` | Transposed typo former match | `n=1`, `U91543WB1991PTC100411` (`Former Name (Close)`, score `0.355`) | **PASS** |
| PN-06 | `Rangoliya Steels Private Limited` | Current #1, then 3 former | `n=4`, `#1`: `U64631GJ2023PTC103973 Rangoliya Steels India Private Limited` (`Current Name`, score `0.000`), followed by 3 former hits | **PASS** |

### D. CIN Search

| Test ID | Test query | Expected result | Actual result | Status |
| :--- | :--- | :--- | :--- | :---: |
| CN-01 | `U26441RJ1988PLC100137` | Sole exact CIN #1 | `n=1`, `Bluepeak Infra India Limited` (`CIN Match`, score `0.000`) | **PASS** |
| CN-02 | `u26441rj1988plc100137` | Lowercase exact CIN | `n=1`, `U26441RJ1988PLC100137` (`CIN Match`, score `0.000`) | **PASS** |
| CN-03 | `U26441 RJ 1988 PLC 100137` | Spaced exact CIN | `n=1`, `U26441RJ1988PLC100137` (`CIN Match`, score `0.000`) | **PASS** |
| CN-04 | `U26441-RJ-1988-PLC-100137` | Hyphenated exact CIN | `n=1`, `U26441RJ1988PLC100137` (`CIN Match`, score `0.000`) | **PASS** |
| CN-05 | `CIN: U26441RJ1988PLC100137` | Prefixed label exact CIN | `n=1`, `U26441RJ1988PLC100137` (`CIN Match`, score `0.000`) | **PASS** |
| CN-06 | `U63241-UP-2023-PTC-100000!` | Hyphens + trailing punct | `n=1`, `U63241UP2023PTC100000 Chandika Textiles Private Limited` (`CIN Match`, score `0.000`) | **PASS** |
| CN-07 | `U26441RJ1988PLC100138` | 1-digit-off full CIN → 0 hits | `n=0`, `kind=cin`, no fuzzy wrong hit | **PASS** |
| CN-08 | `100137` | Sequence suffix partial CIN | `n=1`, `U26441RJ1988PLC100137` (`CIN Partial`, score `0.100`) | **PASS** |
| CN-09 | `MH1991` | State + year partial CIN | `n=3`, `#1`: `U61825MH1991PTC101233` (`CIN Partial`, score `0.260`) | **PASS** |
| CN-10 | `PLC` | Entity-type partial CIN | `n=94`, `#1`: `U84305KL1999PLC108905` (`CIN Partial`, score `0.320`) | **PASS** |

### E. Similar-Company Distinction

| Test ID | Test query | Expected result | Actual result | Status |
| :--- | :--- | :--- | :--- | :---: |
| SM-01 | `Devgiri Chemicals Private Limited` | All 5 exact CINs kept distinct (+ 1 former) | `n=6`, 5 unique exact-name CINs + 1 former-name match (`#1`: `U52469TN2007PTC116303`) | **PASS** |
| SM-02 | `Aarohan` | Zero bleed into close brand `Manthan` (Levenshtein 3) | `n=19`, `#1`: `U67246MH2007PTC135483 Aarohan Agro Private Limited`, 0 `Manthan` hits | **PASS** |

---

## 4. Filtering & Sorting Tests (Actually Executed)

| Test ID | Scenario | Expected | Actual | Status |
| :--- | :--- | :--- | :--- | :---: |
| FL-01 | All 10 states individually | Sum = `600`, 0 state leaks | `MH=60`, `UP=70`, `TG=45`, etc. Total = `600` | **PASS** |
| FL-02 | All 4 statuses individually | Sum = `600`, 0 status leaks | `Active=339`, `Amalgamated=91`, `Strike Off=85`, `Under Liquidation=85`. Total = `600` | **PASS** |
| FL-03 | `Maharashtra` + `Active` | Intersection only | `n=32` | **PASS** |
| FL-04 | `Chandika` + `Uttar Pradesh` | Search + state | `n=4` | **PASS** |
| FL-05 | `Chandika` + `Active` | Search + status | `n=10` | **PASS** |
| FL-06 | `Everline Foods Pvt Ltd` + `West Bengal` + `Active` | Search + state + status | `n=1` (`U91543WB1991PTC100411`) | **PASS** |
| FL-07 | `Everline Foods Pvt Ltd` + `Kerala` + `Strike Off` | 0 results, `hiddenByFiltersCount=1`, all facet counts 0 | `results=[]`, `totalMatches=1`, `hiddenByFiltersCount=1` | **PASS** |
| FL-08 | Filter reset (`clearFilters`) | Clears state & status, preserves `query` | Verified in `useCompanySearch.js` (*inspected*) + `searchEngine` immutability (*tested with `Object.freeze`*) | **PASS** |
| SR-01 | `relevance` / `name` (A–Z) | `Aarohan Agro Limited` … `Zephyrus Trading Private Limited` | Verified exact match; source array unmutated | **PASS** |
| SR-02 | `name_desc` (Z–A) | Reverse of A–Z | Verified (`asc[0].name === desc.at(-1).name`) | **PASS** |
| SR-03 | `newest` / `oldest` | `2024-12-17` … `1985-01-05` & inverse | Verified exact ordering | **PASS** |
| SR-04 | `capital_desc` | `49900000` (`Kaveriya Infra Private Limited`) first | Verified non-increasing order | **PASS** |

---

## 5. Pagination Tests

| Test ID | Scenario | Method | Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| PG-01 | Slice all 600 records by `PAGE_SIZE = 20` | Vitest test (`searchEngine.test.js`) | 30 pages, `600` unique CINs, `0` duplicates, `0` gaps | **PASS** |
| PG-02 | Initial page (`visibleCount = 20`) & `Load 20 more` | Code inspection (`src/App.jsx`) | `results.slice(0, visibleCount)`, increments by `PAGE_SIZE`, shows `Showing 1–N of Total` | **PASS (Inspected)** |
| PG-03 | Pagination reset on query/filter/sort change | Code inspection (`src/App.jsx`) | `useEffect` resets `visibleCount` to `PAGE_SIZE` | **PASS (Inspected)** |
| PG-04 | Clicking `Load more` repeatedly in real browser DOM | Requires Chrome | Not executed in browser | **BLOCKED** |

---

## 6. Edge-Case Testing (Actually Executed)

| Test ID | Test query / scenario | Expected behaviour | Actual behaviour | Status |
| :--- | :--- | :--- | :--- | :---: |
| EC-01 | `""` (empty) | Return 600 records, `kind=empty` | `n=600`, `kind=empty` | **PASS** |
| EC-02 | `"     "` (whitespace only) | Treated as empty | `n=600`, `kind=empty` | **PASS** |
| EC-03 | `"xkjqwzpplmvbnr"` (gibberish) | 0 results, no fake fallback | `n=0`, `kind=text` | **PASS** |
| EC-04 | `"a".repeat(500)` (very long) | `invalid` (`too_long`), 0 results | `n=0`, `kind=invalid`, `reason=too_long` | **PASS** |
| EC-05 | `"!@#$%^&*()"` (special chars) | `invalid` (`no_searchable_chars`), no crash | `n=0`, `kind=invalid`, `reason=no_searchable_chars` | **PASS** |
| EC-06 | `"चाँदिका"` (Devanagari Unicode) | Safe handling, 0 results | `n=0`, `kind=text`, no error | **PASS** |
| EC-07 | `"café"` (accented Unicode) | Safe handling, 0 results | `n=0`, `kind=text`, no error | **PASS** |
| EC-08 | `"日本語"` (CJK Unicode) | Safe handling, 0 results | `n=0`, `kind=text`, no error | **PASS** |
| EC-09 | `"U12345XX9999ZZZ000000"` (invalid CIN) | Treated as full CIN, 0 hits | `n=0`, `kind=cin`, `isFullCin=true` | **PASS** |
| EC-10 | `"1"` (single digit) | `invalid` (`too_short_cin`), helpful hint | `n=0`, `kind=invalid`, `reason=too_short_cin` | **PASS** |
| EC-11 | 200 rapid sequential queries | Fast, deterministic, no crash | Completed cleanly (< `1500ms` threshold; Vitest suite runs all 17 edge tests in `256ms`) | **PASS** |
| EC-12 | Missing `state` / `status` CSV cells | Safe `'Unknown'` fallback | Mapped to `'Unknown'`, filterable cleanly | **PASS** |
| EC-13 | CSV load failures (HTTP `404`, `500`, network error, empty file, HTML fallback, missing columns, unclosed quote) | Descriptive error thrown | All 7 simulated failure modes rejected with clear messages | **PASS** |

---

## 7. Responsive Testing

Automated Chrome viewport testing was **BLOCKED** in this environment (`ENOENT: .../Google/Chrome/DevToolsActivePort`). Below reflects **source-code inspection only**:

| Viewport | Status | Source-Verified Layout Rules |
| :--- | :---: | :--- |
| `375px` (mobile) | **BLOCKED (Inspected)** | Compact `h-14` header, stacked hero, full-width `SearchBar`, horizontal `.no-scrollbar` example rail, stacked filters, single-col `CompanyCard` grid (`md:hidden`), bottom-sheet detail drawer, no Three.js download (`useIsDesktop` guard) |
| `430px` (large mobile) | **BLOCKED (Inspected)** | Same mobile card layout, comfortable horizontal padding (`px-4`), `overflow-x: hidden` on `body` |
| `768px` (tablet) | **BLOCKED (Inspected)** | Seamless static `CorporateNetworkFallback` (`hidden sm:block lg:hidden`), adaptive `CompanyTable` (`hidden md:block`, `min-w-[780px]`, `Incorporated`/`Capital` revealed at `lg+`), 4-col `StatsStrip` |
| `1024px` (laptop) | **BLOCKED (Inspected)** | Lazy-loaded `CorporateNetwork3D` mounted (`min-width: 1024px`), 12-col 7/5 hero split, full `CompanyTable` columns visible (`min-w-[980px]`) |
| `1280px` / `1440px` / `1920px` | **BLOCKED (Inspected)** | Centered `max-w-[1360px]` container with `xl:px-10`, balanced `<colgroup>` table (`38% / 23% / 12% / 10% / 8% / 9%`), inline `PTC`/`PLC` badge at `xl+` |

---

## 8. UI, Accessibility & Performance Findings

- **Keyboard navigation & focus:** Verified in code — `/` focuses search input, `Escape` closes `CompanyDetailDrawer` and `SearchGuideModal`, focus moves inside open dialog and restores on close, and **Tab / Shift+Tab focus trap** added to both dialogs during the audit.
- **Accessible labels & live regions:** Explicit `<label>` / `sr-only` / `aria-label` across search input, clear button, filter selects, copy-CIN buttons, and `Details` buttons; `role="status" aria-live="polite" aria-atomic="true"` on result count; `role="alert"` on invalid query and error banner.
- **Reduced motion:** `<MotionConfig reducedMotion="user">` wraps the root; CSS `@media (prefers-reduced-motion: reduce)` disables shimmer and hero blur drift; `CorporateNetwork3D` and `useCountUp` both honor `prefers-reduced-motion`.
- **WebGL lifecycle *(Inspected)*:** Uses `InstancedMesh`, `LineSegments`, `pixelRatio` capped at `2`, `IntersectionObserver` loop pause, `visibilitychange` pause, `webglcontextlost` fallback, and full geometry/material/renderer disposal on unmount. Desktop-only lazy chunk prevents mobile downloads.
- **Measured Node timings *(Actually Tested)*:**
  - CSV parse (`600` rows): **`16.68 ms`**
  - Fuse.js dual-index build: **`2.46 ms`**
  - 100 mixed queries: **`avg 1.59 ms`**, **`max 4.17 ms`**
- **Security audit (`npm audit --omit=dev`):** **`0 vulnerabilities`**. Zero `innerHTML`, `dangerouslySetInnerHTML`, `eval`, or unescaped `new RegExp(userInput)`.
- **Browser console errors / real-GPU WebGL FPS:** **NOT PERFORMED** (Chrome DevTools unavailable).

---

## 9. Bugs Discovered & Fixes Applied

| Bug ID | Issue | Severity | Root cause | Fix implemented | Retest result |
| :--- | :--- | :---: | :--- | :--- | :---: |
| BUG-01 | `stateCode` parsed as `"P2"` instead of `"UP"` | **High** | Off-by-one `cinNormalized.slice(7, 9)` in `loadCompanies.js` | Changed to `cinNormalized.slice(6, 8)` + regression test over all 600 rows | **PASS** |
| BUG-02 | `"U63241-UP-2023-PTC-100000!"` returned 0 results | **Medium** | Trailing `!` bypassed CIN regex classification | Added `extractCinCandidate()` punctuation stripping in `classifyQuery.js` | **PASS** |
| BUG-03 | `"CIN: U26441RJ1988PLC100137"` returned 0 results | **Medium** | Leading `CIN:` label forced `text` classification | Stripped optional leading `cin[:\s#\-_/]*` prefix in `classifyQuery.js` | **PASS** |
| BUG-04 | Single digit (`"1"`) produced unexplained 0 results | **Medium** | Fell into `text` search with no hint | Classified single digit as `invalid` / `too_short_cin` with explicit guidance | **PASS** |
| BUG-05 | Multi-char typos (`yashodp agor`, `harbrly electrcals`, `westbrok textles`) returned 0 hits | **Medium** | Manual `MAX_FUZZY_SCORE = 0.28` clipped valid zero-FP Fuse.js matches | Switched to two-stage adaptive Fuse.js (`0.28` strict; `0.38` recovery only when 0 hits) | **PASS** |
| BUG-06 | `Strike Off` / `Under Liquidation` rows showed green `Former Name` & status chips | **Medium** | Emerald reused for both match provenance and active status | Reserved emerald strictly for `Active` status & copy check; blue for `Former Name`/match provenance; amber for `Under Liquidation` | **PASS (Inspected)** |
| BUG-07 | Dialogs lacked `Tab` focus trap; background scrolled | **Medium** | Missing scroll lock, focus restore, and `Tab` cycling | Added body scroll lock, focus-on-open/restore, and `Tab`/`Shift+Tab` trap to `CompanyDetailDrawer.jsx` & `SearchGuideModal.jsx` | **PASS (Inspected)** |
| BUG-08 | `Name (Z–A)` descending sort missing | **Medium** | Only ascending `name` comparator implemented | Added `name_desc` in `ranking.js` and `Name (Z–A)` option in `FilterBar.jsx` + Vitest test | **PASS** |
| BUG-09 | Copy-CIN `setTimeout` leaked on unmount | **Low** | Timeout handle not stored or cleared | Tracked with `useRef` and cleared on unmount in `CompanyCard.jsx`, `CompanyTable.jsx`, `CompanyDetailDrawer.jsx` | **PASS (Inspected)** |
| BUG-10 | Mobile downloaded Three.js despite `display: none` | **Low** | `hidden lg:block` still mounted lazy component | Added `useIsDesktop()` (`min-width: 1024px`) mount guard in `App.jsx` | **PASS (Build verified)** |

*Additional cleanup performed during audit: removed unused `typescript`, `@types/react`, `@types/react-dom` devDependencies and unused `src/components/DatasetSummary.jsx`.*

---

## 10. Final Test Summary

| Suite / Category | Executed | Passed | Failed / Known Limit | Blocked |
| :--- | :---: | :---: | :---: | :---: |
| Automated Vitest suite (`npm test`) | 66 | 66 | 0 | 0 |
| Scripted & documented matrix (EX: 7, TY: 13, PN: 6, CN: 10, SM: 2, FL: 8, SR: 4, EC: 13) | 63 | 61 | 2 *(TY-12, TY-13)* | 0 |
| Live browser visual/responsive/GPU checks | 0 | 0 | 0 | 6 *(viewports + WebGL FPS + live Load More DOM)* |

- **Critical (P0) outstanding issues:** **0**
- **Remaining limitations:**
  1. Very short queries with 3+ deletions (`everln fods`, Fuse score `0.399 > 0.38`) intentionally return no results to avoid wrong-entity suggestions.
  2. Full word synonyms (`"Infrastructure"` vs `"Infra"`) are not expanded.
  3. Live Chrome screenshot verification across all 7 viewports has not been executed automatically in this environment.
  4. `ai-chats/` conversation exports are not yet present in the repository (submission deliverable).
  5. Live Vercel deployment status is not directly verifiable from this environment.
  6. The 5 latest audit fix files (`ranking.js`, `FilterBar.jsx`, `CompanyDetailDrawer.jsx`, `SearchGuideModal.jsx`, `searchEngine.test.js`) and this `TESTING_REPORT.md` are **uncommitted locally**.

---

## 11. Production Build Verification

**Verification date:** 2026-12-31  
**Commands executed:**

```bash
npm test          # 66 passed (3 test files: searchEngine 41, edgeCases 17, searchRelevance 8) in 640ms
npm run build     # vite build — passed in 2.51s, 0 errors
npm audit --omit=dev  # found 0 vulnerabilities
```

**Production bundle (`dist/`):**

| Asset | Size | Gzip | Notes |
| :--- | :---: | :---: | :--- |
| `dist/index.html` | `1.17 kB` | `0.58 kB` | Entry HTML |
| `dist/assets/index-Cu1S8Ca5.css` | `39.81 kB` | `8.11 kB` | Tailwind CSS v4 + design system |
| `dist/assets/vendor-react-D1xUDp0C.js` | `4.22 kB` | `1.58 kB` | React vendor chunk |
| `dist/assets/vendor-search-Ck2LcpAo.js` | `46.11 kB` | `16.62 kB` | Fuse.js + PapaParse |
| `dist/assets/vendor-motion-20rRC7zS.js` | `179.46 kB` | `63.67 kB` | Framer Motion |
| `dist/assets/index-3hKtNio7.js` | `294.06 kB` | `87.93 kB` | App code + Lucide icons |
| `dist/assets/CorporateNetwork3D-BhlFd9xs.js` | `558.54 kB` | `140.39 kB` | Desktop-only lazy Three.js chunk (0 kB on mobile) |
| `dist/data/companies.csv` | `61.12 kB` | — | Byte-for-byte match with `public/data/companies.csv` |

**Build warning:** Rollup emitted the standard `> 500 kB` chunk-size advisory solely for the lazy-loaded desktop-only `CorporateNetwork3D` chunk (Three.js).

**Production preview HTTP check (`npx vite preview --port 4173 --strictPort`):**
- `GET /` → `200 text/html`
- `GET /data/companies.csv` → `200 text/csv` (`61,117` bytes)
- `GET /companies/U26441RJ1988PLC100137` → `200 text/html` (SPA refresh fallback)

*Deployment to Vercel is **not** claimed as verified from this environment.*
