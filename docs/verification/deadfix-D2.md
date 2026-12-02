STATUS: DONE

Dead-click fixer D2. Branch claude/deadfix-d2, base origin/claude/design-joined-c (ddb57da3). Page sections: okr, learning.

Source failures: runner reports g1 to g10 (docs/verification/runs5/g<n>.md on claude/run5-g<n>). Every reported failure on a page of these two sections is listed below. The same page fails once per company and per seat; each page was fixed once.

## Dead boxes

| Page | The box | Which of the three | Why | What it opens now |
|---|---|---|---|---|
| #/okr/report | Tile "Objectives" (14, 10, 31 by company/seat) | 1 | It counts this cycle's objectives, which have their own page. | The cycle's objectives page: `#/okr/cycle/<cycle id>` (built with `okrHref`, as the page's other links are). |
| #/okr/report | Tile "Key results" (31, 27) | 1 | It counts this cycle's key results, listed on the cycle's objectives page. | `#/okr/cycle/<cycle id>` |
| #/okr/report | Tile "At risk" (6) | 1 | It counts key results at risk, shown with their state on the cycle's objectives page. | `#/okr/cycle/<cycle id>` |
| #/okr/report | Tile "Reached" (0) | 1 | It counts key results reached, shown with their state on the cycle's objectives page. | `#/okr/cycle/<cycle id>` |
| #/learning (overview, HR, GM and manager) | Figure "People" (30, 4) | 1 | It counts the people in scope. The reports page lists those people in its overdue and expiring tables. | `#/learning/reports`, a page that the lead roles who see this overview may open (the same condition as the nav entry). |

Notes on the fixes:

- okr report: the four tiles were flat (informational) StatTiles. Flat tiles take no href, and the walk reads the `li` wrapper as a pressable tile. The four tiles are now the kit's linked StatTile (`href`), so they lift on hover and are one link each. This is a visible change: the tiles are no longer flat hairline figures.
- learning: `Strip` figures (`src/learning/bits.tsx`) accept an optional `href`. A figure with `href` renders as one link (44 px minimum, visible focus, underline on hover only inside `@media (hover: hover)`). Figures with `explain` or neither are unchanged.
- No figure, guard, refusal, audit line, string or spec changed. No test, spec, golden file or allow-list changed. No strings added.

## Cause outside my folders (not edited)

`ui/kit/StatTile.tsx` (FlatTile): the `informational` flag sets `data-static` on the inner Card, but the `li` wrapper that a page puts around a flat tile is not covered by it. The walk therefore reports every flat tile inside a `li` with a class containing `tile` or `card` as a dead box. The okr report fix avoids the flat tile rather than changing the kit. Owner: whoever owns `apps/web/src/ui`. Suggested fix: mark the flat tile's wrapper too, or let FlatTile carry `data-static` on its own root.

## Commits

- fd8ca618 Make okr report figures open the cycle (src/okr/Report.tsx)
- b348ce63 Make learning people figure open the reports page (src/learning/Overview.tsx, bits.tsx, learning.module.css)

Both pushed to origin/claude/deadfix-d2. No pull request.

## Checks (exit codes; run in the foreground)

1. `pnpm -r typecheck`: exit 0 (all packages Done).
2. `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 ("line length ok (max 80)").
3. Unit tests for the folders changed (from apps/web):
   - `pnpm exec vitest run tests/unit/learning-model.test.ts tests/unit/okr-math.test.ts tests/unit/okr-access.test.ts tests/unit/okr-model.test.ts`: exit 0, 4 files, 74 tests passed.
   - `pnpm exec vitest run tests/unit/kernel-registry.test.ts tests/unit/workflow-words.test.ts tests/unit/engage.test.ts tests/unit/team.test.ts`: exit 0, 4 files, 64 tests passed. (These name the okr or learning folders and so were run too.)
4. Walk, from apps/web, preview server `E2E_PORT=4311 node scripts/e2e-shard.mjs serve` (exit 0, built from this checkout; port 4311 because 4173 is reserved). Each run:
   `E2E_BASE_URL=http://localhost:4311 pnpm exec playwright test --trace off --project=desktop --workers=1 e2e/no-dead-clicks.spec.ts -g "<seat group>"`, under a 9-minute limit.
   - hr group, `-g 'hr: nothing that looks pressable is dead \[(okr|labourrules\+learning|learning\+leaveadv\+loanask)\]'`: exit 0, 8 passed (29.2 s).
     - hr: [labourrules+learning] passed; hr: [okr] passed
     - najma, hr: [labourrules+learning] passed; najma, hr: [okr] passed
     - mirsal, hr: [learning+leaveadv+loanask] passed; mirsal, hr: [okr] passed
     - elnilein, hr: [labourrules+learning] passed; elnilein, hr: [okr] passed
   - gm group, `-g 'gm: nothing that looks pressable is dead \[(okr|labourrules\+learning|learning\+leaveadv\+loanask)\]'`: exit 0, 8 passed (27.0 s).
     - gm: [labourrules+learning], gm: [okr]; najma, gm: [labourrules+learning], [okr]; mirsal, gm: [learning+leaveadv+loanask], [okr]; elnilein, gm: [labourrules+learning], [okr]. All passed.
   - manager group, `-g 'manager: nothing that looks pressable is dead \[(leaveadv\+loanask\+meetings\+messages\+messaging\+notify-email\+okr|intranet\+learning|intranet\+labour\+learning)\]'`: exit 0, 8 passed (28.9 s).
     - manager: [intranet+learning], [leaveadv...+okr]; najma, manager: same two; mirsal, manager: [intranet+labour+learning], [leaveadv...+okr]; elnilein, manager: same two. All passed.
   - Server stopped afterwards: `E2E_PORT=4311 node scripts/e2e-shard.mjs stop`, exit 0.

Not run: the phone project, the self-tests, the golden shard, leak-bank-hidden, and the employee and it shards that name okr or learning (no failure was reported for them). No screenshots were taken, since this brief does not ask for them.

## Left as it was

- The walk's pass result proves the dead boxes are reachable. It does not check that the okr tiles look right next to the other tiles; the flat-to-linked change in the okr report needs a look by the design controller.
