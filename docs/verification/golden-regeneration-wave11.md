# Golden regeneration, wave 11 (fix19, 1 Dec 2026)

Regenerated ONCE on claude/fix19-final, after fix 1 (claims test) and
fix 2 (Building and energy table), with
`GOLDEN_WRITE=1 pnpm e2e:shard golden --rebuild --workers=2`. "Old" is
the wave 10 golden (37994987a). The shard then passes without
GOLDEN_WRITE (2 of 2, run twice, results at the foot).

## Why wave 10 missed the leave picker, and determinism

The wave 10 golden holds the leave picker's OLD day names ("1 November:
Day off"), although the commits that renamed them (b4f700c46, eac0fd5b1)
were already in its base (b13ae56a8). So wave 10 was written from a
build that did not contain them. Most likely cause (inferred, not replayed): `pnpm e2e:shard`
prints "server: reusing http://localhost:4173" for ANY process that
answers on the port. A preview server left over from another worktree
(here /tmp/final1, still running) keeps serving ITS dist, whatever
`--rebuild` just built in this worktree. This session killed that
server, started its own (listener cwd checked to be this worktree) and
ran the golden walk twice on the same tree, writing to `GOLDEN_DIR`
(/tmp/g1, /tmp/g2): the two outputs are byte-identical for hr and gm
(`cmp`). The third run, the real write, is byte-identical to both.
Nothing in the walk depends on the date: the picker starts at the
demo's own "as of" month (November 2026), not the clock.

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
old and new, on both roles.) Every old figure line still exists; no
figure line was removed or changed.

## Added and removed lines, per page (same on hr and gm)

Per-page multiset diff: 35 added, 35 removed on each of hr and gm, on
two pages. Same 547 (hr) and 541 (gm) pages, none new, none gone.

- `#/time-off` (30 added, 30 removed): the leave picker's 30 November
  day buttons. Each name now starts with what the cell shows, from
  "1 November: Day off" to "1, Day off, 1 November" (and "10, 10
  November: Nobody else off", "2, 2 November: Nobody else off, First
  day"). Cause: commits b4f700c46 and eac0fd5b1 (axe
  label-content-name-mismatch).
- `#/desk/building` (5 added, 5 removed): the zone table. Each figure
  now has its own "Why this figure" button beside it, and the
  "Figures" column heading is gone (fix 2 of this branch). The four
  zone rows read "A2 Open floor 29.9 Why this figure 53 Why this figure
  4556 Why this figure 8.0 Why this figure" (and B3, C1, L0 alike); the
  header row loses "Figures". The zone figures themselves (29.9, 53,
  4556, 8.0 and the rest) are unchanged.

Checked: no leak, seeded fake, competitor name, the word "approved" or
non-British spelling among the added lines.
