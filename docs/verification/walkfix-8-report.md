STATUS: NOT DONE: two e2e failures on pages I did not change are not yet shown to pre-date this branch (no base run); the full unit suite did not finish

# Walk fixes 8 (employee small fixes), branch claude/walkfix-8-employee-small

Commits: c1fb362 (A and B, one commit: both live in one sheet), 1fd8190 (C), e8738a3 (D), a registry expectation commit (kernel.expect.ts for req-withdraw), plus the report commits. Push: origin/claude/walkfix-8-employee-small at the final commit (git ls-remote matches HEAD). The push printed a 'repository moved' notice from the remote; the branch update itself was accepted.

## A. Change of details: one waiting request per item

Cause: `apps/web/src/me/MyChange.tsx` (submit) dispatched `req-new` with no check, so asking again for an item already waiting (for example the seeded mobile change of 26 October, `packages/demo-data/src/wpe-requests.ts:73`) added a second waiting request.

Changed:
- `apps/web/src/ui/templates/ApprovalForm.tsx`: optional `notice(values)` prop shows a line before sending and changes the submit label (`Replace it`). Cancel stays.
- `apps/web/src/me/change-item.ts` (new): `waitingFor` (open requests for the same person and item, newest first) and item word and hint keys.
- `apps/web/src/me/MyChange.tsx`: on replace, each waiting request gets `req-withdraw`, then the new `req-new`.
- `apps/web/src/demo/requests-state.ts`: new action `req-withdraw` (sets the step to `withdrawn`).
- `apps/web/src/people/requests/model.ts`: `ChangeStatus` gains `withdrawn` (not open).
- `apps/web/src/people/requests/words.ts`: `withdrawn: ["Withdrawn", "quiet"]`.
- `apps/web/src/people/requests/module.ts`: registers `req-withdraw`.
- `apps/web/src/demo/audit-actions.ts`: audit line for `req-withdraw` (`people.request-withdrawn`); `apps/web/src/demo/audit-coverage.ts`: `req-withdraw` added to LEGACY_AUDITED.

Text (new): line shown before sending: "A change to {item} is already waiting with HR, sent {date}." (for mobile: "A change to your mobile number is already waiting with HR, sent 26 October."); button "Replace it"; toast "The waiting request is withdrawn and the new one is sent to HR." (EN and AR in `i18n/en|ar/swProMeDocs.ts`).

Tests: `tests/unit/walkfix8-change-details.test.ts`:
- "the seeded mobile change is waiting, sent 26 October"
- "an item with nothing waiting is not flagged"
- "replacing withdraws the waiting one: one waiting left, HR count holds"
- "the withdrawal and the new request each write an audit line"
E2E updated: `e2e/scenario-journeys.spec.ts` J5 (was: expects "Change sent to HR."; now expects the waiting line and "Replace it", then the replaced toast). Reason: Jose already has a waiting mobile change, so the old expectation no longer holds.

Known gap: the `withdrawn` word is in `people/requests/words.ts`, which is English-only by its own header, so no Arabic was added for that word.

## B. Hint under "The new value" matches the item

Cause: `swProMeDocs.meChangeHelp` was one static string ("For a dependant: the name and the relationship.") on every item.

Changed: `ApprovalForm` field `helpFor(values)` (new, optional); `MyChange` uses `ITEM_HINT` by item id. Hints (EN, AR): mobile "The number in international form, for example +971 5x xxx xxxx." (AR example uses digits only: "+971 50 000 0000", because the parity audit flags Latin letters in Arabic text); address "The building, the area and the emirate."; emergency "The name, the relationship and the number in international form."; marital "The status as it stands, for example Married."; name "The name exactly as it is on your passport."; dependant "The dependant's name and the relationship."
Old string removed: "For a dependant: the name and the relationship." (EN) / "للمعال: الاسم وصلة القرابة." (AR).
No product format validator exists for the mobile field; the hint gives the format as an example.

Tests: `tests/unit/walkfix8-change-details.test.ts`: "every item in the list has its own hint", "the mobile hint states the international form", "the dependant hint names the name and the relationship", "the address hint names building, area and emirate".

## C. Notices: a title opens the notice

Cause: `apps/web/src/home/inbox/model.ts` `inboxNotices` set each row's href to the related record (`noticeHref`). For non-office roles the pay target became `#/me/payslips`, so the title of "October salary date and cut-off" opened My payslips. Seeded notices checked (packages/demo-data/src/wp10.ts:504-564): notice-001 (pay, payslips for staff), notice-002 (growth cycle), notice-003/004/007 (person pages), notice-005 (no target), notice-006 (me/calendar), notice-008 (me/payslips, correct before).

Changed:
- `model.ts`: `href` is always the notice's own page (`#/home/notices/<id>`); new `related` (href and a named label) from `noticeRelated`.
- `home/inbox/InboxPages.tsx` NoticePage: shows the related page as a separate link inside the notice card (button style).
- Title, date and sender already appear on the notice page (RecordTabs title, posted-by stat).

Text (new, EN and AR in `i18n/en|ar/inbox.ts`): "Open the appraisal cycle", "Open team reviews", "Open my appraisal", "Open the person's record", "Open my payslips", "Open the related page".

Tests: `tests/unit/walkfix8-notices.test.ts`: "every notice's title links to its own page, for every role"; "the October salary date notice names my payslips as its own link"; "a notice with no related page has no related link"; "each related link carries a named label, not a bare URL".

## D. My expenses: New claim first

Cause: `apps/web/src/home/extra/MyExpenses.tsx` rendered `<DropBar target="expense" />` before `FilterList`, so the receipt reader sat above the page and pushed the list header (with New claim) down.

Changed: reader moved after the list into `<details>` with `<summary>` "Start from a receipt" (collapsed by default). New claim stays in the list header (unchanged button). The demo-only sample line stays inside the reader.
Text (new, EN and AR in `i18n/en|ar/swMisc.ts`): "Start from a receipt" (`swMisc.homeFromReceipt`).
Not built: a receipt entry inside the claim sheet (ApprovalForm has no slot for it). The claim sheet can still be prefilled from a receipt draft as before.

E2E updated: `e2e/docread.spec.ts` (employee receipt test) clicks "Start from a receipt" before choosing the sample. Reason: the reader is now collapsed.

Tests: `tests/unit/walkfix8-expenses.test.tsx`: "New claim comes before the receipt section in the page"; "the receipt section is collapsed and named as a secondary action"; "the reader's container sits inside the collapsed section only". The reader's own text is not asserted in unit tests (it does not render in the unit environment); e2e covers it.

## Default-page text (golden)
- Added on the expenses page (me/expenses, in golden walk for HR and GM): "Start from a receipt". Not added to the golden files (not edited, per rules).
- Changed on the Notices page: no visible text change (titles are the same, links only).
- Change sheet (not on default walk): removed "For a dependant: the name and the relationship."; added the hint and item strings above.

## Checks (exit codes)

- `pnpm -r typecheck > /tmp/tc.log 2>&1` exit=0 (run after the final code change to the web package; re-checked after the registry commit: web typecheck exit=0).
- `rm -rf apps/web/e2e-progress; pnpm lines` exit=0 (line length ok, max 80).
- Full `tests/unit` (vitest, 613 files): the background run died before its summary (no exit line; no vitest process left). Not a pass. Not re-run in full.
- Targeted unit files (254 files touched by name: requests, inbox, notices, expenses, audit, registry, i18n, docread, the three walkfix8 files), foreground: 3437 passed, 1 skipped, 2 failed in kernel-registry.test.ts (req-withdraw not declared). Fixed by `src/people/requests/kernel.expect.ts`; kernel-registry.test.ts then exit=0 (21/21). arabic-parity.test.ts failed on the Latin letters in the Arabic mobile hint; fixed (digits only); exit=0 (5/5).
- e2e (preview on E2E_PORT=4290, `E2E_BASE_URL=http://localhost:4290`, one run at a time, --trace off):
  - desktop, scenario-journeys + sweep-people + workflow-builder + red-flags: exit=0, 24 passed (includes J5 change of details, and the expense claim tests).
  - desktop, docread + no-dead-bell + no-dead-clicks: no-dead-bell passed alone (9.1s; it timed out at 3 min inside the full run). docread's employee receipt test ran in the first desktop pass and passed (2.8s).
  - desktop, no-dead-clicks payelements group: FAILS (8 failures in the hr/gm/najma/mirsal/elnilein variants): "#/payelements | tile | The next pay run The switch is off..." dead-click. Not on a page I changed; not yet run on the base commit.
  - phone, scenario-journeys J5 passed; sweep-people expenses (3 tests) and axe My expenses passed; docread and workflow-builder were skipped on phone by their own tests; phone-no-sideways passed.
  - phone, sweep-people 'cover: a manager asks, HR agrees' FAILS (locator 'To sign off' button not found, 30s timeout). Not a page I changed; not yet run on the base commit.
- The e2e golden shards were not run and the golden files are untouched.

Open items: (1) show the two e2e failures also fail on the base commit c85585e or fix them; (2) a full unit run; (3) Arabic for the 'withdrawn' word (words.ts is English-only); (4) the receipt entry inside the claim sheet was not built.
