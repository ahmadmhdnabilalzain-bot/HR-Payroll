STATUS: NOT DONE: the golden shard was not run, the full unit suite was not re-run after the last fix, and the phone renewal spec fails on the starting commit too (not fixed here).

# Walk fixes 13: documents counts, row actions, priorities

Branch: claude/walkfix-13-documents. Demo date 27 October 2026.

## 1. Facts (before)

- Home card "Documents expiring" (`home/board/tiles.ts` `documentsTile`): counted every feed row that is expired or due within 60 days, including company licences and fleet papers. 18 = 4 + 8 + 6.
- Home KPI "Documents expiring, 30 days" (`home/Kpis.tsx`): counted only people's papers (`data.documents()`, which excludes company rows) that were expired or due within 30 days. 9 = 3 + 6.
- Documents expiring list (`people/expiry/Expiring.tsx`, `countExpiries`): every feed row, bands 4 / 8 / 6 / 6, labelled "30 days", "60 days", "90 days" (and pills "Within 30/60/90 days").
- Why they disagree: Home's card and KPI read different row sets (all rows vs people only), and the KPI's "30 days" window included expired papers under a label that did not say so.
- "All 13 priorities" (`home/Columns.tsx` `Decisions`): the number is the count of Home board tiles (`hrBoard`). It linked to `#all-priorities`, a disclosure holding the whole rest of Home, not a list.
- "Waiting for a decision 4": approvals plus sign-off tasks (`home/waiting.ts`).

Demo-data facts (scratch test, not committed): feed 127 rows; company rows expired 1, 30-band 2, 60-band 3, 90-band 3; people expired 3, 30-band 6, 60-band 3, 90-band 3. All rows: 4 / 8 / 6 / 6.

## 2. Numbers before and after

| Figure | Before | After |
| --- | --- | --- |
| Home card figure | 18 "in the next 60 days" | 18 "expired, or due in 60 days" |
| Home card facts | "Expired 4 · 30 days: 8 · 60 days: 6 · 90 days: 6" | "Expired 4 · Next 30 days 8 · 31 to 60 days 6" |
| Home KPI value | 9 | 12 (expired plus next 30 days) |
| Home KPI sub | "12 within 60 days" | "4 expired, 8 in the next 30 days" |
| List bands | 4 / 8 / 6 / 6 | 4 / 8 / 6 / 6 (labels changed) |
| "All N priorities" target | `#all-priorities` (disclosure) | `#/home/priorities` (list) |
| Priorities list | n/a | Waiting for a decision 4 (4 rows); All priorities 13 (13 rows) |

## 3. What changed (file:line)

- `packages/demo-data/src/expiry-bands.ts:1-30` (new): `ExpiryBand`, `BAND_BUCKETS`, `bandCount`, `inBand`. Kept out of the barrel (the barrel is frozen by a test); imported by path `@payroll/demo-data/expiry-bands`.
- `packages/demo-data/src/wpe-expiry.ts:55-66`: `BUCKET_WORD` labels; `bucketOf` comment. Rule unchanged (expired < 0; 0–30; 31–60; 61–90).
- `apps/web/src/demo/data/expiry-types.ts`, `expiry.ts`: expose `bandCount`, `inBand`.
- `apps/web/src/people/expiry/model.ts:184-203`: `BANDS`, `bandTotal`, `inBandRows`, `bandHref`, `bandOfRoute`.
- `apps/web/src/home/board/tiles.ts:165-`: `documentsTile` reads `expiryCounts` and `bandTotal(due-60)`; link `bandHref("due-60")`.
- `apps/web/src/home/board/words.ts`: unit and facts wording.
- `apps/web/src/home/Kpis.tsx:105-145`: KPI reads `bandTotal(due-30)`; link `bandHref("due-30")`; explanation uses the band rows.
- `apps/web/src/demo/live-explain.ts`: `bandExplain` over expiry rows.
- `apps/web/src/people/papers/Papers.tsx:28-33`, `people/expiry/Screens.tsx`: route `#/people/papers/expiring/band/<band>`.
- `apps/web/src/people/expiry/Expiring.tsx:153-`: band filter, band pill names, lede "Showing: {band}.", and B's row actions and aria names (`forWho`, `named`).
- B (sub-agent, haiku): `ui/templates/FilterList.tsx` (`actsWidth`), `ui/templates/templates.module.css` (`.actRow`), `shell/GroupTabs.module.css` (`.tabs` now wraps, no sideways scroll), `pro/ShareWithPro.tsx` (`who` in the accessible name).
- C: `home/priorities.ts` (new, one source for both lists), `home/PrioritiesPage.tsx` (new), `home/Home.tsx` (route), `home/Columns.tsx` (`Decisions` uses `priorityLists`; link target), `home/today/Priorities.tsx` (`showAll`), `home/Approvals.tsx` (`KIND` exported).
- Strings: `i18n/en|ar/swPeopleRest.ts`, `i18n/en|ar/home.ts`.
- `docs/design/visual-v2/text-changes.md`: rows added (Arabic marked NEEDS NATIVE REVIEW).
- Not changed: seeded documents and dates, money figures, who can open any page, the manager Home, "My team today", `apps/web/e2e/golden`.

## 4. Text changed on the default pages (old → new)

Home (HR):
- "Documents expiring, 30 days" → "Expired or due in 30 days" (KPI label)
- "{n} within 60 days" → "{expired} expired, {next} in the next 30 days" (KPI sub); the value 9 → 12
- "in the next 60 days" → "expired, or due in 60 days" (board tile unit)
- "Expired {e} · 30 days: {a} · 60 days: {b} · 90 days: {c}" → "Expired {e} · Next 30 days {a} · 31 to 60 days {b}" (tile facts; 90 days dropped from the facts, still in the list)
- Priorities page (new, reached from "All N priorities"): "Priorities", "All priorities", "Sign-off task", "Needs action", "Watch", "In order", "Nothing needs a look today."

Documents expiring (list):
- "30 days" → "Next 30 days"; "60 days" → "31 to 60 days"; "90 days" → "61 to 90 days" (counts line and pills)
- New: "Expired and next 30 days", "Expired, next 30 days and 31 to 60 days", "Showing: {band}." (only with a band open)

Golden walk: these lines are not edited in `e2e/golden` and will drift there. The controller regenerates goldens.

## 5. Tests

Added:
- `packages/demo-data/tests/expiry-bands.test.ts`: boundaries (expired yesterday, due today, day 30, 31, 60, 61, 90, 91); no overlap across −400..400 days; band sums; total views.
- `apps/web/tests/unit/expiry-home-agree.test.ts` (7 tests): Home card equals list rows for `due-60` (18); facts sum to the figure; KPI `due-30` equals list rows (12) and `urgentCount`; each single band equals its rows; band route names; "the priorities list has 13 rows with 4 decisions"; each priority row has its type, concern, urgency word and href.

Changed (equally specific, reason given):
- `apps/web/tests/unit/home-board.test.ts` "reads-the-figures-from-the-data": facts text to the new named bands; `count` 18 asserted. Reason: wording and bands changed.
- `apps/web/tests/unit/home-board.test.ts` "counts-documents-as-documents-expiring-does": facts text to the new named bands. Reason: same.
- `apps/web/tests/unit/ui-conformance.baseline.json`: `home/Kpis.tsx:49` → `:55`. Reason: the same Suspense site moved; no entry added.
- `apps/web/e2e/home-people-d.spec.ts` "home: spine in five words, four facts, All priorities opens the rest": the link now opens the Priorities page (URL, 13 rows, 4 decisions) instead of expanding `details#all-priorities`. Reason: link target changed as asked. Test title kept.

Not changed: no test skipped, deleted or weakened; no allow-list or baseline entries added; no golden file touched.

## 6. Checks (exit codes)

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck`: 0 (after the last change)
- `pnpm lines` (after `rm -rf apps/web/e2e-progress`, which succeeded): 0
- Unit, first full run before the barrel fix: 1 file failed (`kernel-registry.test.ts`, frozen demo-data barrel: 3 new exports). Fixed by moving the helpers to `expiry-bands.ts`. Full suite NOT re-run after the fix.
- Unit, targeted after the fix (`kernel-registry`, `expiry-feed`, `expiry-home-agree`, `home-board`, `ui-conformance`, `group-tabs`, `kit-tabs`): 0, 7 files, 64 tests passed.
- `packages/demo-data` tests: 0, 826 passed.
- E2E, desktop: `expiry-papers` 4 passed; `no-dead-home` 7 passed; `phone-no-sideways` (desktop label) passed; `home-people-d` 3 passed after the spec update (exit 0).
- E2E, phone: `phone-no-sideways` 24 passed (375 and 390 px, English and Arabic, all six screens). `home-people-d` passed on phone in the first run.
- E2E, phone: `expiry-papers` "hr-starts-a-renewal-from-the-one-feed" FAILS: the "Labour cards" tab button is not in the accessibility tree at 360 px (the segments sit in the closed filter sheet). The same test fails on the starting commit c85585e (built and run in a separate worktree), so it is pre-existing. Not fixed here.
- Golden shard: NOT run.

## 7. Known gaps

- Board words are English-only by design (`home/board/words.ts`), so the new Home card wording has no Arabic on Home; recorded in `text-changes.md`.
- The Home "Expiries" panel in "All priorities and the rest of Home" still lists people's papers only (no figure). Not changed.
- The 4 decisions are approvals and sign-off tasks, not board tiles, so the Priorities page shows 4 + 13 rows. Each group's count equals its own rows.
- Full unit suite not re-run after the barrel fix; golden not run.
