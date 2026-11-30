# Convex Dataset Upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove mock network data, persist education CSVs (and later operational CSVs) via a Settings upload into Convex, and drive the globe/country views from that backend.

**Architecture:** Convex owns all datasets. Client parses CSVs and replaces table contents in batches. Country indicators feed a derived country list + globe layers; schools/cases/inventory/etc. stay empty until uploaded. Types stay in `src/data/types.ts`; mock arrays are deleted.

**Tech Stack:** React 19, Vite, Convex 1.51, papaparse (CSV), vitest (unit tests for parsers/mappers)

**Spec:** `docs/superpowers/specs/2026-11-28-convex-dataset-upload-design.md`

## Global Constraints

- No mock `COUNTRIES` / `SCHOOLS` / `INITIAL_*` arrays in the running app
- Upload path is Settings UI only (no CLI seed as primary ingestion)
- Re-upload of a dataset type **replaces** that table’s rows
- `CountryCode` becomes `string` (ISO3 from CSVs), not the old KE|CO|IN|PH|PL union
- Empty operational tables show: `No data yet — upload a dataset in Settings.`
- Globe layers with no backend signal are disabled, not filled with invented numbers
- Keep nav groups, `LAYER_META` labels, and a single Global org client-side

## Review Focus

- CSV with only regional rows (`is_country=False`) — ingest skips them; globe stays empty of regions
- Re-upload of `country_indicators` — prior indicator rows are gone; row count matches new file
- Year with sparse metrics — default year prefers latest year with ≥1 non-null core metric among countries
- School CSV uploaded before indicators — school pins render; country choropleth still empty until indicators upload
- Malformed CSV / wrong headers for selected type — upload aborted with clear error; tables unchanged

---

## File structure

| File | Responsibility |
|------|----------------|
| `convex/schema.ts` | All tables + indexes |
| `convex/countryIndicators.ts` | listYears, listByYear, replaceAll (batched clear+insert) |
| `convex/operational.ts` | list/replace/mutations for schools, cases, inventory, matches, requests, milestones, notifications, cohorts, teamMembers |
| `convex/uploads.ts` | `datasetUploads` log insert + listRecent |
| `src/data/types.ts` | Shared TS types + client constants (nav-related types, LAYER_META, ORGANIZATIONS=[global], REPORTING_PERIODS) |
| `src/lib/csv/parseCountryIndicators.ts` | Map education_combined (+ aliases) → insert docs |
| `src/lib/csv/parseOperational.ts` | Map per operational dataset type → insert docs |
| `src/lib/csv/uploadDataset.ts` | Orchestrate parse → batched Convex replace → log |
| `src/lib/indicators/toCountryRecords.ts` | Aggregate indicator rows → globe/UI country records + centroids |
| `src/lib/geo/iso3.ts` | ISO3 → numeric ISO + lat/lon centroids (static map) |
| `src/components/DatasetUploadPanel.tsx` | Settings upload UI |
| `src/components/EmptyDatasetState.tsx` | Shared empty copy |
| `src/main.tsx` | ConvexProvider |
| `src/App.tsx` | Queries/mutations instead of mock state |
| `src/components/GlobeViewport.tsx` | Props-driven countries/schools/arcs; disable unsupported layers |
| `src/components/GlobalIntelligenceView.tsx` | Convex-derived countries; empty when none |
| `src/components/IntelligenceViews.tsx` | Empty states + Convex data; DatasetUploadPanel in settings |
| `src/data/networkData.ts` | Delete after types/constants moved |
| `package.json` | scripts `convex:dev`, deps papaparse + vitest |

---

### Task 1: Convex schema + provider + types split

**Files:**
- Create: `convex/schema.ts`
- Create: `src/data/types.ts` (move types + `LAYER_META`, `ORGANIZATIONS` with only `{ id: 'global', label: 'Global Education Alliance', countryFilter: 'all' }`, `REPORTING_PERIODS` from `networkData.ts`)
- Modify: `src/main.tsx`
- Modify: `package.json` (add `"convex:dev": "convex dev"`, papaparse, vitest, @types/papaparse)
- Test: `src/data/types.test.ts` (smoke: ORGANIZATIONS length === 1)

**Interfaces:**
- Consumes: existing `.env.local` `VITE_CONVEX_URL`
- Produces: schema tables `countryIndicators`, `schools`, `studentCohorts`, `interventionCases`, `materialInventory`, `redistributionMatches`, `resourceRequests`, `plannerMilestones`, `notifications`, `teamMembers`, `datasetUploads`; `ConvexProvider` wrapping `<App />`

- [ ] **Step 1: Write the failing test**

```ts
import { ORGANIZATIONS } from './types';
import { describe, it, expect } from 'vitest';

describe('client constants', () => {
  it('exposes only the global organization', () => {
    expect(ORGANIZATIONS).toHaveLength(1);
    expect(ORGANIZATIONS[0].id).toBe('global');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/data/types.test.ts`
Expected: FAIL (module/vitest missing or ORGANIZATIONS still multi-org in networkData)

- [ ] **Step 3: Implement schema, types split, ConvexProvider, vitest config**

`convex/schema.ts`: define all tables per spec; `countryIndicators` fields as in spec; operational fields mirror former `networkData` interfaces with `country: v.string()`; indexes `by_code`, `by_year`, `by_code_year` on indicators; `by_country` on schools.

`main.tsx`:
```ts
import { ConvexProvider, ConvexReactClient } from 'convex/react';
const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);
createRoot(...).render(<ConvexProvider client={convex}><App /></ConvexProvider>);
```

Add `vitest.config.ts` with `environment: 'node'`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/data/types.test.ts`
Expected: PASS

- [ ] **Step 5: Deploy schema**

Run: `npx convex dev --once`
Expected: schema push succeeds against linked deployment

- [ ] **Step 6: Commit**

```bash
git add convex/schema.ts src/data/types.ts src/data/types.test.ts src/main.tsx package.json package-lock.json vitest.config.ts
git commit -m "feat: add Convex schema and wire ConvexProvider"
```

---

### Task 2: Country indicator replace API + CSV parser

**Files:**
- Create: `convex/countryIndicators.ts`
- Create: `convex/uploads.ts`
- Create: `src/lib/csv/parseCountryIndicators.ts`
- Create: `src/lib/csv/uploadDataset.ts` (country path only first)
- Test: `src/lib/csv/parseCountryIndicators.test.ts`

**Interfaces:**
- Consumes: schema `countryIndicators`, `datasetUploads`
- Produces:
  - `api.countryIndicators.listYears` → `number[]`
  - `api.countryIndicators.listByYear` args `{ year: number }` → docs[]
  - `api.countryIndicators.clearAll` → `null`
  - `api.countryIndicators.insertBatch` args `{ rows: CountryIndicatorInsert[] }` → `{ inserted: number }`
  - `parseCountryIndicatorsCsv(text: string): CountryIndicatorInsert[]` (skips `isCountry === false`; coerces numbers; drops empty codes)
  - `uploadCountryIndicators(text, mutations): Promise<{ rowCount: number }>` — clearAll, then insertBatch in chunks of 200, then `uploads.log`

- [ ] **Step 1: Write the failing test**

```ts
it('parses education_combined headers and skips non-countries', () => {
  const csv = `Entity,Code,is_country,Year,out_of_school_male,out_of_school_female,out_of_school_total,learning_adjusted_years_school,pct_no_formal_education,pct_some_formal_education,primary_net_enrol_male,primary_net_enrol_female,secondary_net_enrol_male,secondary_net_enrol_female,tertiary_gross_enrol_male,tertiary_gross_enrol_female
Afghanistan,AFG,True,2017,100,200,300,4.87,2,98,0.5,0.4,0.3,0.2,0.1,0.05
World,OWID_WRL,False,2017,1,1,2,,,,,,,`;
  const rows = parseCountryIndicatorsCsv(csv);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ code: 'AFG', year: 2017, outOfSchoolTotal: 300, learningAdjustedYears: 4.87 });
});

it('rejects CSV missing Code or Year columns', () => {
  expect(() => parseCountryIndicatorsCsv('Entity,Foo\nA,1')).toThrow(/Code|Year/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/csv/parseCountryIndicators.test.ts`
Expected: FAIL — `parseCountryIndicatorsCsv` not defined

- [ ] **Step 3: Implement parser + Convex functions**

`insertBatch` args validator matches parser output field names. `clearAll` paginates deletes. `uploads.log({ datasetType, filename, rowCount, status })`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/csv/parseCountryIndicators.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add convex/countryIndicators.ts convex/uploads.ts src/lib/csv/
git commit -m "feat: country indicator CSV parse and Convex replace API"
```

---

### Task 3: Settings Upload dataset panel

**Files:**
- Create: `src/components/DatasetUploadPanel.tsx`
- Create: `src/components/EmptyDatasetState.tsx`
- Modify: `src/components/IntelligenceViews.tsx` (settings section: mount panel; remove `INITIAL_TEAM_MEMBERS` / `DATA_SOURCE_PIPELINES` mock usage → empty/query)
- Test: `src/lib/csv/uploadDataset.test.ts` (mock mutations)

**Interfaces:**
- Consumes: `parseCountryIndicatorsCsv`, `api.countryIndicators.*`, `api.uploads.*`
- Produces: `<DatasetUploadPanel />` with dataset type select including `country_indicators` (+ operational types wired in Task 5); file input; progress/error; lists `api.uploads.listRecent`
- Copy empty state: `No data yet — upload a dataset in Settings.`

- [ ] **Step 1: Write the failing test**

```ts
it('uploadCountryIndicators clears then inserts in batches of 200', async () => {
  const clearAll = vi.fn(async () => null);
  const insertBatch = vi.fn(async ({ rows }) => ({ inserted: rows.length }));
  const log = vi.fn(async () => null);
  const rows = Array.from({ length: 450 }, (_, i) => ({
    entity: `C${i}`, code: `C${String(i).padStart(3, '0')}`, isCountry: true, year: 2020, uploadedAt: 0,
  }));
  // stub parse to return rows OR pass pre-parsed path — test the orchestrator with rows argument
  await replaceCountryIndicators({ rows, clearAll, insertBatch, log, filename: 't.csv' });
  expect(clearAll).toHaveBeenCalledOnce();
  expect(insertBatch).toHaveBeenCalledTimes(3); // 200+200+50
  expect(log).toHaveBeenCalledWith(expect.objectContaining({ rowCount: 450, datasetType: 'country_indicators', status: 'ok' }));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/csv/uploadDataset.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement upload orchestrator + DatasetUploadPanel + wire Settings**

On wrong headers: catch, show error, do not call clearAll. On success: show inserted count.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/lib/csv/`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/DatasetUploadPanel.tsx src/components/EmptyDatasetState.tsx src/components/IntelligenceViews.tsx src/lib/csv/
git commit -m "feat: Settings dataset upload panel"
```

---

### Task 4: Derive countries for globe + strip country mocks

**Files:**
- Create: `src/lib/geo/iso3.ts` (ISO3→{ lat, lon, numeric })
- Create: `src/lib/indicators/toCountryRecords.ts`
- Modify: `src/App.tsx` — `useQuery(api.countryIndicators.listYears)`, year state (default latest), `listByYear`, derive countries; schools/cases/etc. from queries (may be empty)
- Modify: `src/components/GlobeViewport.tsx` — accept `countries` / `schools` / `matches` props; remove hard-coded `arcCoords` and direct `COUNTRIES`/`SCHOOLS` imports; disable layers without signal
- Modify: `src/components/GlobalIntelligenceView.tsx` — use derived countries; empty state when none
- Modify: `src/components/Sidebar.tsx`, `TopBar.tsx` — import from `types.ts`
- Test: `src/lib/indicators/toCountryRecords.test.ts`

**Interfaces:**
- Consumes: indicator docs for one year; `iso3Lookup(code)`
- Produces: `toCountryRecords(rows): CountryRecord[]` where:
  - `code` = ISO3
  - `name` = entity
  - `lat`/`lon` from centroid map (skip row if unknown code)
  - `riskScore` from normalized `outOfSchoolTotal` or inverse enrolment when present, else `0`
  - `performanceIndex` from `learningAdjustedYears` scaled (×10, clamp 0–100) when present, else `0`
  - `attendanceRate` from mean of available primary/secondary net enrolment fields when present, else `0`
  - school/resource fields `0` / empty until school data exists
- Globe layer enablement: `dropout_risk`, `performance`, `attendance` enabled when corresponding metric exists on any country; `resource_*`, `reusable_materials`, `intervention_coverage`, `sustainability_coverage` disabled until `schools.length > 0`
- Arcs: from `matches` + school lat/lon only; no hard-coded coords

- [ ] **Step 1: Write the failing test**

```ts
it('maps indicator row to CountryRecord using centroid', () => {
  const countries = toCountryRecords([
    { entity: 'Kenya', code: 'KEN', isCountry: true, year: 2017, outOfSchoolTotal: 1000, learningAdjustedYears: 7.5, primaryNetEnrolMale: 80, primaryNetEnrolFemale: 82 },
  ]);
  expect(countries[0].code).toBe('KEN');
  expect(countries[0].name).toBe('Kenya');
  expect(countries[0].lat).toBeCloseTo(0.02, 0); // from iso3 map
  expect(countries[0].performanceIndex).toBeGreaterThan(0);
});

it('omits codes missing from centroid map', () => {
  expect(toCountryRecords([{ entity: 'X', code: 'ZZZ', isCountry: true, year: 2017 }])).toEqual([]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/indicators/toCountryRecords.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement mapper, iso3 centroids (include all ISO3 countries commonly in OWID files), rewire App/Globe/GlobalIntelligence**

Default year: `listYears` sorted desc, pick first year where `listByYear` has ≥1 row with any of `outOfSchoolTotal | learningAdjustedYears | primaryNetEnrolMale` non-null (query helper `api.countryIndicators.defaultYear` allowed if cleaner).

- [ ] **Step 4: Run tests + typecheck**

Run: `npx vitest run src/lib/indicators/ && npm run lint`
Expected: PASS / noEmit clean for touched files

- [ ] **Step 5: Commit**

```bash
git add src/lib/geo src/lib/indicators src/App.tsx src/components/GlobeViewport.tsx src/components/GlobalIntelligenceView.tsx src/components/Sidebar.tsx src/components/TopBar.tsx
git commit -m "feat: drive globe and KPIs from Convex country indicators"
```

---

### Task 5: Operational Convex API + empty screens + operational CSV types

**Files:**
- Create: `convex/operational.ts` (or split if unwieldy — prefer one module)
- Extend: `src/lib/csv/parseOperational.ts`, `uploadDataset.ts`, `DatasetUploadPanel` type list
- Modify: `App.tsx` handlers → Convex mutations (`updateCaseStatus`, `createCase`, `advanceMatch`, `fulfillRequest`, `toggleMilestone`, `addMilestone`, `markNotificationsRead`)
- Modify: `IntelligenceViews.tsx` — wrap list UIs with `EmptyDatasetState` when arrays empty; remove remaining mock imports
- Test: `src/lib/csv/parseOperational.test.ts`

**Interfaces:**
- Consumes: operational schema tables
- Produces: `list*` queries returning `Doc[]`; `replaceAll(datasetType, rows)` clear+batch; UI mutations matching current App handlers
- CSV column maps (header → field) documented as comments in `parseOperational.ts`; required columns per type throw like country parser
- Dataset types in panel: `schools | student_cohorts | intervention_cases | material_inventory | redistribution_matches | resource_requests | planner_milestones`

- [ ] **Step 1: Write the failing test**

```ts
it('parses schools CSV into SchoolRecord-shaped rows', () => {
  const csv = `id,name,country,region,lat,lon,students,attendance,performance,resourceAvailability,sustainabilityCoverage,risk,materials,shortages,interventions
SCH-1,Test,KEN,Rift,-0.3,36.1,100,90,80,70,60,high,10,None,0`;
  const rows = parseSchoolsCsv(csv);
  expect(rows[0]).toMatchObject({ id: 'SCH-1', country: 'KEN', risk: 'high', students: 100 });
});

it('rejects schools CSV missing lat', () => {
  expect(() => parseSchoolsCsv('id,name,country\n1,A,KEN')).toThrow(/lat/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/csv/parseOperational.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement operational Convex module, parsers, wire mutations + empty states**

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/lib/csv/`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add convex/operational.ts src/lib/csv src/App.tsx src/components/IntelligenceViews.tsx src/components/DatasetUploadPanel.tsx
git commit -m "feat: operational tables, empty states, and CSV upload types"
```

---

### Task 6: Delete mock data + final verification

**Files:**
- Delete: `src/data/networkData.ts` (after all imports point at `types.ts` / Convex)
- Grep-clean any remaining mock imports
- Modify: `src/components/IntelligenceViews.tsx` data-sources view → show `datasetUploads` recent list instead of `DATA_SOURCE_PIPELINES`
- Test: `src/data/noMockData.test.ts`

**Interfaces:**
- Produces: zero exports of mock arrays; app boots with empty indicators until upload

- [ ] **Step 1: Write the failing test**

```ts
it('networkData mock module is gone', async () => {
  await expect(import('./networkData')).rejects.toThrow();
});
```

- [ ] **Step 2: Run to verify fail or adjust if file still exists**

Run: `npx vitest run src/data/noMockData.test.ts`
Expected: FAIL while file still exists (import succeeds) — then delete file and expect PASS via rejects

Alternative assertion if dynamic import won’t reject on missing in Vite:
```ts
it('has no INITIAL_ or COUNTRIES mock exports in src/data', () => {
  const fs = require('fs');
  const text = fs.readFileSync('src/data/types.ts', 'utf8');
  expect(text).not.toMatch(/INITIAL_CASES|export const COUNTRIES/);
  expect(fs.existsSync('src/data/networkData.ts')).toBe(false);
});
```

Use the filesystem assertion form.

- [ ] **Step 3: Delete `networkData.ts`, fix stragglers, show uploads on data-sources view**

- [ ] **Step 4: Full verify**

Run: `npx vitest run && npm run lint && npx convex dev --once`
Expected: all PASS; schema OK

Manual check: open Settings → upload `education_combined.csv` as `country_indicators` → globe shows countries for default year; Cases/Inventory empty states visible.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove mock network data; verify Convex-backed app"
```

---

## Self-review notes

- Spec coverage: schema, upload UI, replace semantics, globe from backend, empty ops screens, no CLI seed, mock removal — Tasks 1–6.
- Review Focus items pinned in Tasks 2–4 tests (skip non-countries, batch replace + log, centroid omit, layer disable via Task 4 implementation + country mapper tests).
- `CountryCode` → `string` applied in Task 1 types and all later parsers.
