# LEARNFLOW ↔ Convex + Dataset Upload

**Date:** 2026-11-28  
**Status:** Approved  
**Size:** Project

## Intent

Remove all hard-coded mock network data from LEARNFLOW. Persist real education indicator CSVs in the existing Convex deployment (`veracious-meerkat-958`). Drive the globe and country-level intelligence from that backend. Keep school / case / inventory / redistribution / related screens in the product, but empty until the user uploads matching datasets — through one in-app upload flow so data is never double-ingested via a separate seed script.

## Why

The app is demo-only today (`src/data/networkData.ts`). Convex is installed and env-linked but unused. The user has country/year CSVs ready now and will have operational (school-level) CSVs later; one Settings upload path should handle both so they upload each file once.

## Goals

- Wire React to Convex (`ConvexProvider`, queries/mutations).
- Define a full schema: country indicators + empty operational tables matching current UI shapes.
- Settings → **Upload dataset**: pick type, choose CSV, ingest into Convex (replace or merge per type rules below).
- Globe and country KPIs read only from Convex indicator data (no mock countries/schools).
- Operational screens render empty states when tables are empty; become live when data is uploaded.
- Delete / stop importing mock arrays from `networkData.ts` (keep shared TypeScript types / nav constants only as needed).

## Non-goals

- Auth / multi-tenant permissions (demo stays open).
- Auto-deriving schools from country indicators.
- Rebuilding the visual design system.
- Seeding data via CLI as the primary path (upload UI is the path).
- Perfect historical coverage UX for every year 1820–present (default to a recent year; year filter is allowed).

## Anti-goals

- Shipping with mock schools/cases/inventory still pretending to be real.
- Requiring the user to upload the same CSV twice (once manually now, once later via UI).
- Globe markers that ignore Convex and keep hard-coded KE/CO/IN/PH/PL arcs/coords when backend has different countries.

## Constraints

- Convex already linked: `VITE_CONVEX_URL` in `.env.local`.
- `education_combined.csv` alone is ~10k rows; uploads must batch (client parse + batched mutations, or file storage + action). Builder picks the reliable pattern under Convex limits.
- CSVs use ISO3 codes (`AFG`, `KEN`); globe geometry uses numeric ISO from `world-atlas`. Need a code ↔ geometry mapping (builder: static ISO3→numeric map or centroid table).
- Operational CSVs are not available yet; schema must accept them later without rewrite.

## Approaches considered

| # | Approach | Tradeoff | Decision |
|---|----------|----------|----------|
| 1 | Indicators + empty operational tables + Settings upload | More schema upfront; one upload path forever | **Chosen** |
| 2 | Indicators only; stub operational UI client-side | Faster now; schema/wiring redo later | Rejected |
| 3 | Indicators + seed tiny fake school network | Keeps mock data in product | Rejected |

**Upload addition (user):** Settings (or similar) **Upload dataset** button so CSVs go in once through the app — no parallel seed script as the ingestion path.

## Design

### 1. Convex schema

**`countryIndicators`** (from Downloads CSVs; prefer ingesting `education_combined.csv` as the canonical country file; other four files are optional/redundant if combined is uploaded)

| Field | Type | Notes |
|-------|------|--------|
| entity | string | Country/region name |
| code | string | ISO3 |
| isCountry | boolean | Filter regions if needed |
| year | number | |
| outOfSchoolMale/Female/Total | number? | |
| learningAdjustedYears | number? | |
| pctNoFormalEducation / pctSomeFormalEducation | number? | |
| primary/secondary/tertiary enrolment by sex | number? | Match combined CSV columns |
| uploadedAt | number | |

Index: by `code`, by `year`, by `code_year` (unique logical key for upsert).

**Operational tables** (empty until upload; fields mirror current `networkData.ts` records):

- `schools`
- `studentCohorts`
- `interventionCases`
- `materialInventory`
- `redistributionMatches`
- `resourceRequests`
- `plannerMilestones`
- `notifications`
- `teamMembers` (optional; settings users)
- `datasetUploads` — audit log: filename, datasetType, rowCount, uploadedAt, status

Config-ish constants that are not “mock network truth” may remain client-side: nav groups, layer labels, org switcher labels — or move to a thin `appConfig` table later. **Builder call:** keep nav/layer meta client-side; do not fake COUNTRIES/SCHOOLS.

### 2. Dataset types (Settings upload picker)

User selects type, then picks a `.csv` file:

| Type | Target table(s) | Expected identity |
|------|-----------------|-------------------|
| `country_indicators` | `countryIndicators` | Headers compatible with `education_combined` (map known aliases from the other four CSVs if uploaded alone) |
| `schools` | `schools` | Columns mapped to `SchoolRecord` |
| `student_cohorts` | `studentCohorts` | … |
| `intervention_cases` | `interventionCases` | … |
| `material_inventory` | `materialInventory` | … |
| `redistribution_matches` | `redistributionMatches` | … |
| `resource_requests` | `resourceRequests` | … |
| `planner_milestones` | `plannerMilestones` | … |

**Replace vs merge (builder call, stated here):** For a given dataset type, upload **replaces** that table’s rows (clear then insert) so re-uploads are idempotent and the user doesn’t accumulate duplicates. Log the run in `datasetUploads`.

**Template hint:** Settings shows a short “expected columns” note per type so future school CSVs match.

### 3. Upload pipeline

```
Settings → choose dataset type → choose CSV
  → client parses CSV (papaparse or equivalent)
  → validate headers for type
  → call Convex mutation(s) in batches (or generateUploadUrl → action parse)
  → write datasetUploads log
  → UI shows success / row count / errors
```

No CLI seed required for the Downloads CSVs. After ship, user uploads `education_combined.csv` once via Settings; globe lights up.

### 4. Frontend wiring

- `main.tsx`: `ConvexProvider` with `VITE_CONVEX_URL`.
- Replace `useState` seeded from `INITIAL_*` with `useQuery` / `useMutation`.
- Mutations that today only flip local state (case status, fulfill request, etc.) become Convex mutations; no-ops gracefully when empty.
- Remove imports of mock arrays; delete or gut `networkData.ts` data exports.

### 5. Globe + global intelligence

- Country markers / choropleth values come from `countryIndicators` for a selected year (default: latest year that has non-null metrics across a reasonable share of countries — **builder call**).
- Layer metrics remap to available indicator fields, e.g.:
  - dropout / out-of-school → `outOfSchoolTotal` (or rate derived if possible)
  - performance → `learningAdjustedYears`
  - attendance / enrolment → primary/secondary net enrolment averages
  - resource / sustainability / shortages layers → hidden or disabled until school/inventory data exists (**builder call:** disable layers that have no backend signal rather than invent numbers)
- School pins and redistribution arcs: only render when `schools` / `redistributionMatches` have data; otherwise country-only globe.
- Hard-coded arc coordinate arrays in `GlobeViewport` removed; arcs derived from school lat/lon when matches exist.
- Country directory / KPIs: aggregate from indicators for selected year; empty copy when no upload yet.

### 6. Operational screens

- Query their tables; if empty, show a single clear empty state: “No data yet — upload a dataset in Settings.”
- Do not fall back to mock data.

### 7. Settings UI

- Existing settings content plus:
  - **Upload dataset** control (type select + file input + upload button)
  - Recent uploads list from `datasetUploads`
  - Optional: clear-table action per type (builder: include if cheap)

## What’s left to the builder

- Exact batch size / Convex action vs client-batch choice
- ISO3 ↔ lat/lon (or ISO numeric) mapping source for globe placement
- Exact column alias map for the four non-combined CSVs
- Year-default heuristic
- Which globe layers disable without school data
- Empty-state copy and minor layout
- Whether `organizations` / reporting periods stay client-only filters or become tables

## Success

- No mock schools/cases/inventory in the running app.
- User uploads `education_combined.csv` once in Settings → globe and country views reflect that data.
- Later school CSV upload via the same control populates operational screens and school globe layers without schema rewrite.
- Refresh keeps data (Convex persistence).
