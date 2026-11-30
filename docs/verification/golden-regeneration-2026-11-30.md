# Golden regeneration, 30 Nov 2026 (UI long-tail)

Why: the page head now says one state word on every page (default
"Open"), designed empty states replaced run-on "No x yet. Do y." lines
(split into a title and a hint), and the Forecast table sets each row
as cells. All wording and structure.

Figure proof (hr and gm files, old against new): net 933,730.94 (27
and 27 lines), file 908,430.94, held 25,300.00 (30 and 30), Oct vs Sep
19,669.06 (13 and 13), leaver settlement 191,702.27, hiring totals
1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00 (2 and 2 each).
Counts that moved (908,430.94 21 to 23; 938,680.94 31 to 30; 951,900.00
24 to 11) are Forecast rows now one cell per line: the same values, set
once per cell rather than once per row (checked on `#/reports/forecast`).
No figure was added, removed or changed.

Regenerated with `GOLDEN_WRITE=1 pnpm e2e:shard golden`; the shard then
passes (2 of 2).
