# Restyle instructions (feature pages into the new design)

You restyle a named set of page files into the new visual design
("Visual v2"). You are the only writer on your own branch. Sub-agents,
if any, Haiku medium only. Do NOT use the send_message tool. No pull
request, no deploy.

Your brief gives: your ID, your branch, the base commit, and the
folders you OWN. You edit only files inside those folders (plus their
own CSS modules, their own unit tests, and one row per screen in the
conformance files named below). If a fix needs a file outside your
folders, do not edit it: describe it in your report.

## Setup

    git fetch origin claude/join-final
    git checkout -B <your branch> <base commit>
    pnpm install --frozen-lockfile

Read first (binding):

    git fetch origin claude/controller-briefs
    git show origin/claude/controller-briefs:docs/briefs/WORKER-RULES.md

Then on your checkout: docs/design/visual-v2/README.md (the design kit:
tokens, components, templates, do and do not) and two pages that are
already restyled, as models to copy: one list page and one form or
settings page under apps/web/src/people or apps/web/src/setup that
import from the kit (find them with a search for the kit import path
the README names). Also read how the dead-click helper treats cards:
the Card props `informational` and `container`, StatTile `flat`, and
the stretched-link row pattern.

## What "restyled" means

1. LOOK ONLY. Every behaviour stays exactly as it is: actions,
   guards, switches, validation, data, audit lines, who can open the
   page, what each button does. You change markup and CSS, not logic.
2. TEXT STAYS. Do not change, add or remove any visible wording,
   label, heading or number. (So the golden text files do not move.)
   If the kit template needs a string the page lacks (for example an
   accessible name), add it to the word files in English and Arabic,
   Arabic marked for native review in the existing way, and list it.
3. Use the kit. Page shell and header from the kit templates; cards,
   stat tiles, tables, lists, forms, buttons, chips, empty states,
   sheets and dialogs from the kit components. No one-off copies of
   kit components, no new layout system. Remove the old look's
   private CSS when the kit replaces it.
4. Tokens only: type sizes 12/13/15/17/22/28/56 px; spacing, colour,
   radius and shadow from the tokens; no resting shadows on cards
   where the kit says flat; 44 px minimum tap targets; hover styles
   only inside @media (hover: hover), and nothing reachable by hover
   alone.
5. Honest affordance: something that looks clickable does something;
   something that is only information is marked the kit's
   informational or container way and has no pointer cursor.
6. Works at 390 px wide (no sideways page scroll; tables reflow or
   scroll inside their own region) and at 1440 px; works in Arabic
   (right to left, no clipped labels); works in dark and light themes
   if the kit has both; keyboard focus is visible and in order.
7. Money stays masked by Hide amounts exactly as before; use the same
   masking helper the page used.
8. Lines at most 80 characters; British spelling; never the word
   "approved" in anything a user reads; no Date.now() or new Date()
   outside main.tsx; no `as any`, no ts-ignore.

## Tests

Never weaken, skip or delete a test; never add allow-list or baseline
entries. Unit tests that look for old class names or old markup are
updated to find the same content the new way, equally specific, each
listed in your report. Do not touch apps/web/e2e/golden.
The conformance files (apps/web/tests/unit/ui-conformance.baseline.json
and docs/verification/ui-conformance.latest.json) have one row per
routed screen: if your screens' measures improve, update only your
screens' rows to the measured values (run the project's conformance
command for your screens if one exists; otherwise leave the files and
say so).

## Checks (real exit codes, never read after a pipe)

Everything in the FOREGROUND. Do not run the whole web unit suite and
do not wait on background runs. After each folder:

    pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?      (0)
    rm -rf apps/web/e2e-progress; pnpm lines                 (0)
    cd apps/web && pnpm vitest run <unit test files of that folder>

(If the rm is refused, run lines anyway and say so.) At the end, with
`node scripts/e2e-shard.mjs serve`: the e2e specs that cover your
pages (search apps/web/e2e for your page addresses), desktop and
phone, each in the foreground; e2e/phone-no-sideways.spec.ts on the
phone project; and the no-dead-clicks self-tests on desktop. Take one
screenshot of each restyled screen at 1440 x 900 and 390 x 844
(JPEG quality 70, under 150 KB) into docs/design/visual-v2/restyle/
<ID>/ and LOOK at each one yourself: fix what looks broken before you
report.

## Order and pushing

One commit per folder; push after each folder so partial work is kept.
If you run out of time, finished folders are still useful: say which
are done.

## Report

docs/verification/restyle-<ID>-report.md on your branch, updated after
every folder. First line: "STATUS: IN PROGRESS (n of m folders)" while
working, then "STATUS: DONE" or "STATUS: NOT DONE: <one line why>".
Then a table: screen (page address), file, kit template and components
used, done or not; strings added; tests changed with reasons; anything
needed outside your folders; exit codes; the screenshot file names.
