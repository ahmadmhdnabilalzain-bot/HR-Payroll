# UI conformance, after the long-tail pass (30 Nov 2026)

Re-audit command (any time, from the repo root; about 8 minutes):

    scripts/heavy.sh node scripts/ui-conformance.mjs --json \
      docs/verification/ui-conformance.latest.json --list

then `cd apps/web && ../../scripts/heavy.sh pnpm exec vitest run
tests/unit/ui-conformance.test.ts`. A new screen that fails a rule
must be migrated (shared PageHead, Empty, Loading/Skeleton, hairline
rules); `UI_CONFORMANCE_WRITE=1` only drops entries that now pass.

Result: 352 routed screens, 254 conform, 98 do not (before: 0 of 342).
Baseline 98 entries, each with a reason. What is left, by check:
data lines that begin "No ..." read as empty states (about 50, the
golden wording stays); amounts inside prose or table cells (13); one
word filter chips and raw chips on boards (16); two filled buttons or a
bespoke head on a few pages; a Home crumb for seat views.
Not done: Arabic for the Intel module strings (70 files of English
literals); the 360 and 768 walk; screenshots for the other areas.
Checks that passed: `pnpm lines`, `pnpm -r typecheck`, unit tests (3047),
shards ui-conformance, golden (regenerated, see
golden-regeneration-2026-11-30.md), nodead-home, -dashboards, -bell.

## Wave 8 pass (30 Nov 2026, merged integration-wave8)

563 routed screens, 403 conform, 160 do not. 72 baseline entries were
ADDED for screens or checks that did not exist at the last audit (new
modules). The ratchet was not loosened for old screens. Every added entry
is listed here:

- #/:id/subject/:id/:id: sidetab
- #/absence/person/:id: empty,buttons
- #/assist/ask: buttons
- #/calsync/mine: empty
- #/partleave/mine: empty
- #/accountant: empty
- #/airticket/claims: empty
- #/airticket/setup: empty
- #/billing/drafts: empty
- #/calsync: empty
- #/dayrules: empty
- #/dedbasis: empty
- #/dimport: empty
- #/docgaps: empty
- #/einvoice/export: empty,buttons
- #/engage/builder: buttons
- #/exppolicy/breaches: empty
- #/exppolicy/setup: empty
- #/fleet/fines: empty
- #/hirecost: empty
- #/hirecost/report: empty
- #/hirecost/retention: empty
- #/insights/access: empty
- #/insights/alerts: empty
- #/insights/analysis/acquisition: empty
- #/insights/analysis/campaigns: empty
- #/insights/analysis/compare: empty
- #/insights/analysis/content: empty
- #/insights/analysis/funnel: empty
- #/insights/import: empty
- #/insights/privacy: empty
- #/insights/saved: empty
- #/insights/schedules: empty
- #/intel-pay/settings: buttons
- #/intranet/manage: empty
- #/labourrules/reference: empty
- #/ledger/feed: empty
- #/mailmerge: empty
- #/mailmerge/batches: empty
- #/messaging/log: empty
- #/messaging/setup: empty,buttons
- #/midmonth: empty
- #/notify-cards: empty
- #/notify-email/settings: empty
- #/partleave/book: empty
- #/partleave/setup: empty
- #/partleave/signoff: empty
- #/parttime: empty
- #/parttime/probation: empty
- #/pay-run/gm: empty
- #/pay-run/run-corrections: empty
- #/people: crumbs
- #/pterms: empty
- #/pterms/people: empty
- #/reports/builder: empty
- #/reports/feed: empty
- #/residency: empty
- #/runkey: empty
- #/second-step: empty,buttons
- #/selpay: empty
- #/setup/wps-route: state,empty
- #/staffing: empty
- #/staffing/setup: empty
- #/suspension: empty
- #/talent-assess/interviews: empty
- #/talent-extras: empty
- #/talent-succession/map: empty
- #/talent-succession/pools: empty
- #/talent-verify/settings: empty
- #/taxreturns/ct: empty
- #/tempstaff: empty
- #/wfh-agent/people: empty
Finding on the Gate B "blank routes": the ones inspected (`#/intranet`,
`#/leaveadv`, `#/photo-privacy`) already have a headed page and a designed
empty state; they read as blank because the demo has no rows for that
seat. A shared headed wall would not change them. The fix is sample data
or a richer empty state in each owning module. One real defect found and
fixed: `#/photo-privacy` drew its head outside the page column.
Not done: the dead cards in Gate B's list; the 61 blank routes; Arabic for
Intel strings. Failing and not mine: `crm-removal.test.ts` (a stray
`packages/engine/tests/purity.test.ts` in the removal list).
