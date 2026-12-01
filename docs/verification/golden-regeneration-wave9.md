# Golden regeneration, wave 9 (integrator, 30 Nov 2026)

Regenerated ONCE on the final merged tree with
`GOLDEN_WRITE=1 pnpm e2e:shard golden --rebuild`; the shard then passes
(2 of 2). "Old" is the wave 8 golden (integration-wave8 f9c6e97c).

## Figure proof (lines containing the figure)

| Figure | hr old | hr new | gm old | gm new |
|---|---|---|---|---|
| 933,730.94 | 27 | 29 | 31 | 33 |
| 938,680.94 | 32 | 32 | 36 | 36 |
| 908,430.94 | 27 | 29 | 27 | 29 |
| 25,300.00 | 31 | 33 | 34 | 36 |
| 19,669.06 | 13 | 13 | 15 | 15 |
| 191,702.27 | 11 | 13 | 11 | 13 |
| Waiting for a decision | 6 | 5 | 7 | 6 |
| Waiting for a decision 4 | 1 | 1 | 0 | 0 |
| 1,395,284.67 | 2 | 2 | 2 | 2 |
| 340,659.67 | 2 | 2 | 2 | 2 |
| 759,600.00 | 2 | 2 | 2 | 2 |
| 295,025.00 | 2 | 2 | 2 | 2 |
| 2 stop pay | 7 | 7 | 9 | 9 |
| 6 to check | 5 | 5 | 9 | 9 |
| −AED 19,669.06 | 5 | 5 | 6 | 6 |

Every headline figure keeps all its old lines: no figure line was
removed or changed on any page, no figure value changed. Counts that
rose are lines ADDED on one page only, `#/pay-run/recon` (the bank
reconciliation page, filled by build-purchase-demo G4: it now shows
the pay run's net 933,730.94, file 908,430.94, held 25,300.00 and the
leaver settlement 191,702.27 twice each, as itemised reconciliation
lines). Checked with a per-page count (`0 -> 2` on that page, no other
page differs).

"Waiting for a decision": the home figure line 'Waiting for a decision 4'
is unchanged (1 and 1). The only other count that fell, 6 to 5 (hr) and
7 to 6 (gm), is the empty-state heading on `#/pay-run/gm`, which the
shared Guide wall (build-ux-residuals) replaced with "How this page
fills" and a hint; the list and its meaning are unchanged.

Other moved headline lines: the bell reads 14 unread, was 13 (two
waiting punches seeded by build-time-extras); Oct vs Sep with U+2212,
hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00,
gross 938,680.94, '2 stop pay' and '6 to check' are identical.

## Removed and added lines

Every removed (-) and added (+) line, per page and per file, against
wave 8: `golden-regeneration-wave9.lines.txt` (hr: 546 pages touched, 1,474
removed, 5,992 added; gm: 513 pages, 406 removed, 4,853 added).
Why (by cause, pages named in the listing):

- NEW pages in the walk: `#/helpdesk` and its seven sub-pages
  (build-helpdesk), `#/intel/pension`, `#/pro/c1-92d3ku` (PRO case).
- Insights, Stock, Time, Pay (payslips list, earlier months), PRO:
  filled demo data (insights-deep, inventory-depth, time-extras,
  payroll-depth-2, pro-transaction seeds).
- Guide walls ("Why it is empty / what to do") and plain headings
  replacing bare "No x yet" lines (build-ux-residuals, fix-ui-tests).
- Wording: sign off / book / decline replace approve/approved
  (fix-ui-tests); Hide-amount swaps (fix-arabic-audits).
- Books: opening journals and settlement ties (build-purchase-demo).
