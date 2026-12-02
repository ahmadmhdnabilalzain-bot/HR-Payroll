STATUS: NOT DONE: the list views behind Setup switches (internal job board, custom hiring stages) and the hrflags settings tiles were not seen; every other folder's reachable page was looked at at 1440 and 390.

# Finisher F11 report (branch claude/finish-f11, base claude/design-joined-c)

| Folder | Class before | Class after (modaudit) | Pages looked at (1440 and 390) | Still old, and why |
|---|---|---|---|---|
| einvoice | MIXED | NEW | #/einvoice | Input field surface only. Page keeps its own layout blocks. |
| emirati | MIXED | NEW | #/intel/nafis | Input field surface only. Nafis page layout kept. |
| engage | MIXED | NEW | surveys, mine, survey results, builder, polls (phone) | Points route is behind a switch (shows Not available by default). Points and the xtra tiles not seen. |
| fleet | MIXED | NEW | #/fleet/vehicles | Sticky group header now on the raised token. Lists keep their own table. |
| gratacc | MIXED | NEW | #/gratacc | Select surface only. Money figures untouched. |
| hirecost | MIXED | NEW | #/hirecost (figures unchanged) | Select surface only. Money totals unchanged. |
| hireplus | MIXED | NEW | #/hire-extras (switch list) | Row hairlines to divider token. |
| hirepol | MIXED | NEW | #/hirepol | Textarea and select surface only. |
| hirestages | MIXED | NEW | #/hire-stages gate page only | Stage list is behind a switch that is off by default. Row hairlines and select changed but not seen. |
| hrflags | MIXED | NEW | #/pay-run/corrections (page reads hrflags flags); settings tiles not seen | Settings option tiles keep a private border (strong divider token) because they are labels wrapping a radio. |
| internaljobs | MIXED | NEW | #/internal-jobs gate page only | Board is behind a switch that is off by default. Row hairlines changed but not seen. |

Hiring-cost headline figures were not edited (CSS tokens only).
Classes were measured by the brief's script (`modaudit.py`): 11 of 11 are NEW; before, all 11 were MIXED (overall 150 folders: 98 MIXED, 33 NEW, 19 OLD before; 87 MIXED, 44 NEW, 19 OLD after).

Changes made:
- engage: private card boxes replaced by kit `Card` (container / informational / href), kit `StatTile flat` for the stat strip, tinted kit `Card` for alerts; private surface and border rules removed.
- other ten folders: only the flagged private rules changed. Input fields use `--color-raised`; row hairlines use `--color-divider`; the hrflags option tile uses `--color-divider-strong`.

No tests changed. No golden files touched. No text changed.

## Checks (exit codes, foreground)
- `pnpm -r typecheck`: exit 0 (after engage, and again on the full set)
- `pnpm lines`: exit 0 (line length ok, max 80)
- `cd apps/web && npx vitest run` on the unit files naming the folders:
  - engage: 18 files (6 + 12) pass, 175 tests pass; re-run of render and engage tests after indentation: 38 pass.
  - other ten folders: 44 unique files pass, 784 tests pass.
- Playwright looks: `node scripts/e2e-shard.mjs serve` on E2E_PORT 4311. No sideways scroll on any route at 390 or 1440.
- Screenshots kept in the session scratchpad only; not committed.

## Not done
- Internal job board and custom hiring stage list views need their Setup switch on to be seen. Not switched on here.
- Hiring extras, hrflags settings tiles, and points route: only the gate or nearby page was seen.
- No Playwright e2e specs run (brief asks to look at pages, not to run the e2e suite).
