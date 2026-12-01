# Verification: claude/b9-engagement (1 Dec 2026)

## What was built

Two Engagement extras, both OFF by default behind Setup switches.

### 1. Polls (switch: Polls)
- One question, single or multiple choice, sent to the company, one
  department, or a named list of people.
- Anonymous option: votes are stored without a name.
- Minimum group size: results stay hidden until at least 5 people have
  voted (a setting below 5 is raised to 5).
- Results are shown only after the poll closes, so a live tally cannot be
  differenced against the who-has-voted list.
- Open and close dates; HR can close early.
- One vote per person (refused in the reducer as well as the screen).
- Results: a simple bar chart to HR, the General manager and the author; to
  voters too if the author chooses "voters" to share.
- Audit line for save, publish, close and each vote (no choice recorded).

Routes (`#/engage/...`): `polls`, `poll/<id>`, `poll-builder[/<id>]`.
Home tile: "Polls" (own count of polls waiting for the viewer's vote).

Not built: posting a poll into the company announcements channel (the
existing messages module has its own poll; not connected). No site
audience: the people data has no site field.

### 2. Recognition points and rewards (switch: Recognition points and rewards)
- Monthly allowance: 100 points per person to give, reset each calendar
  month (the demo's month).
- Praise posts may carry 5, 10 or 20 points from the giver's allowance;
  points received follow the post.
- Rewards catalogue (fictional, points only, no money): HR adds and edits
  items; inactive items are hidden from people.
- Redemption is a request. HR signs off or declines (decline needs a
  reason). A person cannot decide their own request.
- Balance = points received less signed-off redemptions. Held requests
  reduce what can be requested.
- Misuse report: any working seat can report a praise post (reason of at
  least 5 characters); HR resolves it with a written resolution.
- Reports: company totals and a department breakdown under the group-size
  rule (`suppressRows`); a manager sees only their own team.
- Points never touch the pay run, any headline figure or any tile in
  "Waiting for a decision". Nothing in the points code imports pay.

Routes: `points`, `redeem`, `rewards` (HR), `points-report`.
Home tile: "Recognition points" (points the viewer can request; own count).

### Setup
`Setup` section `engage-extras` (route `#/engage-extras`): one switch per
extra, a change log and undo. Only HR and the General manager can flip
them. Switching an extra off hides its pages (the `EngageView` returns
"Not available") and its navigation entries (`nav/registry.ts` via
`engage/xtra/mirror.ts`).

## Files
- `apps/web/src/engage/xtra/` switch state, mirror, audit, words, Setup
  screen, tiles, navigation areas.
- `apps/web/src/engage/polls/` types, model, state, validate, words and
  screens (`PollsRoute`, `PollList`, `PollPage`, `PollBuilder`).
- `apps/web/src/engage/points/` types, model, state, seed, words and
  screens (`PointsRoute`, `ReportPost`, `usePoints`).
- `apps/web/src/engage/Give.tsx`: optional points choice (only when the
  points switch is on).
- `apps/web/src/engage/KudoCard.tsx`: "Report this post" (only when on).
- `apps/web/src/engage/module.ts`, `module.ui.tsx`, `EngageView.tsx`,
  `kernel.expect.ts`, `apps/web/src/nav/registry.ts`.
- `apps/web/tests/unit/module-state.test.ts`: registers `engage/xtra/mirror.ts`.

## Tests
- `engage-polls.test.ts`, `engage-points.test.ts`,
  `engage-xtra-switch.test.ts` (new): 65 tests, pass.
- Existing `engage.test.ts`, `engage-render.test.tsx`, `kernel-registry.test.ts`,
  `module-state.test.ts`, `talentx-switch.test.ts`: pass.
- `npx tsc --noEmit -p .`: 0 errors.
- `node scripts/check-line-length.mjs`: max 80, ok.
- Full `npx vitest run tests/unit`: see the result line recorded below.

## Not done (honest list)
- No e2e spec and no entry in `apps/web/scripts/e2e-shards.mjs`.
- Golden files untouched. The new "Recognition points" and "Polls" text
  appears only when a switch is on, so the default walk should not change;
  this is not yet proven by running the golden shard.
- Arabic copy is authored by Claude and marked NEEDS NATIVE REVIEW.
- Announcements integration and site audience: not built.
- Polls and points are not in the Home story of the sample company (both
  switches are off).
- Leak shard (`leak-bank-hidden`) not run.

## Security review fixes applied
- Polls: results and the who-voted list are hidden until the poll closes
  (differencing risk).
- Points: the requester cannot decide their own redemption (UI and reducer).
