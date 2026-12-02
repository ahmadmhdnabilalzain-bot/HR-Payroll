# Dead-click fixer (design line)

Read docs/briefs/WORKER-RULES.md and docs/briefs/RESTYLE.md on this
branch FIRST: every rule in them applies. No sub-agents. Do NOT use
send_message. No pull request, no deploy. Push only to your own branch.

## Base

    git fetch origin claude/design-joined-c
    git checkout -B <your branch> origin/claude/design-joined-c
    pnpm install --frozen-lockfile

## Your failures

Ten runners walked every page with apps/web/e2e/no-dead-clicks.spec.ts
and reported what looks pressable but does nothing:

    for i in 1 2 3 4 5 6 7 8 9 10; do
      git fetch origin claude/run5-g$i
      git show origin/claude/run5-g$i:docs/verification/runs5/g$i.md
    done

Your brief names page sections (the first part of a page address, like
`okr` in `#/okr/report`). Take every failure, in any of the ten
reports, on a page of your sections. The same page fails once per
company and per seat: fix it once.

Read the top comment of apps/web/e2e/no-dead-clicks.spec.ts: a card in
a set of cards, a list row among rows that are links, and a row that
names a person must each reach a control, unless marked as plain
information. Almost all failures come from the restyle: content was
put into the kit Card (apps/web/src/ui/kit/Card.tsx, read its props),
and the walk now sees a set of cards with nothing to press.

For each dead box, decide which it truly is, in this order:

1. It shows a count, a name or a status of something that has its own
   page or list (for example "Objectives 14", "30 People", a row
   "Sick leave" among rows that open): make it open that page. Use the
   Card's `href`, or wrap the row in the same link its sibling rows
   use. The link must be one the seat may open: build it the way the
   neighbouring links on that page are built (never a hard-coded
   address the seat is refused). This is the preferred fix.
2. It is a box that only HOLDS other controls or content sections:
   give the Card `container`.
3. It is truly information only (an empty-state note, an explanation,
   a figure with no page behind it): give the Card `info`, or put
   `data-static` on a plain element.

Never mark a box as information just to silence the walk when a real
destination exists. Never change the spec, its lists, or any test.
Keep every figure, guard and refusal exactly as it is. You may edit
only the folders that draw your pages; never apps/web/src/ui, shell,
nav, demo, theme or i18n (if the cause is there, report it).

## Checks (all in the FOREGROUND, never in the background)

1. `pnpm -r typecheck`
2. `pnpm lines`
3. From apps/web: the unit tests that name the folders you changed, in
   batches that each finish inside 8 minutes. NOT the whole suite.
4. Prove the fix with the walk itself, only for your pages. From
   apps/web: `node scripts/e2e-shard.mjs serve`, then run the failing
   tests by title, one seat group at a time, with a 9-minute limit:

       E2E_BASE_URL=http://localhost:<port> pnpm exec playwright test \
         --trace off --project=desktop --workers=1 \
         e2e/no-dead-clicks.spec.ts -g "<part of the test title>"

   Use the exact titles from the runner reports (for example
   `hr: nothing that looks pressable is dead \[okr\]`). Report each
   result. Stop the server afterwards.

## Report

Commit `docs/verification/deadfix-<ID>.md` and push. First line:
`STATUS: DONE` or `STATUS: NOT DONE: <why>`. Then one row per dead
box: page, the box, which of the three it was and why, what it opens
now. Then the real exit code of each check and each walk test.
Commit and push after every page so partial work is kept.
