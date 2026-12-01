# Integration wave 6b log

Starting commit: 1bfe853f (claude/integration-wave5b). Baseline `pnpm -r typecheck` exit=0, 0 errors.

One line per merge: branch, branch commit, merge commit, conflicted files, exit codes, fixes.

| # | Branch | Branch commit | Merge commit | Conflicted files | Exit codes | Fixes / notes |
|---|---|---|---|---|---|---|
| 1 | claude/sec-6b-wording | e248dd12 | 2355fdf7 | none | typecheck 0 (0 TS errors); lines 0; api 5 files 30 tests pass; contract 3 files 15 pass; time-client reader 19 pass; web audit-approved-wording + readersync 19 pass | none; migrations 2143, 2144 do not clash |
| 2 | claude/sec-1-support | 548a39b6 | cb644c42 | packages/api/src/channels/actor.ts, packages/api/src/http/context.ts | typecheck 0; lines 0; api 4 files 83 pass; web 10 files 87 pass | Both sides kept (supportSeatId and address fields; both imports). Migration 954_support_holder.sql: no clash |
| 3 | claude/sec-5-tokens | 01f5428b | bb053a86 | apps/web/src/preboarding/Board.tsx | typecheck 0; lines 0; web 9 files 140 pass | Board.tsx: kept both import sides, dropped demoHash import (sec-5 removed it: FNV hash replaced by SHA-256 digestOf, stricter). Tests b3-candidate-refusal and b3-preboarding-refusal: fixtures switched from demoHash to digestOf (same expectations). Stricter side kept |
| 4 | claude/sec-4-privacy | e3593df4 | a2f22bde | none | typecheck 0; lines 0; web 14 files 211 pass | Auto-merged cleanly |
| 5 | claude/sec-2-signin | 897d0215 | 1fe30a90 | apps/web/src/demo/persist.ts, apps/web/src/demo/state.tsx | typecheck 0; lines 0; touched web 8 files 101 pass; full web unit 717 files 8896 pass 1 skipped exit 0 | persist.ts: kept both OMIT lists (supportId, supportNow, signInCode) and withoutSecrets. Full-suite fixes after merge (found by the full run, not by the touched files): (1) errors.PUNCH_OUTSIDE_EMPLOYMENT text added en+ar (from sec-6b, merge 1); (2) SupportAccess.tsx hard-coded 'Demo Support Engineer' moved to secSupport.demoEngineer en+ar (sec-1); (3) Reports.tsx guard props rejoined so the Suspense sits on line 79 and matches the grandfathered baseline key reports/Reports.tsx:79 (no baseline entry added); (4) seat-switch-in-page.test.ts: helper return type annotated (TS2345), no expectation change |
| 6 | claude/fix-e2e-access | b99e918c | 86ab6d8d | none | typecheck 0; lines 0; web route-guard-refusal 1 file pass (see log tail) | Auto-merged cleanly. New test file route-guard-refusal.test.tsx |
| 7 | claude/fix-e2e-recurring | 7856e403 | 93795450 | none | typecheck 0; lines 0; no unit test file touched by this merge (recurring unit tests run: see log) | Auto-merged cleanly: books/recurring/Page.tsx empty state |
| 8 | claude/fix-e2e-arabic | f85b205e | 03ee71db | none | typecheck 0; lines 0; 26 related web unit files 260 pass | Auto-merged cleanly: CSS (tab rows wrap, table reflow) and perf competency components |
| 9 | claude/b6-time | 814a0c2c | 71ab0d72 | none (docs only: b6-time-closer-report.md, ui-conformance.latest.json auto-merged) | typecheck 0; lines 0; 19 related unit files 178 pass; ui-conformance + leak-routes pass | Head moved to 814a0c2c before merge (brief quoted 7a8e6e3c; merged the current head). Merge is docs only apart from the auto-merged ui-conformance.latest.json |
