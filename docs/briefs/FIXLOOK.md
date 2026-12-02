# Look fixer (fix what the look scouts found)

Read docs/briefs/WORKER-RULES.md and docs/briefs/RESTYLE.md on this
branch FIRST: every rule in them applies (look only, text stays, kit
only, tokens, tests, foreground checks). No sub-agents. Do NOT use
send_message. No pull request, no deploy. Push only to your own branch.

## Base

    git fetch origin claude/design-joined-c
    git checkout -B <your branch> origin/claude/design-joined-c
    pnpm install --frozen-lockfile

## Your faults

Nine look scouts judged every page from screenshots. Their reports:

    for i in 1 2 3 4 5 6 7 8 9; do
      git fetch origin claude/look-L$i
      git show origin/claude/look-L$i:docs/verification/look/L$i.md
    done

(Their screenshots are on the same branches under
docs/verification/look/L<i>/.) Your brief names page sections: the
first part of a page address, like `reports` in `#/reports/builder`.
Take every row marked BLOCKER or MAJOR, in any of the nine reports,
whose address starts with one of your sections. Then the MINOR rows,
if time is left. The same page may be listed by several scouts: fix
it once.

Find the folder under apps/web/src that draws each page (search for
the section name in the `module.ui.tsx` files and the nav areas). You
may edit only the folders that draw your pages. Never edit
apps/web/src/ui, shell, nav, demo, theme or i18n: if the cause is in
one of them, write it in the report and go on.

## Check each fault live BEFORE fixing

The scouts judged still pictures, so some rows are wrong. Start the
app (`node scripts/e2e-shard.mjs serve` from apps/web), open the page
at the width the row names (sign in with
`localStorage.setItem('signedIn','<seat>')` then reload; seats: L1 to
L4 hr, L5 and L6 gm, L7 it, L8 manager, L9 employee) and decide:

- A table that is wider than the phone but scrolls sideways INSIDE its
  own box is NOT a fault. It was measured: almost every such table
  already scrolls. Mark the row "not a fault: scrolls in its box".
  It IS a fault when the whole page scrolls sideways, when the table
  cannot be scrolled at all, or when it is squeezed so that words break
  in the middle ("Recon-cile", one letter per line): then give the
  cells room (no mid-word breaking; let the table scroll in its box).
- Text or a figure cut off with no way to reach it IS a fault.
- No side gutter (content touching the screen edge) IS a fault: the
  page needs the page shell from ui/templates.
- A button sitting on top of a number, overlapping boxes, content
  under the phone's bottom bar or sticky bar: faults.

Fix each real fault, then open the page again at 390 and at 1440,
take a screenshot, LOOK at it, and confirm the fix and that nothing
else on the page broke. Keep every figure, link, guard and refusal
exactly as it is. Do not commit screenshots.

## Checks (all in the FOREGROUND, never in the background)

1. `pnpm -r typecheck`
2. `pnpm lines`
3. From apps/web: the unit tests that name the folders you changed,
   in batches that each finish inside 8 minutes. NOT the whole suite.

Never change a test to make it pass, never skip or delete a test,
never add an allow-list or baseline entry, never edit golden files.
Do not run the whole web suite, the link walk or the golden shard.

## Report

Commit `docs/verification/fixlook-<ID>.md` and push. First line:
`STATUS: DONE` or `STATUS: NOT DONE: <why>`. Then one row per fault
row you took: page, width, the scout's words, your verdict (fixed, not
a fault and why, or not fixed and why), the file you changed. Then the
real exit code of each check. Commit and push after every five fixes
so partial work is kept.
