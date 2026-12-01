# Golden regeneration, wave 10 (fix18, 1 Dec 2026)

Regenerated ONCE on claude/stage1-candidate (b13ae56a8) with
`GOLDEN_WRITE=1 pnpm e2e:shard golden --rebuild --workers=2`. Before
that, the unmodified tree was run with `pnpm e2e:shard golden --rebuild`
and failed (hr and gm), listing the added lines below. After the write
the shard was re-run without GOLDEN_WRITE and passes (2 of 2). "Old" is
the wave 9 golden (01c1e1967).

## Figure proof (lines containing the figure)

| Figure | hr old | hr new | gm old | gm new |
|---|---|---|---|---|
| 933,730.94 | 29 | 29 | 33 | 33 |
| 938,680.94 | 32 | 32 | 36 | 36 |
| 908,430.94 | 29 | 29 | 29 | 29 |
| 25,300.00 | 33 | 33 | 36 | 36 |
| 19,669.06 | 13 | 13 | 15 | 15 |
| 191,702.27 | 13 | 13 | 13 | 13 |
| Waiting for a decision | 5 | 5 | 6 | 6 |
| Waiting for a decision 4 | 1 | 1 | 0 | 0 |
| 1,395,284.67 | 2 | 2 | 2 | 2 |
| 340,659.67 | 2 | 2 | 2 | 2 |
| 759,600.00 | 2 | 2 | 2 | 2 |
| 295,025.00 | 2 | 2 | 2 | 2 |
| 2 stop pay | 7 | 7 | 9 | 9 |
| 6 to check | 5 | 5 | 9 | 9 |
| −AED 19,669.06 | 5 | 5 | 6 | 6 |

(The minus is U+2212. The ASCII-hyphen form "-AED 19,669.06" is 0 in
both old and new, on both roles.)

Every old figure line still exists and no figure value changed: no
line was removed on any page (per-page multiset diff: 0 removed, 26
added, for hr and for gm; same 547 and 541 pages, none new, none gone).

## Added lines (all non-figure), by page

The same 26 lines on each of hr and gm. Cause for all of them: commit
4a9cc89f8, "Blank pages: give helpdesk/my, staffing, staffing setup,
runkey and a person's warnings something to show".

- `#/helpdesk/my` (3): "Who you can ask", "HR help", "IT help".
- `#/runkey` (3): "Pay months", "October 2026: no run started yet",
  "November 2026: no run started yet".
- `#/staffing` (10) and `#/staffing/setup` (10): the "Departments"
  heading and one "<Department>: N on the roster, no minimum set" line
  for each of the 9 departments (Compliance 2, Corporate banking 5,
  Credit and risk 3, Executive office 2, Finance 2, Human resources 2,
  Information technology 2, Operations 5, Retail and branches 8).

Not in this diff: the "Agree to the notice" button on the WFH screen
is in neither golden (the walk does not render it), and the HR-alone
hiring "Next" line and Employee empty states did not change against
wave 9. The only added lines are the 26 above.

Checked: no leak, seeded fake, competitor name, the word "approved",
or non-British spelling among the added lines.
