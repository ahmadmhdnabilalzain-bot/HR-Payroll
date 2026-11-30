# Contracts and point of sale (30 Nov 2026)

Branch claude/build-contracts-pos. Two separate modules, built in order:
contract lifecycle management (`contracts`, gap 14) and point of sale
(`pos`, gap 7). Full detail per module sits in the two notes below; this
page is the join.

- docs/verification/contracts-2026-11-30.md
- docs/verification/pos-2026-11-30.md

## Order and priority
Contracts first (the first client is a bank, so contracts is the one that
matters); point of sale second, as a retail module a bank may delete with
scripts/remove-module.mjs. Neither module is imported by finance, stock,
sales, purchase or CRM; both reach others only through their own
`ports.ts` with a fallback, and wiring/*.adapter.ts installs the real side.

## Posting
- Contracts post nothing to the books.
- Point of sale posts ONE journal per closed shift (`auto:pos:shift:<id>`,
  source pos) through the single line in ledger/books.ts. Two chart
  accounts were missing and were added: 1330 Card takings clearing and
  6320 Cash over and short.

## Checks run on the merged tree
- `pnpm lines` and `pnpm -r typecheck`: pass.
- Unit run (apps/web tests/unit): 6,477 pass; failures not from these
  modules: crm-removal lists packages/api/tests/wfh-settings.test.ts (it
  fails on the base too), ui-conformance x3 (stale audit baseline),
  group-tabs (passes with a longer timeout; 5 s limit under load).
  The registry slice count is now 90.
- Contracts unit tests 135 (8 files); point of sale 87 (6 files, incl. a
  refund-clamp regression test); e2e contracts 7, pos 4 (desktop and phone;
  one role-switch test skips on phone).
- Independent review of each module found no blocking defect; the fixes
  taken: contracts (send refused if the sender could never sign, sign-off
  rows only for seats that can act, 44 px links); point of sale (a part
  refund can never exceed its line, card refunds refused offline, a shift
  cannot close before it opened, a return or void no longer takes stock
  out for a sale stock never took).
- Golden text files regenerated once after both merges. The base golden was
  already stale for other branches, so the diff is large; the only change
  from these modules is the new `#/contracts` and `#/pos` routes. Headline
  figure counts in the golden are identical to before (net 933,730.94;
  gross 938,680.94; file 908,430.94; leaver 191,702.27; hiring four
  totals; Oct vs Sep U+2212 19,669.06). "25,300.00" appears on two more
  lines in each file, from other branches' text, not from these modules.

## Decisions taken (this session)
- Point of sale review: a seat with no discount limit cannot sell at all
  (fails safe); left as is. Date order on shift close is checked only
  against the open date.
- No advisor tool existed in this session; an independent read-only
  reviewer per module stood in for it.

## What remains
Arabic needs native review in both modules; no backend (browser demo
store only); point of sale is one till; contracts have no e-signature by
design (internal sign-off record only).

## Update after merging integration-wave8 (b1f678a4)
- Registries moved to per-module files; both modules follow the new
  pattern: `kernel.expect.ts`, `state.reviewed.ts` in each folder,
  `e2e/shards.d/contracts.json` and `pos.json`, two `q(...)` shard lines.
- Contracts runs without point of sale and the reverse: neither imports
  the other (boundary tests). Contracts is demo-ready on its own: the
  seeded register holds a supplier contract, a lease, a service agreement
  (auto-renew, renewal and notice dates), one ending within a month of the
  demo date with its reminder shown on the contract page and the
  dashboard, and one in internal sign-off. Seeded reminders do not enter
  the bell or To do (decision kept, so "Waiting for a decision 4" holds).
- Point of sale separates cleanly (one line in ledger/books.ts, the
  source label in ledger derive and words, two chart accounts). It is NOT
  yet a group in scripts/remove-module.mjs; adding one is a later job.
- Golden text regenerated on the merged tree; headline figure counts in
  it equal those of wave8's own file.
- Unit run: 6,681 pass, 6 fail, none from these modules: crm-removal
  (wfh-settings, from the base), i18n ar-files-flagged (src/i18n/ar/index.ts
  from the base), ui-conformance x3 (stale baseline).
