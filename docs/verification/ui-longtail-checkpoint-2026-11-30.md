# UI long-tail pass: checkpoint, 30 Nov 2026

Branch `claude/build-ui-longtail`. Paused at the controller's request.
Nothing here is audited after the area merges; treat counts as unknown
until step 1 below is run.

## DONE

- Audit: `scripts/ui-conformance.mjs` (+ `-probe`, `-static`) walks 342
  routed screens at 1440x900 against 11 rules. Before report:
  `docs/verification/ui-conformance-before.md` (342 of 342 failed; the
  state word was missing on 327).
- Shared templates: `PageHead` takes `state`; `StateWord` (new); lists,
  reports, settings, records and calendars say a state by default;
  `Empty` (new designed empty and filtered-empty template, also used by
  ReportPage and SettingsPage). After the template step: 123 of 342
  conform (`ui-conformance.latest.json` is that run).
- Ratchet: `apps/web/tests/unit/ui-conformance.test.ts` + baseline
  (219 screens, 24 loading fallbacks), live spec
  `e2e/ui-conformance.spec.ts` (shard `ui-conformance`).
- Contrast: `pnpm contrast` (`scripts/contrast-check.mjs`): Paper, Ink,
  Sunlit, OLED all pass on the real tokens and the concept sheet.
- Helpers: `scripts/heavy.sh` (two machine-wide slots),
  `scripts/ui-shots.mjs` (screenshots by theme and width).
- Eight area branches merged (`ui/pay fin ppl time ops setup repa
  repb`): typecheck clean, `pnpm lines` clean. They were committed as
  WIP, each unaudited.

## REMAINING (numbered)

1. Re-run the audit on all screens, write `ui-conformance.latest.json`.
2. Pay: bonus, corrections, elements, groups, gate (+advice, holds,
   what-if), sandbox, review, settlements/:id, paypolicy,
   people/moves/referrals, reports/analysis, elements, journal,
   sign-offs, resign (one-word primary), setup/migration fields and
   parallel.
3. Finance/Hiring/Performance: hirepol(+check), recruiting (board,
   referrals, reports), me/appraisal, OKR screens, calibration; the
   Suspense fallbacks at ledger/PaidCard, reports/Reports, referrals.
4. People/Security: probation, cover, board, requisitions, transfers,
   calendar, skills, grades, org, verify, safety, warnings, appraisal
   screens, the 7 Security screens. `#/people` (PeopleWorkspace) is
   owned by another session: leave it.
5. Time/Docs: absence (3), leaveadv, me attendance/clock/shifts,
   time-off (clock-log, comp-off, roster, shifts x3); inset
   box-shadows in time and shifts CSS.
6. Ops/Me/Setup: time-off/today, me/help, Unexplained empty; Me screens
   (cover, leave, policies, requests, team-reviews, timecard); Setup
   structure Empty and holidays.
7. Reports: /reports, /reports/ask, /reports/templates, /setup/auditor,
   it-dashboard, bus-factor, clash, contractors, housing, emiratisation,
   equity, merge.
8. Intel module strings are English literals (no Arabic): add Arabic.
9. Screenshots per area (1440, Paper and Ink) into
   `docs/verification/ui-screens/<area>/` and look at them.
10. Golden: some visible words changed (fleet fines and fuel "No driver
    on record", trend, board-pack, owner-brief). Run
    `pnpm e2e:shard golden`, review that only wording moved, write
    `golden-regeneration-<date>.md`.
11. Walkthrough 1440/1024/768/360, Paper/Ink, EN/AR; nodead shards;
    `docs/verification/ui-conformance-after.md`; baseline to zero or
    justified exceptions; LEDGER.md note; advisor review.

## Exact next step

`cd /home/user/HR-Payroll && scripts/heavy.sh node
scripts/ui-conformance.mjs --json
docs/verification/ui-conformance.latest.json --list`, then split the
failures by area again and continue from item 2.

## Commands

- `pnpm lines`; `cd apps/web && ../../scripts/heavy.sh pnpm typecheck`
- `cd apps/web && ../../scripts/heavy.sh pnpm exec vitest run tests/unit`
- `UI_CONFORMANCE_WRITE=1` with the ui-conformance unit test shrinks the
  baseline (never grows it).
- `pnpm e2e:shard ui-conformance`, `pnpm contrast`.

## Known failing, and decisions

- Not mine: `node --test scripts/*.test.mjs` fails 2: the tenant-words
  `web.theBank` count and `e2e/waiting-count.spec.ts` missing from a
  shard (both from other sessions' merges).
- Unit tests, arabic-parity and i18n have NOT been run since the merges.
- Decision: one area agent reworded demo data lines only to dodge the
  empty-state heuristic; reverted. The fleet and fuel "No driver on
  record" rewordings are the same kind and should be reviewed.
- Decision: the commit trailer session id is the one the harness gave
  (`session_01VEtrwjiHQneJkGpgZc7dGL`); the brief named
  `...iojZP...`. Please confirm.
- Eight local worktrees are in `/home/user/wt/*` (branches `ui/*`).
