STATUS: NOT DONE: four e2e tests fail on this branch and also on walk-fix 6 (not caused here), and the golden shard was not run.

# Walk-fix 6b: no form starts on a value the person did not choose

Branch `claude/walkfix-6b-no-preset`, from `claude/walkfix-6-no-preset` (51cf89c).
Rules: WORKER-RULES.md (origin/claude/controller-briefs), docs/design/visual-v2/README.md,
docs/verification/walkfix-6-report.md section 4.

Commits: 54174a2 (group 1), 8bcf810 (group 2), 1d413c3 (group 3), e069dad (group 4),
00c6c1c (group 5), 15806ea (groups 6 and 7), then the final commit (LeaveForm removal,
e2e updates, this report).

## 1. The mechanism

`apps/web/src/ui/templates/ApprovalForm.tsx` gains an opt-in `pick` field property (the
words shown while the field is unchosen) and a `check` field kind (a confirm box).

- A `pick` field starts empty. A select shows `pick` as a disabled placeholder option; an input
  shows it as its placeholder.
- While any `pick` field is empty, Send is `aria-disabled` (not removed), so a tap explains what
  is missing.
- After a tap, each unchosen `pick` field shows its words in a paragraph beside it and gets
  `aria-invalid`.
- Forms without `pick` are unchanged. 30 files use ApprovalForm; only the forms that opt in change.

Other forms (custom, not ApprovalForm) use the same pattern inline: placeholder option,
`aria-disabled` Send, a `tried` flag, a message beside each missing field.

New strings: `apps/web/src/i18n/en/fixPick.ts` and `ar/fixPick.ts`. Arabic is marked
"NEEDS NATIVE REVIEW" with the file's existing header.

## 2. Forms (every form in section 4 of walk-fix 6, plus the principle items found on the way)

Key: "fixed" = starts unchosen and Send waits; "kept" = left as it was, with why.

| # | Page (address) | File:line before | Result |
|---|---|---|---|
| 1 | `#/time-off/more/corrections` attendance correction | `time/more/Corrections.tsx:122,125-130` | Fixed: person, day, state, both clock times and reason start empty. |
| 2 | `#/me/access-request` access or role change | `me/MyAccess.tsx:60` | Fixed: role starts on "Choose a role"; reason gated too. |
| 3a | `#/time-off/more/leave-for` HR records leave | `time/more/LeaveFor.tsx:67` person, `:70` type, `:73-75` dates and reason | Fixed. The silent Annual leave type on this HR form is removed; the employee leave sheet keeps its own type (see section 6). |
| 3b | `#/time-off/more/encash` leave encashment | `time/more/Encash.tsx:104` person, `:106` days | Fixed: person and days (was "1"). |
| 3c | comp-off HR work record (`#/compoff`, work tab) | `compoff/Forms.tsx:74` person, `:76-77` times | Fixed: person, date and both times start empty. |
| 3d | shift change (`ChangeAsk`, `#/me/shifts` for a manager) | `shifts/ChangeUi.tsx:107` person | Fixed: placeholder when there is more than one person. Deviation: this button was already native-disabled until day, shift and reason were chosen, so no message was added. |
| 3e | approval split, second checker (`#/people/requests/splits`) | `people/requests/Splits.tsx:199` | Fixed. |
| 3f | travel ticket (`#/people/requests/travel`) | `people/requests/Travel.tsx:79` traveller, `:82-87` dates | Fixed. |
| 4 | salary revision (`#/pay-run/revisions`) | `pay/Revisions.tsx:131` person, `:135-137` new basic, `:138-139` effective date `2026-11-01` | Fixed: the date (before the demo day) is removed, not moved. |
| 5a | other payment (`#/otherpay/new`) type | `otherpay/OtherForm.tsx:22` | Fixed: type starts on a placeholder; the model's existing `bad-type` check reports it. Deviation: a draft save has no Send gate. |
| 5b | bonus run (`#/pay-run/bonus`) scope | `pay/variable/Bonus.tsx:182` | Fixed. |
| 5c | HR loan or advance (`#/pay-run/loans`) | `pay/Loans.tsx:157` payee, `:161` kind, `:168` months, `:172` first month | Fixed: all four, and the amount. |
| 5d | leave advance (`#/leaveadv/new`) | `leaveadv/Form.tsx:42-46` dates, planned leave, months | Fixed: dates, planned leave, amount and months start empty. |
| 5e | part-day leave (`#/partleave`) | `partleave/Form.tsx:30` day, `:31` part, `:32-33` times | Fixed: day, part and (for hours) both times. |
| 5f | comp-off day request (`#/compoff`) | `compoff/Forms.tsx:18` date, `:19` length | Fixed. |
| 5g | absence record (`#/absence/person/<id>`) | `absence/Person.tsx:62` kind, `:63-64` dates (were today) | Fixed. The dates were not in the brief's list; they are dates nobody chose. |
| 5h | justify an unauthorised absence | `absence/Justify.tsx:29` | Fixed. |
| 5i | unexplained day, "other" kind | `absence/Resolve.tsx:35` | Fixed: kind starts on a placeholder. Save stays native-disabled (already was), no message beside it (deviation). The day and "until" are the row's own day, left as they are. |
| 5j | leave by pasted text (`#/desk/paste`) | `desk/paste/model.ts:72` (silent "travel" reason), `desk/paste/Paste.tsx` | Fixed: a reason select appears with the understood leave, starts unchosen; Send waits. The words no longer set a reason. |
| 6 | manager cover request (`#/me/cover`) | `home/extra/Cover.tsx:152-155`; the suggestion is `wpe-more.ts:288` (data, unchanged) | Fixed: cover starts on "Choose who covers"; the suggestion stays visible as help text; a "Confirm the cover" box must be ticked. Send waits for both. |
| 7 | IT requests (`#/me/ask/new/tpl-it-*`) | `it/ItAskForm.tsx` (defaults were `options[0]`) | Fixed: model, reason, system or folder, rights and topic start unchosen (topic was not in the list; added). Kind, device held, fault, site, needed-by keep their suggestions. Urgency keeps "Normal". |
| - | access request reason, cover dates, Resolve day | see above | Kept or gated as noted. |
| - | LeaveForm.tsx (dead code) | `src/home/LeaveForm.tsx` | Deleted; its only other reference was a line in `scripts/removal/hr.json`, removed too. No importer or test referred to it (the mobile app has its own `LeaveForm.tsx`). |

Left as they are (brief, LEAVE AS THEY ARE): expense claim date = today (`home/extra/MyExpenses.tsx:138`);
OCR amounts shown for the person to confirm (`:140-146`); employee loan repayment months 6
(`loanask/Form.tsx:35`); change-of-details field "Mobile number" (`MyChange.tsx:54`, the new value is
still required); leave Type "Annual leave" on the employee leave sheet (`RequestSheet`, kept by walk-fix 6).
Also kept, not in the list: the part-day leave type "annual" (`partleave/Form.tsx`, default type,
which is the same family as the leave Type above), and the cover dates, which stay prefilled from the
person's own leave record and are editable.

Not touched: "Request a hire" (another branch); `apps/web/e2e/golden`; `packages/**`.

## 3. Tests

New unit files (28 tests, all pass):

| File | Tests | Covers |
|---|---|---|
| `tests/unit/walkfix6b-corrections.test.tsx` | 3 | group 1 |
| `tests/unit/walkfix6b-access.test.tsx` | 3 | group 2 |
| `tests/unit/walkfix6b-persons.test.tsx` | 7 | group 3 (leave for, encash, work record, shift change, travel, split) |
| `tests/unit/walkfix6b-revision.test.tsx` | 2 | group 4 |
| `tests/unit/walkfix6b-leave-pay.test.tsx` | 10 | group 5 (other payment, bonus, loan, advance, part-day, comp-off day, absence record, justify, unexplained day, paste) |
| `tests/unit/walkfix6b-cover.test.tsx` | 1 | group 6 |
| `tests/unit/walkfix6b-it.test.tsx` | 2 | group 7 |

Existing unit tests changed: none.

Existing e2e specs changed (each chooses the value the form used to start on, so the expectation is unchanged):

| Spec | Change | Reason |
|---|---|---|
| `e2e/sign-in-access.spec.ts` (access request) | selects role "Line manager" by value before the reason | role starts unchosen; the locator is the dialog's first select (the label "Role" matched five elements) |
| `e2e/sweep-people.spec.ts` (cover) | picks the Fatima option, ticks "Confirm the cover" | cover starts unchosen and a confirm box is required |
| `e2e/compoff-bradford.spec.ts` | Length "2" before the first send; HR work record: person (first) and punches 08:00 / 16:00; absence record: Type index 1 (sick) | those values were the old defaults |
| `e2e/it-requests.spec.ts` | "Why you need it" = "New joiner" | the first reason, the old default |
| `e2e/pay.spec.ts` (loan) | person (first), kind loan, months 3, first deduction (first month); the request row is found as the list item holding "New request" | the old link-name locator did not match the row (the link carries the person's name). Not checked against the parent; see section 5 |
| `e2e/partleave.spec.ts` | "half-am" radio checked before send | the old default part |
| `e2e/leave-advance.spec.ts` | days picked on the date grid (10–14 Nov 2026; 25–29 Jan 2027, the 90-day case); "1" month in the limits walk | days and months start unchosen; the date field is a button with a grid, so it is driven like the hiring spec does |
| `e2e/variable-pay.spec.ts` (bonus) | scope "all" before Prepare | the old default scope |
| `e2e/pay-chain.spec.ts` (other payment) | type "bonus" before the payee | the old default type |
| `e2e/red-flags.spec.ts` | justify kind "sick" | the old default kind |

No test was skipped, deleted or weakened. No allow-list, no golden file touched.

## 4. Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1`: exit 0, after each group and at the end.
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 at the end (two long lines were wrapped in group 5 and one in group 6).
- Unit, final: the 28 new walk-fix 6b tests plus 26 related files (walk-fix 6 defaults, amount fields, paycorr, desk, sweep-people, sign-in, esign, absence render, part-day flow, leave advance, comp-off, paste, module boundary, arabic parity, i18n): 29 files, 328 tests, exit 0. The whole web unit suite was not run (the brief forbids it).
- Arabic and copy unit files (`arabic-audit`, `arabic-surfaces`, `demo-copy`, `kit-informational`): 51 tests, exit 0.
- E2E on my own server (`E2E_PORT=4321 node scripts/e2e-shard.mjs serve`, built from this checkout), `E2E_BASE_URL=http://localhost:4321`, `--workers=1 --trace off`, desktop and phone:

| Spec | Result |
|---|---|
| sign-in-access, compoff-bradford, it-requests, partleave, leave-advance, variable-pay, pay-chain, red-flags, warnings, requests-wp14, shift-rotation, scenario-flows, bulk-settle | pass in their final form (desktop and phone where the spec runs both; leave-advance and red-flags skip phone by design; pay-chain was run on desktop only) |
| pay (loan) | pass, both projects |
| sweep-people (cover) | desktop pass; phone fails (see section 5) |
| exit-files | desktop and phone fail (see section 5) |
| pay (expense claim) | desktop and phone fail (see section 5) |

## 5. Failing e2e tests, and the check against walk-fix 6

Four tests fail on this branch. Each also fails on the walk-fix 6 parent (51cf89c), which I built in a
throw-away worktree on its own port and removed after the run; the same tests fail there:

- `exit-files.spec.ts` desktop: axe `label-content-name-mismatch` on `#/time-off/more/cover`, at a
  card link (`#/time-off/shifts/coverage`). This page's file is not changed here.
- `exit-files.spec.ts` phone: "All" segment button not found.
- `pay.spec.ts` "expense-claim-is-decided-through-the-inbox-id" desktop and phone: "Signed off"
  not found on the claim link. Not on a changed form.
- `sweep-people.spec.ts` "cover" phone: the "To sign off" segment is not on the phone layout of the
  HR cover page. Before that step the request is created and shows "Waiting for Fatima".

These are not caused by this branch. They are still failing, so the branch is not done.

The loan e2e locator change (section 3) was not checked against the parent. The parent is the same
code for this list, so the old locator probably failed there too; to confirm, run the parent's
`pay.spec.ts` loan test.

## 6. Default-page text that changes (the golden walk reads these)

No money figure changed: no calculation code changed; money inputs only gain the gate.

Visible on pages without opening a sheet:

- `#/compoff` day request: the "fits" / "does not fit" sentence is hidden until a day and length are chosen; the Length select starts on "Choose the length".
- `#/compoff` work tab: placeholder options "Choose the person" and the messages beside the fields (only after a tap).
- `#/partleave`: the preview and the refusal are hidden until the day, part (and times for hours) are chosen.
- `#/leaveadv/new`: the "recover from" sentence is hidden until a last day is picked; the planned leave select gets "Choose your leave or other dates" when the person has leave.
- `#/absence/person/<id>` record form: kind select placeholder "Choose the kind of absence"; the "days taken" line shows 0 until chosen.
- Justify (an unauthorised absence): kind placeholder "Choose the kind of absence" when the form is open.
- `#/me/shifts` (more than one person): the For select starts on "Choose a person".
- `#/otherpay/new` (a draft): type select starts on "Choose".
- IT request pages (`#/me/ask/new/tpl-it-*`): placeholders "Choose the model", "Choose why you need it", "Choose the system or folder", "Choose the rights needed", "Choose what it is about"; the summary line shows the model name only once chosen.
- `#/desk/paste`: a "Reason" select appears only after text is pasted (new control).

Sheet-only (the page is unchanged until the button is pressed): corrections, access request, HR records leave, encashment, revision, approval split, travel ticket, loan, bonus scope, cover request.

New strings (en/fixPick.ts; Arabic in ar/fixPick.ts, NEEDS NATIVE REVIEW): see the file.

## 7. Other notes

- The branch push printed "This repository moved ... MubinFlow" on the first push; `git ls-remote` confirms
  the branch head is the local head (the push went to the URL in `origin`).
- No model identifier or Co-Authored-By line in commit messages (the system prompt forbids it; the
  reminder's trailer was left out). The Claude-Session trailer is kept.
- Tap targets: the new confirm checkbox sits in its label row (the label is the tap target);
  no new size token or colour was added.
- Not run: the golden shard (`apps/web/e2e/golden`), leak and CSP checks, the whole web unit suite.
  Golden output will change where the default-page text in section 6 changes; the controller should
  regenerate it with figure proof.
