STATUS: DONE

**Seat switch (commit 6d92206f1).** The four sales and service desk seats
(sales manager, sales representative, service desk manager and agent) were
in the default role menu, so `helpdesk.spec` matched two items. They now sit
behind the Setup switch "sales-seats", OFF by default (feature-switch/mirror.ts,
words.ts; demo/seats.ts filters holders whose switch is off; crm/seats.ts tags
them). Checks: `helpdesk.spec` desktop 2/2 and phone 1/1 pass; vitest
`seat-matrix`, `b3-switch-unified`, `feature-switch-state`, `crm-removal`,
`crm-boundary`: exit 0, 87 tests pass.

**Sign-in switch name (commit 6d92206f1).** The Feature switches row for sign-in
codes reads "Sign-in with a mobile code" again, the name the feature shipped
with and the Setup heading. `security-sign-in-code.spec` desktop and phone pass.
`security-feature-switches.spec` checks that row by its row name (its nav and
index checks keep the page name) and passes on desktop and phone. The nav label
still reads "Mobile code sign-in"; the two names differ by design, as accepted.

**Toast (commit 25030db28).** The toast enters and leaves by transform only
(200 ms `--dur-base`, `--ease-out`). Neither the text nor the box fades; reduced
motion turns every toast motion off. `toast-motion.test.ts` pins the CSS
contract (6 tests, pass). `notify-email.spec`: desktop `--repeat-each=10`
10 of 10 pass; phone pass.

**Rolling figure (commit a3bd85ae0).** The dimmed digits and the outgoing face
of a swap never go below 0.7 opacity (`FLOOR` in roll.ts). The old face is cut
away at the end of the swap, not faded to 0; the new face comes in from 0.7 to
1. Slide and blur are unchanged. Under prefers-reduced-motion nothing rolls
(`rollRuns`). `roll.test.ts`: 13 of 13 pass; lowering `FLOOR` to 0.6 makes three
tests fail. `planning-wp25.spec` desktop `--repeat-each=20`: 40 of 40 test
executions pass (exit 0); phone exit 0, 2 of 2. Figures, formatting, accessible
text and Hide amounts masking are unchanged. The comment-only line-length fix
after the 20 runs was not re-run through Playwright.

**Walks (commit 25030db28).** `e2e/seat-menu.ts` exports `SALES_SEAT_KEYS`
(picked by grant label) and `switchOnSalesSeats`. `ui-conformance` and
`leak-scan` turn the switch on only for those four seats' walks; the
default-story walks keep it off. `node scripts/e2e-shard.mjs leak-bank-hidden`:
18 passed, exit 0. `node scripts/e2e-shard.mjs ui-conformance`: 8 passed,
9 skipped (phone), 1 failed (default `hr` walk, `#/books/recurring` "No run
yet."; fixed on another branch, not in this one). The four sales walks pass.

**Leak timeout (commit 25030db28).** The test "the switched-on files hold
exactly the routes that need a switch" in `leak-routes.test.ts` has an explicit
20 s timeout, with a comment. The file passes alone (12 of 12).

**Checks.** `pnpm -r typecheck`: exit 0. `pnpm lines` (after
`rm -rf apps/web/e2e-progress`): exit 0. Roll and toast unit tests: exit 0.
