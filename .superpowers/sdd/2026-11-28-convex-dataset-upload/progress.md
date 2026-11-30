# SDD ledger — plan: docs/superpowers/plans/2026-11-28-convex-dataset-upload.md

Ruling: Work in place on main — user said continue; no native worktree tool; bash scripts fail on this Windows host (REGDB_E_CLASSNOTREG). Cost if wrong: WIP lands on main until finished/branched.

Ruling: Drive SDD ledger/todos manually — task-start/task-done bash scripts unavailable. Cost if wrong: weaker automation only.

Pre-flight:
- T1 produces schema/types/provider → T2–T6 consume: OK
- T2 produces parse+replace+uploads → T3–T4 consume: OK
- T3 produces DatasetUploadPanel → T5 extends types: OK
- T4 produces toCountryRecords/globe props → T6 cleanup: OK
- T5 produces operational API → T6 cleanup: OK

Task 1: complete (commits 4630d97..6605d4a, tests: vitest types.test.ts → PASS)


Task 2: complete (commits 6605d4a..3e2be08, tests: vitest parseCountryIndicators.test.ts → PASS)

Task 3: Ruling: uploadDataset.test passed immediately — replaceCountryIndicators shipped in Task 2; Task 3 RED skipped for orchestrator. Cost if wrong: no second RED proof for batching.

Task 3: complete (commits 3e2be08..739be5b, tests: vitest src/lib/csv/ → PASS)

Task 4: Ruling: operational App state emptied (no Convex ops API yet); IntelligenceViews may still import SCHOOLS/COUNTRIES from networkData until Tasks 5–6. Texture choropleth uses countries snapshot at globe mount; live markers follow props. Cost if wrong: stale texture highlight until remount.

