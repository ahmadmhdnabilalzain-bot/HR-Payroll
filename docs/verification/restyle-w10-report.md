STATUS: NOT DONE: desk/building has a failing Hide-amounts unit test (kWh scan false positive); phone tile overlap on office space and calendar focus; conformance baseline not regenerated

# Restyle w10: desk (all folders except desk/bonus)

Branch: claude/restyle-w10. Base: origin/claude/join-final a8cfc09f.

## Folders

| Folder | Status | Commit |
|---|---|---|
| access | done | cd8059a5 |
| agency, asof, cashflow | done | see git log, "Restyle desk/<folder>" |
| building | WIP: test fails | e2fadd5f |
| concierge, courier, cover, ctflags | done | see git log |
| dates, dupwork, equity, focus | done | see git log |
| fuel, hiroi, ipleak, landing | done | see git log |
| midday, paste, policygap, quota | done | see git log (paste and quota fixed in review) |
| remit, residence, safety, space | done | see git log |
| table, trees, vendors, week | done | see git log |
| shared desk.module.css | six unused classes removed | afae335d |

Screens: 28 routes under #/desk/... (desk/bonus excluded).

## Strings added
None. Two places show text that was previously aria-only or absent, which the owner should review:
- Midday shift rows show Avatar initials.
- Several blocks have no visible heading, because adding one would be a new string.

## Tests changed
- tests/unit/desk-render-midday.test.tsx: two figure lookups read the dd in the dl (markup only).
- tests/unit/desk-render-residence.test.tsx: stat() helper reads the dd after the dt label (same three figures).
- tests/unit/desk-render-safety.test.tsx: one assertion reads the dd after the dt ("1 of 4", same check).
No test was weakened, skipped or deleted. No allow-list entries added.

## Test results
- `pnpm -r typecheck`: exit 0.
- `pnpm lines`: exit 0.
- Desk unit tests (all desk-*.test.ts(x), excluding bonus): 622 pass, 1 fails.
  - FAIL: desk-render-building "shows no amount, so Hide amounts has nothing to mask". The scanner (src/ui/moneyScan.ts, rule bare-1000) flags the kWh total "10188 kWh". The kit StatTile renders the label "Energy used (kWh)" directly before the value, so the figure follows ")". At HEAD the value came first and passed. The figure is energy, not money. Needs a decision on the StatTile DOM order or the scanner. The test has not been changed.
- e2e desk specs (13 files, the ones covering restyled routes): desktop 13 passed, phone 13 passed.
- e2e phone-no-sideways: 24 passed.
- e2e no-dead-clicks desktop: incomplete (run hit its time limit). Checks so far: no desk failures. Failures are on non-desk routes only: intel, people, payables, mailmerge, leaveadv/loanask/me, parttime/payelements, dedbasis/dimport/doc/einvoice group, and payhist. The base commit a8cfc09f already reports "no-dead-clicks not done". Not caused by this branch's desk changes, but not proven on the base.

## Screenshots
docs/design/visual-v2/restyle/w10/<route>-1440.jpg and <route>-390.jpg (56 files, 1440x900 and 390x844, JPEG q70, signed in as HR). Reviewed as contact sheets for all 28 routes at both widths.
Visible issues found in review:
- Phone: the large figure in the flat stat tile touches the "Why this figure" button on office space ("38") and calendar focus ("4"). Shared kit StatTile, not in desk/; needs a kit fix or a desk-level layout change.
- Access and some other pages keep underlined "Mark ... closed" text links (quiet button style); acceptable, not changed.

## Not done
- ui-conformance baseline rows for desk routes not updated (conformance command not run).
- desk/building: unit test failure above; folder committed as WIP.
- Phone overlap on two flat stat tiles (above).
- Strip and Pill helpers in desk/ui.tsx are no longer used by desk folders in some cases; left in place.

## Outside the folders needed
- Decision on kit StatTile DOM order or the money scanner (blocks desk/building).
- Kit flat StatTile layout on narrow widths (phone overlap).

## Exit codes
typecheck 0; lines 0; desk unit suite 1 failure (building); e2e desk desktop 0 (13 passed); e2e desk phone 0 (13 passed); phone-no-sideways 0 (24 passed); no-dead-clicks desktop: killed at time limit, no desk failures seen.
