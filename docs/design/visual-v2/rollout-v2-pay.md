# Visual v2 roll-out: Pay (branch claude/v2-pay)

Status: PARTIAL. Composition work is committed in part; gates and the
after shots are NOT complete. Read "Not done" before using this branch.

## Pages

Routes (from nav/areas/pay.ts, pay-variable.ts, intel-pay.ts, sandbox.ts
and payrun/pay steps): pay-run review, fix, approve, pay, check,
run-corrections; pay areas runs, off-cycle, gm, corrections, revisions,
expenses, fines, deductions, loans, settlements, groups, elements, more,
gate, bonus, commission, recon; sandbox (more/sandbox); intel pay wps
(File check), liability, recurring, holdback.

### Restyled (composition only, committed on the branch)
- Pay run review (ReviewStep: totals card, changed list card).
- Pay run pay step and approve step (summary, findings and records cards;
  StatTiles; records table in a card with sticky header).
- Pay run fix step (to-fix card).
- Sign-off (SignMain, SignAnyway), server check, check flow (CheckPage,
  CloseCard, ChainSetting, DemoChannel, LifeCard) and corrections
  (CorrList, CorrPage, CorrForm, Account, NoRecall): cards, StatTiles,
  Avatars on person rows, StatusChip on verdicts, sticky table headers.
- Payroll gate (Checks, Holds, WhatIf, Advice), pay-structure sandbox
  (Sandbox), recon (Recon: summary and tie side by side from 900 px).
- Intel pay: liability, recurring, holdback (Blocks, StatTile figures),
  File check (Wps source and note cards), Hub page items as cards.
- Payslips and past runs (PastRuns: Avatars, StatusChip, cards),
  deductions (Ledger), off-cycle/prior (more/Prior), pay elements
  (ElementsView, ElementPage, elements.module.css grid and cards).
- Variable pay: bonus run rows and empty state, bonus record meters and
  people rows, commission rows and meters (variable/, bonus-parts,
  Commission, Meters).
- Loans and settlements statement cards, settlement hold note, fines
  details, GM list (GmList with two half-width cards), notice form
  (SendNotice) fields in a card.

### Not done
- Main list and record shells of Loans, Settlements, Revisions,
  Corrections, Expenses, Fines, Ledger (deductions), PastRuns headers,
  Prior table, Rules (PayGroups, PayElements), Exit list and the record
  tabs. These render through the shared FilterList, RecordTabs,
  SettingsPage and PageHead templates, which the brief does not let this
  roll-out edit. They need a template-level change (a card slot, a stat
  row, a kit list card) before they can be restyled.
- Revisions, Corrections and Expenses record pages: RecordTabs only.
- ReleaseStatus, RowIban, Change, Roll (run-step helpers and animation):
  not restyled.
- ApproveStep's ruled chain timeline: left as is (the Timeline kit would
  change its markup).
- Off-cycle items: no employee id, so no Avatar.
- Intel: ExceptionPage, PayablesLink, LoadStep, Rules, ReturnedLines,
  TwoColumn got token and card CSS only, not reviewed visually.
- Settings.tsx and IntelPayView.tsx: not changed.
- No 12-column grid on the intel pages (blocks stack).
- pay.module.css (shared) is not mine: RequestPanel chain and Exit rows
  still use it.
- Charts (Donut, Area, Bars, Spark, ProgressRing, Legend): not used.

## Kit gaps
- Card has no aria-label, aria-live, form, aside or dl pass-through, and
  no data-testid passthrough (wrapped in a div where needed).
- No sticky-header table component inside a Card (done in CSS per page).
- No card slot or stat row in FilterList, RecordTabs, SettingsPage,
  PageHead.
- SectionHeader has no lede slot.
- StatusChip cannot hold a link.
- No 12-column grid component (v2Group.module.css and per-page CSS).
- EmptyArt is not exported from kit/index.ts.

## Gates (verified state)
- `pnpm lines`: PASS (line length ok, max 80).
- `pnpm -r typecheck`: web typecheck PASS (tsc --noEmit exit clean after
  the flow/CloseCard fix by the sign-off agent). Full workspace typecheck
  was not re-run as a single pass after the last commit.
- Full web unit suite (`npx vitest run tests/unit`): PASS, 0 failed.
  Test Files 592 passed (592); Tests 7171 passed, 1 skipped (7172); exit
  0. The skip was already present on a228b51 (no `.skip` added on this
  branch). Earlier duplicate runs were killed (they shared one log and
  exhausted memory). Narrow runs that
  passed in agent reports: variable-pay, commissions-label, style-rules,
  intel-pay, intel-whatif, recon, recon-tie, recon-payables,
  sandbox-referrals, checks-wp, paycorr-render, flow-render,
  payfx-cutoff-review, server-parity-view, esign-d5 (16/16). These are
  agent-reported, not a full-suite result.
- ui-conformance: NOT RUN.
- e2e shards (desktop and phone) for Pay: NOT RUN.
- nodead walk for Pay: NOT RUN.
- leak-bank-hidden: NOT RUN.
- Golden hr and gm: NOT RUN (no golden lines recorded; golden files were
  not edited).
- Phone 375 px and 1280 px overflow checks: NOT RUN.
- Arabic and dark theme checks: NOT RUN beyond the shot list.

## Shots
- Before shots (untouched build a228b51): docs/design/visual-v2/shots/
  v2-pay/before-*.jpg, 58 files, each under 110 KB. Taken with
  docs/design/visual-v2/shoot-pay.mjs.
- After shots: NOT TAKEN. The script exists; the after run is not done.

## Text and figures
- No visible wording changed in the restyled files (agent reports).
- Visible order change: intel Strip figures now show the label above the
  number (StatTile layout).
- No figure changed; money goes through the existing Money/Amt
  components.
- text-changes.md: no entry added for this pass.

## Branch
- claude/v2-pay, based on claude/visual-v2-foundation (a228b51). Commits
  are WIP snapshots pushed as work progressed.
