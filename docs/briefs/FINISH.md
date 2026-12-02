# Restyle finisher (bring whole folders to the new design)

Read docs/briefs/WORKER-RULES.md and docs/briefs/RESTYLE.md on this
branch FIRST: every rule in them applies (look only, text stays, kit
only, tokens, tests, foreground checks, one commit per folder). This
file says what is different for the finisher wave. No sub-agents. Do
NOT use send_message. No pull request, no deploy. Push only to your
own branch.

## Base

    git fetch origin claude/design-joined-c
    git checkout -B <your branch> origin/claude/design-joined-c
    pnpm install --frozen-lockfile

## Your folders

Your brief names folders under apps/web/src. They are yours alone: do
not edit any other folder, and never apps/web/src/ui, shell, nav, demo
or i18n (shared pieces; if one of them blocks you, write it in the
report and go on).

## The measure

A script classifies each folder. Get it and run it from the repo root:

    git show origin/claude/controller-briefs:docs/briefs/modaudit.py \
      > /tmp/modaudit.py
    python3 /tmp/modaudit.py /tmp/aud.json
    python3 -c "import json;j=json.load(open('/tmp/aud.json'));\
    [print(k,j[k]) for k in '<your folders>'.split()]"

For each folder it prints the class and the CSS files that still hold
old card styling. A folder is NEW when:

1. its pages render kit blocks from ui/kit (Card, StatTile,
   SectionHeader, IconChip, StatusChip, ProgressBar, Avatar, Timeline,
   Delta, EmptyArt), and
2. its page shell and header come from ui/templates, and
3. no CSS file in the folder has private card styling: `box-shadow`,
   `--card-line`, `--elev-*` or `var(--color-surface)`. Replace such a
   private box with the kit Card (or the kit piece that fits) and
   delete the private rule; do not just rename the property.

Your job: every folder of yours is NEW by the script, the pages still
show the same text and do the same things, and they look right.

A folder that renders no page at all (helpers, types, an API mock)
cannot become NEW: say so in the report and leave it alone.

## Checks (all in the FOREGROUND, never in the background)

1. `pnpm -r typecheck`
2. `pnpm lines`
3. From apps/web: the unit tests that name your folders, in batches
   that each finish inside 8 minutes. NOT the whole suite.
4. Look at your pages: `node scripts/e2e-shard.mjs serve` from
   apps/web, open at least one page per folder at 1440 wide and at 390
   wide with Playwright (sign in with
   `localStorage.setItem('signedIn','hr')` then reload), take a
   screenshot, LOOK at it, and fix what is broken (overlap, cut-off
   text, a box inside a box, missing spacing). Stop the server after.
   Do not commit the screenshots.

Never change a test to make it pass, never skip or delete a test,
never add an allow-list or baseline entry, never edit golden files.
Do not run the whole web suite, the link walk or the golden shard.

## Report

Commit `docs/verification/finish-<ID>.md` and push. First line:
`STATUS: DONE` or `STATUS: NOT DONE: <why>`. Then a table with one row
per folder: class before, class after (from the script), pages you
looked at, and what is still old and why. Then the real exit code of
each check. Commit and push after EACH folder so partial work is kept.
