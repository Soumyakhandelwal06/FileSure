# FileSure — Indian Company Search

A fast, client-side company search application built for Chartered Accountants, lawyers, business owners, and finance professionals to search a dataset of **600 fictional Indian companies** by current legal name, previous registered name, or CIN.

Built with **React 19**, **Vite 6**, **JavaScript**, **Tailwind CSS v4**, **Fuse.js**, **PapaParse**, and **Lucide React** — with zero backend infrastructure required.

---

## Features

- **Tiered hybrid search engine (`src/search/`)**
  - Exact & partial **CIN / company number** lookup (never fuzzy-matched, so mistyped 21-digit CINs won't return the wrong entity).
  - Exact, core (`brand + sector`), prefix, multi-token, and substring matching across current names and `old_name`.
  - **Two-stage Fuse.js fuzzy matching** tuned against the actual 600-row dataset:
    - Stage 2a (strict: `threshold: 0.26`, `score <= 0.28`) preserves razor-sharp precision on exact/abbreviation queries.
    - Stage 2b (recovery: `threshold: 0.30`, `score <= 0.38`) runs only when zero matches were found, rescuing multi-character typos without polluting normal queries.
  - Handles abbreviations (`Pvt Ltd` ↔ `Private Limited`), punctuation (`(India)` ↔ `India`), extra whitespace, and pasted `CIN:` labels.
- **Disambiguation-first results**
  - Displays current name, match provenance badge (`CIN Match`, `CIN Partial`, `Current Name`, `Former Name`, `Partial Match`, `Close Match`), copyable monospace CIN, entity type (`Private Ltd` / `Public Ltd`), state, incorporation date, paid-up capital (INR), status pill, and former name when available.
  - Slide-over detail drawer (bottom sheet on mobile) with full INR capital and decoded 6-part CIN breakdown.
- **Combined live filtering & sorting**
  - Dynamic **State / UT** (`10`) and **Company status** (`4`) dropdowns populated from the actual CSV with live per-option counts.
  - Filter-only **Clear all filters** action that never overwrites the search query.
  - Sort by relevance, name (A–Z), newest/oldest incorporated, or highest paid-up capital.
- **Complete UI states & accessibility**
  - Initial empty state, loading skeleton, error state with retry, tailored no-results guidance checklist, keyboard shortcut (`/` to search, `Escape` to close modals/drawers), focus restoration, body scroll lock, and `aria-live` result counts.

---

## Architecture Overview

```mermaid
flowchart LR
    CSV["public/data/companies.csv (600 rows)"] --> Loader["PapaParse Loader & Validator (src/data/loadCompanies.js)"]
    Loader --> Dataset["Normalized Dataset + byCin Map + Facets"]
    Dataset --> Hook["useCompanySearch (src/hooks/useCompanySearch.js)"]
    User["Query + State & Status Filters"] --> Hook
    Hook --> Classify["classifyQuery.js (empty / invalid / cin / text)"]
    Classify --> Engine["searchEngine.js (Exact -> Core -> Prefix -> Two-stage Fuse.js)"]
    Engine --> Rank["ranking.js (Deterministic tier + tie-break sort)"]
    Rank --> UI["React UI (SearchBar, FilterBar, CompanyCard, Drawer)"]
```

### Match Ranking Order

1. **Exact CIN** (`byCin` O(1) lookup)
2. **Partial CIN** (prefix > sequence suffix > interior substring)
3. **Exact normalized current `name`** (literal beats normalized)
4. **Exact core current `name`** (strips `india`, `private`, `limited`)
5. **Exact normalized or core `old_name`** (clearly labeled `Former Name`)
6. **Prefix / word-prefix** on current `nameCore`, then `oldNameCore`
7. **Substring / all-token** on current `nameCore`, then `oldNameCore`
8. **Fuse.js fuzzy match** on `nameCore`, then `oldNameCore`

Within each tier, results break ties by score → status order (`Active` → `Under Liquidation` → `Amalgamated` → `Strike Off`) → name (A–Z) → CIN ascending.

---

## Dataset Summary (`public/data/companies.csv`)

- **Total records:** `600` (all unique 21-character unlisted CINs)
- **Active:** `339` (`56.5%`) · **Inactive:** `261` (`Amalgamated: 91`, `Strike Off: 85`, `Under Liquidation: 85`)
- **Renamed (`old_name` populated):** `90` (`510` empty → mapped safely to `null`)
- **Duplicate exact names:** `132` distinct names (`308` records share an exact name with at least one other entity)
- **States / UTs:** `10` (`Uttar Pradesh`, `Delhi`, `Gujarat`, `Rajasthan`, `Karnataka`, `Maharashtra`, `West Bengal`, `Tamil Nadu`, `Kerala`, `Telangana`)

> `src/data/companies.csv` holds the untouched source copy; `public/data/companies.csv` is the identical runtime copy served at `/data/companies.csv` in dev and production builds (`dist/data/companies.csv`).

---

## Project Structure

```text
├── index.html                  # App entry HTML & Google Fonts (Inter, JetBrains Mono)
├── vercel.json                 # Vercel SPA fallback rewrite & CSV response headers
├── vite.config.js              # Vite + React + Tailwind CSS v4 configuration
├── public/
│   └── data/
│       └── companies.csv       # Runtime-served 600-record CSV dataset
└── src/
    ├── main.jsx                # React root wrapped in ErrorBoundary
    ├── App.jsx                 # Page layout, state orchestration, modals/drawers
    ├── components/             # Reusable UI components
    │   ├── CompanyCard.jsx
    │   ├── CompanyDetailDrawer.jsx
    │   ├── EmptyState.jsx
    │   ├── ErrorBoundary.jsx
    │   ├── ErrorState.jsx
    │   ├── ExampleQueries.jsx
    │   ├── FilterBar.jsx
    │   ├── Header.jsx
    │   ├── InitialState.jsx
    │   ├── LoadingState.jsx
    │   ├── SearchBar.jsx
    │   ├── SearchGuideModal.jsx
    │   └── StatusBadge.jsx
    ├── data/
    │   ├── companies.csv       # Untouched source CSV copy
    │   └── loadCompanies.js    # Async fetch + PapaParse validation & normalization
    ├── hooks/
    │   ├── useCompanies.js     # Startup CSV loading hook with abort & retry
    │   └── useCompanySearch.js # Query, filter, sort, and memoized Fuse index state
    ├── search/
    │   ├── classifyQuery.js    # Query classifier (CIN, text, boilerplate, invalid)
    │   ├── ranking.js          # Match tiers, UI labels, deterministic comparators
    │   ├── searchEngine.js     # Hybrid search + two-stage Fuse.js + live facets
    │   └── __tests__/          # 62 Vitest unit, edge-case, and relevance tests
    ├── styles/
    │   └── index.css           # Tailwind CSS v4 theme tokens & base styles
    └── utils/
        ├── constants.js        # Required columns, status order, CIN regex
        ├── format.js           # INR currency & ISO date formatters
        └── normalize.js        # Whitespace, CIN, abbreviation & core normalizers
```

---

## Tech Stack

| Technology | Role |
| :--- | :--- |
| **React 19** | UI rendering, hooks, `useDeferredValue` |
| **Vite 6** | Dev server, static bundling, `public/` asset copying |
| **JavaScript (ESM)** | Application logic with zero build-time TS overhead |
| **Tailwind CSS v4** | Utility-first responsive styling via `@tailwindcss/vite` |
| **Fuse.js** | Two-stage typo-tolerant fuzzy search |
| **PapaParse** | Dynamic CSV header parsing & error reporting |
| **Lucide React** | Clean, consistent SVG icons |
| **Vitest** | Unit, edge-case, and search-relevance testing |

---

## Local Setup

### Prerequisites
- **Node.js** 18+ and **npm**

### Install & Run

```bash
# 1. Clone the repository
git clone https://github.com/Soumyakhandelwal06/FileSure.git
cd FileSure

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Build production assets into `dist/` |
| `npm run preview` | Serve `dist/` locally to verify production output |
| `npm test` | Run all **62** Vitest tests (`searchEngine`, `edgeCases`, `searchRelevance`) |
| `npm run test:watch` | Run Vitest in interactive watch mode |

---

## Deployment on Vercel

This repository is preconfigured for Vercel via `vercel.json`:
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **CSV Path:** `public/data/companies.csv` is copied to `dist/data/companies.csv` and fetched from `/data/companies.csv` (explicitly excluded from the SPA fallback rewrite, with `Content-Type: text/csv; charset=utf-8`).
- **Direct Page Refresh:** All non-asset/non-data routes rewrite to `/index.html` cleanly.

### Steps
1. Push this repository to GitHub (`https://github.com/Soumyakhandelwal06/FileSure`).
2. Go to [vercel.com/new](https://vercel.com/new) and import the `FileSure` repository.
3. Keep the auto-detected **Vite** settings (no environment variables or secrets are required).
4. Click **Deploy**.
5. After deployment, verify:
   - The app loads and displays `600 indexed records`.
   - `https://<your-vercel-domain>/data/companies.csv` returns the CSV file (HTTP `200`, `text/csv`).
   - Refreshing directly on `/` or any nested path loads the application cleanly.

---

## Known Trade-Offs

- **Static client-side dataset:** Ideal for 600 records (~61 KB raw, instant search); for 100k+ records, move search to a backend/index service.
- **Typo tolerance boundary:** Very short queries with 3+ deletions (e.g., `"everln fods"`, Fuse score `0.399 > 0.38`) intentionally return no results instead of loosening the cutoff further and surfacing wrong legal entities.
- **No secrets or external APIs:** Everything runs locally in the browser; no environment variables or API keys are used.
