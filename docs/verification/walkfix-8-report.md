STATUS: NOT DONE: e2e checks and the targeted unit run still to be confirmed (see exit codes below)

# Walk fixes 8 (employee small fixes), branch claude/walkfix-8-employee-small

Commits: c1fb362 (A and B), 1fd8190 (C), e8738a3 (D), plus the report commit.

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
