# Intelligence ideas 24g to 24k: task 35 (30 Nov 2026)

Branch claude/build-intel-ideas. Each idea is a desk module (folder
`apps/web/src/desk/<name>/`), built from the client's own records and
what people declare, with an explain drawer ("Why this figure"), words in
English and Arabic (`words.ts`, flagged NEEDS NATIVE REVIEW), audit lines
through the desk log (verbs carry no name, note or amount), seat rules, Hide
amounts masking, a PDF/CSV where a list is shown, unit and render tests, an
e2e spec (desktop and phone) in the `intel` shard, and a short spec in
`docs/specs/2026-11-30-intel-<name>.md` (purpose, data read, legal position
without claims, data-protection note, what a real connector needs).
Connector ideas are PORTS (`desk/port.ts`) with ONE adapter in the repo, shown
on screen as "Demo adapter". Nothing calls an outside service. No headline
figure moved; the desk log starts empty.

## Built

| Idea | Route | Module id | Notes |
|---|---|---|---|
| Heat-index midday-break evidence (24i) | `#/desk/midday` | desk-midday | Window and heat threshold are company settings; the MOHRE page read on 30 Nov is shown only as an "as we read it" hint. Weather through `WeatherPort`. No compliance claim. |
| Declared-travel residence tracker (24g 5) | `#/desk/residence` | desk-residence | Declared trips only; limit and alert steps are company settings; no legal limit stated. |
| Payroll cash-flow forecast (24i) | `#/desk/cashflow` | desk-cashflow | `BalancePort`, `ReceivablesPort`. Alerts only: no financing, no transfer. |
| Remittance split (24h) | `#/desk/remit` | desk-remit | `RemittancePartnerPort`, demo adapter. Nothing moves money; salary is paid in full by the normal file; counsel and WPS check noted on screen. HR and GM see counts only. |
| Calendar focus protection and meeting cost (24i) | `#/desk/focus` | desk-focus | `CalendarPort` (no titles or notes). Cost from grade-band rates, never individual pay. Suggestions only. |
| Office-space optimiser (24h) | `#/desk/space` | desk-space | Declared attendance only; no money until a desk cost is entered. |
| Sales quota balancer (24j) | `#/desk/quota` | desk-quota | Proposal with its basis; exact largest-remainder split; changes no commission. |
| Hiring ROI and revenue per head (24h) | `#/desk/hiroi` | desk-hiroi | Revenue is never assumed (typed figure or `RevenuePort`); no per-person revenue. |
| Duplicate-work radar (24k) | `#/desk/dup-work` | desk-dupwork | `WorkTrackerPort` (team level, titles only); demo adapter and a "this app's tasks" adapter. |
| Building systems and energy (24k) | `#/desk/building` | desk-building | `BuildingPort`: aggregate counts and kWh; a test proves no field can identify a person. |
| Corporate-tax disallowed-expense flags (24j) | `#/desk/ct-flags` | desk-ctflags | Rules read from the official text of Federal Decree-Law 47 of 2022 on 30 Nov 2026 (Art. 32, 33); unverified rules not built (list in the spec). `disallowedFlags()` is pure for the CT workings to use later. |
| Policy against practice (24g 4) | `#/desk/policy-gap` | desk-policygap | Nine comparisons; overtime cap, carry-over cap and clock-in spread not built (no machine-readable policy setting). Differences to review, never a conclusion. |
| IP-leak offboarding checklist (24h) | `#/desk/ip-leak` | desk-ipleak | Company systems only; no personal account, mail or log is read. |

## Skipped, and under which ruling

- Market salary radar: already built as Pay benchmarks (`#/benchmarks`,
  the client's own imported survey bands, compa-ratio, pay-gap check; module
  `benchmarks`). Nothing added.
- Card auto-freeze (24i): the product has no card or card-issuer feature
  (code search: none), so a freeze policy has nothing to act on. Skipped
  as the task says; a policy engine plus an issuer port can follow when a card
  feature exists.
- Not built, by ruling: meeting-transcript scanning, communication-pattern
  profiling, disengagement signals, wearables, LinkedIn matching, personal
  email or account reading (24j, 24k, 24l); portal log-in bots (24j); insurer
  renewal pack and quotes (24cw, 24l); automatic escrow, wage withdrawal,
  loans and invoice financing (24l); lone-worker door alerts (24k, they track
  individuals).
- 24l "not applicable" was superseded by 24q (a feature that does not fit one
  client is built and hidden through tenant configuration), so quota, meeting
  cost and duplicate-work radar are built; each is a module that a tenant can
  switch off.

## Registries and checks

- `kernel-registry.test.ts`: `DESK_BATCH_3` (14 areas). `desk-kernel.test.ts`:
  `ip-leak` added to `OPEN_TO_IT` (IT sees system steps only, no pay).
- Leak routes: 13 files in `e2e/leak-routes.d`; other tenants regenerated.
- Shard: the 13 specs are in the `intel` shard.
- UI conformance: the 13 screens pass all eleven checks and their rows are
  in `latest.json`. The ratchet test has the same 3 failures as the branch
  base (checked on a clean checkout of 93b1c40): 107 screens merged since the
  last audit are missing from `latest.json`, and 12 Suspense fallbacks use
  no Skeleton (Home, pay elements and others). None is in this task's files.
- Golden text: rewritten from the walk of the final tree. It also absorbs
  wording merged from other tasks since the golden was last written (for
  example the recognition wall on Home); every headline figure is still
  present with the same value, and the 13 new pages are appended sections.
- Shared CSS fixes found by the phone walk: `desk.module.css` grids now
  use `minmax(0, 1fr)` so long select options and card text cannot widen the page.

## What remains

- Arabic is authored, not native reviewed.
- Real adapters (weather, bank balance, calendar, work trackers, building
  system, licensed remittance partner) need the client's accounts; none is
  built or claimed.
- Rules a later session may confirm from primary sources are listed in each
  spec under "not verified".

## Decisions taken
- Independent review (30 Nov, after the wave8 merge) found two port-contract
  points. Remit: the typed beneficiary label no longer goes through the
  partner port (fixed; only the opaque record reference does). Focus: the
  calendar port still carries the organiser and attendee staff ids of the
  app's own meetings, because the cost needs each attendee's grade band and
  the demo adapter reads this app's own Meetings feed. Conservative default
  kept, no titles, notes or content cross the port; a real calendar adapter
  must be reviewed for that field before it is connected.
- Wave8 already contained this branch (merged by the controller); nothing
  further to merge. The 13 unit failures listed in the report are identical
  on the wave base.
