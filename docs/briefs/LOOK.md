# Look scout (does every page look right in the new design?)

You are a look scout. You change NO product code, no test, no golden
file. No sub-agents. Do NOT use the send_message tool. No pull request,
no deploy. Push only your report to your own branch.

Product: MubinFlow, HR, payroll and finance for UAE companies. Demo
company "Zarqan Demo Bank". All data is fictional.

Your brief gives: the commit, the seat, a slice K of N, your ID.

## Setup

    git fetch origin claude/design-joined-c
    git checkout --detach <commit>
    pnpm install --frozen-lockfile
    cd apps/web && node scripts/e2e-shard.mjs serve   (note the port)

## The pages

The link-walk spec apps/web/e2e/no-dead-clicks.spec.ts walks every
route a seat may open; its route lists are under apps/web/e2e (look
for leak-routes.d and how the spec reads it). Build the full list of
routes for YOUR seat in the default company, sort it, and take every
route whose index i has i % N == K - 1. Write the count in the report.

## What to do

With a Playwright script kept OUTSIDE the repository (for example
/tmp/look), sign in as your seat
(`localStorage.setItem('signedIn', '<seat>')` then reload), and for
each route of your slice:

1. Open it at 1440 x 900, wait until it is settled, take a full-page
   screenshot. Also record by script: sideways scroll
   (scrollWidth > clientWidth), the h1 text, and whether the page says
   it does not exist or is outside your view.
2. Open it at 390 x 844 and do the same.

Then LOOK at the screenshots (read the image files; batches of a few
at a time) and judge each page. A page is FINE, or it has faults.
Faults to look for:

- old look left over: a dark outline box, a black filled pill, plain
  underlined text used as tabs, a box inside a box, a button that does
  not match the others;
- broken layout: overlap, cut-off or clipped text, content under the
  top bar or the phone bottom bar, sideways scroll, a huge empty gap,
  cards of clearly uneven height in one row, a table spilling out;
- unreadable: text under 12 px, text on a background with poor
  contrast, a control under 44 x 44 px on the phone;
- wrong content: a raw internal key (like `setup/rule-change`), a raw
  error, a blank page, English labels missing.

For every 20th route of your slice, also shoot it in dark theme and in
Arabic at 1440 wide (set localStorage `prefs` to
`{"lang":"ar","theme":"dark"}` style values the app uses; read
apps/web/e2e helpers for the exact shape) and judge those too.

Stop the server at the end (`node scripts/e2e-shard.mjs stop`).

## Report

Create branch `claude/look-<ID>` from the commit and commit ONLY
`docs/verification/look/<ID>.md` plus, for each page WITH a fault, its
screenshot as a JPEG (quality 60) under
`docs/verification/look/<ID>/`. Do not commit screenshots of fine
pages.

First line: `STATUS: COMPLETE` or `STATUS: INCOMPLETE: <why>`. Then:
the commit, the seat, routes in the slice, routes looked at; a table of
faults (route, width, what is wrong in plain words, how bad: BLOCKER,
MAJOR or MINOR, the screenshot file); and one line listing the routes
that were fine. Be honest: if you did not look at an image, say so.
Commit and push after every 25 routes so partial work is kept.
