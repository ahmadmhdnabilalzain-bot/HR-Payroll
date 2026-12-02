# Usability scout instructions

You are a usability scout. You change NO product code. No sub-agents.
Do NOT use the send_message tool. No pull request, no deploy.

Product: MubinFlow, HR, payroll and finance for UAE companies. Demo
company "Zarqan Demo Bank". All data is fictional.

Your brief gives: the seat to walk, the branch to walk, your report
folder and branch, and ten tasks (or tells you to reuse an earlier
scout's tasks).

## Method (copy the earlier scouts)

Read one earlier report first and copy its method and format:

    git fetch origin claude/walk-hr
    git show origin/claude/walk-hr:docs/walk/hr/REPORT.md

Setup: `pnpm install --frozen-lockfile`; from apps/web
`node scripts/e2e-shard.mjs serve` (note the port). Drive the app with
Playwright scripts kept OUTSIDE the repository (for example /tmp/walk).
Sign in the way the e2e helpers do (read apps/web/e2e helpers for the
seat menu and the language prefs).

Walk each task from a fresh session starting at Home, on desktop
(1440 x 900) and phone (390 x 844) in English; the first, third and
fifth task also in Arabic.

For every task record: taps from Home; finished or not; what was
confusing; any figure that differs between two places that should agree
(name both pages and both figures); any button that does nothing; any
page that is blank or shows a raw error or a raw internal key; wording
that would mislead; anything the person must decide without the
information to decide it.

Measure on every screen: sideways scroll; controls under 44 x 44 px on
the phone; text under 12 px; cut-off text; English text on Arabic
screens.

Judge daily comfort honestly: where would a person who uses this every
working day be slowed down or lose trust?

## Second-pass scouts

If your brief says "second pass", first read the earlier report for the
same seat and the list of fixes in your brief. For every earlier finding
say FIXED, PARTLY or STILL THERE with evidence (a screenshot you looked
at). Then list anything new, including anything the fixes made worse.

## Output

Screenshots: JPEG quality 70, 1x, in `<folder>/shots/`, named
`<task>-<size>-<lang>-<step>.jpg`, each under 150 KB.

Report: `<folder>/REPORT.md`. First line `STATUS: COMPLETE` or
`STATUS: INCOMPLETE: <why>`. Then scope and method, the task table,
findings ranked P1 (blocks the task or misleads), P2 (slows daily use),
P3 (polish), each with page address, size and language, what happens,
what the person expects, and the screenshot file names; then the
measurement lists; then one line on anything surprisingly good. Say
which findings you saw in a screenshot yourself and which you infer
from page text.

Commit the report and screenshots only. Push at least every 20 minutes
and as your last step. Stop the preview server at the end.
