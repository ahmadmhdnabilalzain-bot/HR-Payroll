STATUS: NOT DONE: the sign-in screen still shows demo wording with the switch off, the withdraw-consent decision is open, and the e2e run predates the route gate (see Not done)

# Walkfix 17 report (branch claude/walkfix-17-demo-letters)

## Fix A: demo controls

Cause: demo seat switches were in the command bar's "Do" group, which
ranks first, so a typed name's "Demo: switch to <name>" beat the real
"Message <name>" result. Demo controls had no shared container and no
single switch.

Changes:
- `apps/web/src/shell/commands.ts`: demo switches are group "demo" (last
  in GROUP_ORDER), built by `demoSwitches`, only when the switch is on.
- `apps/web/src/shell/scope.ts`: `demoGroupWanted` (query names demo or
  switch, or fewer than 4 real results) and group lists.
- `apps/web/src/shell/CommandPalette.tsx`: the "Demo only" group is shown
  only when `demoGroupWanted`.
- `apps/web/src/demo/controls.ts` (new): the one switch, build flag
  `VITE_DEMO_CONTROLS`, default ON; `setDemoControlsShown` for tests.
- `apps/web/src/demo/DemoOnly.tsx` + `.module.css` (new): the one
  container, a quiet dashed inset named "Demo only: for the
  demonstration, not part of the product".
- Wrapped in DemoOnly: RoleMenu "Demo: switch person", "Demo: switch to a
  seat", "Reset the demo story" (`shell/RoleMenu.tsx`); the Home clock
  "Demo controls" box (`clock/ClockCard.tsx`); the "Try a sample" picker
  (`docread/DropDocument.tsx`, My expenses and other drop bars); the
  in-page "Demo: switch to" buttons on pay expenses
  (`pay/Expenses.tsx`), pay parts (`pay/parts.tsx`), pay approval
  (`payrun/ApproveStep.tsx`), new employee (`people/more/NewEmployee.tsx`),
  offers (`people/moves/Offers.tsx`), letters (`people/papers/Letters.tsx`).
- Hidden with the switch off: the demo ribbon (`shell/TopBar.tsx`), the
  "Demo reader" note (`docread/DropDocument.tsx`), the photo-sheet line
  "The demo clock is used here" (`clock/Sheets.tsx`, replaced by
  `swMisc.clockPhotoTimeProduct`, new in en and ar).

Discrepancies with the brief (verified in code):
- The People list header has no demo switch (`people/PeopleWorkspace.tsx`
  renders only an "add employee" link). Nothing was moved from it.
- Home and My expenses have no "Fictional demo data" footer. It renders
  on the profile (`people/Profile.tsx`) and payslip (`people/Payslip.tsx`)
  pages, once each, and is kept.

Text changed per seat (switch ON, the default): none. With it OFF, the
ribbon, the demo box, the switch buttons and the "Try a sample" and
"Demo reader" text are not shown; the photo line reads the product
wording instead.

Tests:
- `tests/unit/palette-demo-last.test.ts` (new, 10 pass): demo group last;
  a typed name never leads with a demo switch; the group's visibility
  rule; the flag's values.
- `tests/unit/demo-off-pages.test.tsx` (new, 9 pass): with the switch OFF,
  (a) no `[data-demo-only]` container renders on Home, My expenses, People
  or the command bar; (b) the command bar, filtered by "switch", shows no
  "Demo: switch to" and no "Demo only" group; (c) the labels "Demo
  controls", "Demo reader", "Try a sample", "Demo: switch to" and "Demo
  only" are absent; (d) the demo mailbox (`me.demo-mailbox`) is not in
  `areasFor` and its route is closed by `mayOpen`. With the switch ON,
  Home shows the demo box and the mailbox is listed. Allowed, per the
  controller: seed names such as "Zarqan Demo Bank" and the kept footer.
- Route gate: `nav/types.ts` `demoOnly`; `nav/registry.ts` `isReachable`
  and `mayOpen` drop a demo-only area while the switch is off;
  `nav/areas/notify-email.ts` marks the mailbox demo-only. A route to a
  closed demo page falls through to the standard "outside your view" page.

Default-page text changes: none in the default (switch ON) build.

## Fix B: employee opens own issued letters

Cause: a seeded paper letter in the employee's requests list had no
link (`me/requests-model.ts` set `href` only for catalogue letters), and
the document page offered "Download draft" to every viewer for an
unissued letter.

Changes:
- `apps/web/src/me/requests-model.ts`: a paper letter's href is
  `docHref("letter", id)`; each letter row carries `issuedOn`.
- `apps/web/src/me/MyAsks.tsx` + `MyAsks.module.css` (new): the status cell
  shows "Issued <date>" once issued (`swProMeDocs.meAsksIssued`, en and ar).
- `apps/web/src/docs/access.ts`: `mayDownload(viewer, doc)`: a draft is
  taken by HR and the GM only.
- `apps/web/src/docs/DocPage.tsx`: no download or print menu for a draft
  the viewer may not take.

Default-page text changes per seat: the employee's requests list gains
"Issued <date>" under each issued seeded letter's status (HR and the
GM see the same wording on the letter record; unchanged). No figure moves.

Salary figures in a letter are unchanged and still masked by Hide amounts.

Tests:
- `tests/unit/employee-letter-open.test.ts` (new, 6 pass): own letter
  opens; a colleague is refused; an unissued letter is not downloadable by
  the employee; an issued one is; HR may take a draft; the list links to
  the document with its issue date.

## Checks (exit codes)

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: 0
- `rm -rf apps/web/e2e-progress; pnpm lines`: 0
- Targeted unit files (`npx vitest run`): palette-actions, palette-rank,
  palette-demo-last, letter-status, papers, docs-open, expenses-reflect,
  employee-letter-open, seat-matrix, requests-wp14, asks: 11 files, 139
  tests passed (run before the last DocPage edit); palette-demo-last and
  employee-letter-open re-run after it: 16 passed.
- `demo-off-pages.test.tsx`: exit 0, 9 pass (after the controller's list).
- `pnpm -r typecheck`: exit 0; `pnpm lines`: exit 0; touched unit files
  (demo-off-pages, palette-demo-last, palette-actions, palette-rank,
  employee-letter-open): 49 pass.
- E2E (`node scripts/e2e-shard.mjs serve` on port 4273, specs
  `papers`, `asks-bb1`, `open-document`, `action-first`,
  `ux-shell-modes`, `smoke`, desktop and phone, `--workers=1 --trace off`):
  84 passed, 12 skipped, 0 failed (`/home/user/e2e1.log`). The seat
  switch helpers are exercised by these specs; I did not check each helper
  separately.
- Golden shard: not run. `apps/web/e2e/golden` is untouched.

## Not done

- The sign-in screen (`shell/SignIn.tsx`, "People in the demo story",
  "Demo sign-in") still shows demo wording with the switch off. Not in the
  controller's list; needs a decision.
- The "withdraw consent" button sits inside the demo box, so it is hidden
  with the switch off (decision open).
- The e2e run (84 passed, 12 skipped) predates the route gate in
  `nav/registry.ts`. `notify-email.spec.ts` runs with the switch ON, so it
  is unaffected by default, but it was not re-run.
- The sign-in screen still shows demo wording with the switch off.
- The "withdraw consent" button sits inside the demo box, so it is hidden
  with the switch off. Needs a decision.
- The brief's "People header" control and "Fictional footer on Home and My
  expenses" do not exist in the code (see discrepancies).
