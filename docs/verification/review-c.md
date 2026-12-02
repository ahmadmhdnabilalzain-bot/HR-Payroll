STATUS: DONE

# Review c: claude/s3-sales-ledger (head 32f76f91)

Brief: docs/briefs/REVIEW.md and WORKER-RULES.md on claude/controller-briefs.
Plan read: claude/s3-sales-ledger-plan, docs/plans/sales-register-into-ledger.md.
Reviewer change: none to code. This file only.

## Verdict: NOT READY

Blockers (details in the findings table):

1. The default demo story moves (receivables, VAT boxes, trial balance,
   journal count, budget). The brief says headline figures do not move, and
   the plan's own step 2 says "wire behind a flag, default off". (H1)
2. Register rows post into closed months (13 of 17 journals, Jul to Sep
   2026). The period lock is bypassed. (H2)
3. An allocated receipt can be deleted, and its journal disappears with it.
   The brief requires a reversal journal instead. (H3)
4. A credit note reverses a signed-off invoice with no second sign-off, and
   the maker can undo it. (H4, pre-existing on integration-final)
5. `pnpm lines` fails at the branch head (two lines over 80 characters). The
   author's report says it passed. (H5)

READY AFTER THESE FIXES would need H1 and H4 decided by the owner, so the
verdict stays NOT READY until then.

## Facts established

- **Ancestry.** 32f76f91 (also the branch head) is NOT an ancestor of
  claude/integration-final (`git merge-base --is-ancestor` exits 1). So the
  review is of the diff against the merge base, not of integration-final.
- **Merge base.** 04efb9f3 (2026-12-01, "Seed test: build ledger amounts with
  ledgerFils"). It is in integration-final's history.
- **Distance.** The branch is 9 commits ahead of the merge base. integration-
  final is 408 commits ahead of it, so the branch is 408 behind.
- **Conflicts.** `git merge-tree --write-tree` exits 0: no textual conflicts.
  Three files are touched on both sides (books-recurring.test.ts,
  entities-scope.test.ts, ledger.test.ts). git merged them cleanly. Only
  ledger.test.ts was reported as auto-merged. Trial merge via
  `git merge-tree` (no ref written); nothing pushed except this report.
- **Scope of the branch.** The diff is 34 files, +923 / -141, and it is the
  sales register posting into the ledger. The sales module's invoices,
  receipts and voids already exist on the base. The branch does not change
  them: `sales/postings.ts`, `reduceMoney.ts`, `reduceDocs.ts`, `rules.ts`,
  `vat.ts`, `world.ts`, `audit.ts` and `state.ts` are byte-identical between
  the branch and integration-final. So the invoice and receipt checks below
  are on live code.
- **Register.** 17 rows (`taxreturns/sales-register.ts`, 4 months of 4 rows
  plus 1 credit note). Posted with `history: true`.
- **Run by me.** `npx vitest run tests/unit/register-ledger.test.ts` plus a
  throwaway probe (not committed): 7 of 7 pass. The probe found 17 register
  journals, of which 13 are dated 2026-07-25 to 2026-09-25. `CLOSED_BEFORE`
  is 2026-10 (`ledger/periods.ts:17`), so those are closed months.
- **Run by me, failing.** `pnpm lines` at 32f76f91 exits 1:
  `apps/web/e2e/demo-books.spec.ts:8` and `apps/web/src/ledger/words.ts:66`.
- **Not run by me.** The full unit suite, the e2e shards, typecheck, and the
  engine suite. The author reports them green, but I have not verified that.
- **Payroll headline figures.** The diff touches no pay, hiring, leaver or
  payslip file. The `ledger.test.ts` headline assertions (93868094 and so on)
  are unchanged. Only the journal count moved (19 to 36). Checked by reading
  the diff, plus the one register test run above.

## Findings, most severe first

| Sev | Where | What is wrong | Failure scenario | Smallest fix |
|---|---|---|---|---|
| HIGH | `budgets/seed.ts:75-83`; `ledger/books.ts`; `ledger/derive.ts:566`; `ledger/register.ts` (always posts); `e2e/demo-books.spec.ts:8,75,97-98`; `tests/unit/ledger.test.ts` (~73); `books-integrity.test.ts` (~51); `budgets-reflect.test.ts` (~166) | Default story moves with no Setup switch. Figures that move (from the author's report; the code paths that produce them
   are the ones cited): 1310 32,375.00 to 10,687,935.00; 4010 53,000.00 to 10,340,200.00; 2310 2,500.00 to 370,860.00; VAT Box 1 AZ 50,000.00 to 4,404,200.00; Box 4 3,000.00 to 363,000.00; Q3 Box 12 2,500.00 to 277,220.00; 4010 budget row replaced in the signed-off seed; journal count 19 to 36; ledger export counts 12 to 22 (not re-run). Test expectations were changed to the new values, and one budget test was flipped from "a reason is asked" to "no reason is asked". | Brief: "the headline figures do not move"; WORKER-RULES: new features behind a Setup switch OFF by default, and a figure move is a STOP. The plan on disk (`docs/plans/sales-register-into-ledger.md:281`, step 2) says "Wire behind a flag, default off", which the code does not do. The report says "the controller expects the default book to move"; I found no such statement in the plan. | Put the register source behind a Setup switch, default off (gate `registerPostings`, the register VAT and CT inputs and the budget row). Or get a written owner decision with figure proof, then regenerate goldens. |
| HIGH | `ledger/derive.ts:566-568` with `dated()` at `:326-333`; `ledger/register.ts:51` (`history: true`) | Register rows skip `dated()`, so the closed-month check never runs. Live journals into closed months become exceptions (`derive.ts:589`); register rows post silently. | 13 of 17 journals post into Jul, Aug and Sep 2026 (probe). Closed Q3 VAT Box 12 changes from 2,500.00 to 277,220.00 and corporate tax changes. Brief: "nothing posts into a closed period". Note: the demo opening uses the same bypass (`derive.ts` ~337), so the register copies an existing pattern, but it is a new live source and needs an owner decision. | Route register rows through `dated()`, so closed months raise `closed-month`, or get explicit owner approval for an opening-style history exception and say so in the product. Add a test: no register journal in a closed period. |
| HIGH | `sales/reduceMoney.ts:80-84` (`sal-rcpt-undo`) | Undo deletes an allocated receipt from state. Its journal then vanishes, because `postingsOf` is derived from state (`postings.ts`). No reversing journal is kept. The brief says allocated receipts are "reversed with its own journal, never deleted". | A clerk records a receipt of 50,000.00 against an invoice and undoes it the next day. The cash and 1310 journal are gone, the invoice reopens, and the trail shows only "receipt undone". | Stop deleting. Add a reversal action that posts Dr 1310 / Cr cash under its own id and keeps the receipt. Undo may stay only for a receipt with no allocations. |
| HIGH | `sales/reduceMoney.ts:38-55` (`sal-inv-void`), `:56-65` (`sal-void-undo`); posting `postings.ts:69`; gate `state.ts:65` | Pre-existing on integration-final; not added by this branch. A credit note on an issued invoice posts at once on one person's action (`mayWork` only). There is no checker, although issuing the invoice needs one (`reduceDocs.ts:136`). The maker can also undo the credit note, which deletes the posted journal. | One clerk voids a 1,000,000-fils issued invoice. Revenue and output VAT reverse with no second person, and the same clerk can undo it. | Make a void a request that a different seat decides (maker ≠ checker, as `sal-inv-decide` does). Limit void-undo to before the checker's decision. Owner to confirm the product rule. |
| HIGH | `apps/web/e2e/demo-books.spec.ts:8`; `apps/web/src/ledger/words.ts:66` (111 characters) | `pnpm lines` fails at the head. The report says "exit 0, line length ok". | CI red on the gate the Done-means list requires. The report's claim is false. | Wrap both lines. Re-run `pnpm lines` and correct the report. |
| MEDIUM | `sales/aging.ts:79` | A register credit note is placed in the "current" bucket whatever its age, so it reduces "current" (which can go negative) instead of the July row it corrects. The total is still right. | Buckets misstate age: the July row looks older than it is, and "current" shows a negative amount. | Apply the credit against the register row it corrects, or show it as its own line. |
| MEDIUM | `sales/vat.ts:42-43` (`catch { return {} }`) | Pre-existing. If the VAT engine throws, every line's VAT becomes 0 with no error. | An invoice posts Dr total / Cr net with no output VAT, and no exception is raised. | Let the error surface, or return an exception that blocks issue. |
| MEDIUM | `taxreturns/sales-register.ts:45` (`Math.round(net / 20)`) | Register VAT is typed in as a hard-coded 5%, computed with float division, not by the engine's rule pack. The sales module uses `computeDocumentVat`. | A rate change leaves the register stale. Brief: no floating-point money. | Compute register VAT with the engine and integer arithmetic, as `sales/vat.ts` does. |
| MEDIUM | `sales/reduceMoney.ts:67-79` (`sal-rcpt-add`) | Receipts post cash with no second person. Payables requires a checker to pay out (`payables/state.ts` `pay-batch-decide`). | Whether this is a gap depends on the owner's rule for money coming in. | Owner decision. Record the answer in the product rules. |
| MEDIUM | Plan `docs/plans/sales-register-into-ledger.md` §D4 | The plan lists an open owner question: the register may already include the seeded invoices dated 2026-08-04 and 2026-09-02, which would double count 53,000.00. The report does not say it was answered. | Income is overstated by 53,000.00 if the question was not settled. | Owner confirms in writing before the flag is turned on. |
| LOW | `ledger/income.ts` doc comment | Cites `ct.test.ts` and `vat-ledger.test.ts`. Neither exists (`ct-ledger.test.ts` does). | A reader looks for a test that is not there. | Fix the names. |
| LOW | `e2e/demo-books.spec.ts:97` comment | Says the AZ Box 1 figure is "less its credit note". The credit note is DU, so nothing is subtracted for AZ. | Misleading comment. | Correct the comment. |
| LOW | `tests/unit/ledger-only.ts` (`onlyOpening`) | Helper now accepts register journals as "opening-like". | A test using it passes with register journals present. | Narrow it, or name the register case explicitly. |
| LOW | `ledger/state.ts:127` (`new Date(Date.UTC(...))`) | Pre-existing `new Date` outside main.tsx. It is a date validator, not a clock. | Breaks the rule as written. | Replace with a pure calendar check. |
| LOW | `taxreturns/state.ts` (`readyOf`), `VatPage` `useMemo` | `booksJournalsOf` rebuilds the whole ledger on each tax action and each render. | Slow on large books. | Cache by ledger version. |

## Brief checklist, as an accountant would check it

- **Postings balance (invoice, credit note, receipt, part-receipt, write-off,
  reversal).** Invoice: `issueLines` (Dr 1310 total / Cr 4010 net / Cr 2310
  VAT) balances because total = net + VAT. Credit note: the same lines with
  sides swapped (`postings.ts`). Receipt: Dr cash / Cr 1310 for the sum of its
  allocations, so a part-receipt balances. Register: `registerLines`
  balances by construction, with or without VAT. Write-off: there is no
  write-off action in the sales module, so nothing to check. Reversal: the
  credit note is the reversal, and it has its own journal. **Pass.**
- **Floating point in money.** None in the posting, ageing or VAT paths.
  Exception: the generator at `sales-register.ts:45` (MEDIUM below).
  **Mostly pass.**
- **VAT per line, rounded once, invoice total = posted lines.** The engine
  rounds once per document and shares the VAT to the lines by largest
  remainder (`sales/vat.ts` header). The brief said "per line"; this is a
  design difference, but the totals agree, and the posted lines add to the
  invoice total. **Pass, with the design note above.**
- **Receipt cannot exceed the open amount; no double payment; allocated receipt
  cannot be deleted.** Cap: `whyNotAllocs` (`rules.ts:81-98`) enforces owed,
  and `owed` is 0 unless the invoice is issued (`world.ts:37-38`), so drafts
  and waiting invoices cannot be paid. Double payment: owed is re-checked at
  entry. Deletion: **fails** (H3).
- **Ageing from due date and the app clock.** Due dates are used
  (`aging.ts` `agedItems`). The register uses row date + 30 days, which is
  a stated assumption. No `Date.now` or `new Date` in the sales, ledger,
  taxreturns or budgets code, apart from `ledger/state.ts:127` (LOW). The
  `asOf` is the page's `today`. I did not trace it to its clock source.
  **Pass, with MEDIUM note on the credit note.**
- **Ageing total equals 1310.** The author states 1,068,793,500 fils with a
  test in `books-opening.test.ts`. I did not run that test. A rough check of the
  register rows is consistent with that total. **Not verified by a run.**
- **Period lock.** Every sales money action checks `whyNotDated` (reduceMoney
  and reduceDocs). The register does not (H2). **Fail for the register.**
- **Second sign-off.** Issue: maker ≠ checker (`reduceDocs.ts:136`). Invoice
  undo returns to "waiting" and must be re-signed, so it posts nothing without
  sign-off. Payables comparison: `pay-batch-undo` has a `taken` guard so a
  declined batch cannot reopen once a bill is taken back. The sales analogue
  is the void path, which has no checker (H4). **Fail (H4, pre-existing).**
- **Who can open and do each action.** No new routes; `access.ts` and the nav
  files are not in the diff. Money actions are gated by `mayWork`
  (`state.ts:65`), not by a checker. **Not changed by this branch.**
- **Hide amounts masks every figure.** Not verified for the new register line
  on Aging or the new Box 12 line. **Not verified.**
- **Audit trail.** Every sales money action has a line (`sales/audit.ts`,
  including receipt add and undo, void and void-undo). The register posts
  system journals with no action, so no audit line is expected; the journal
  carries `source: "register"` and its rule id. **Pass for sales actions.**
- **Headline figures of the existing product.** Payroll headlines are not
  changed by the diff (see Facts). The **default book figures are changed**
  (H1). **Fail.**

## Test-weakening check

No test is deleted, skipped, or given an `as any` or ts-ignore in the added
lines. But several expectations were changed to new figures rather than
kept (H1): `demo-books.spec.ts` (32,375.00 and 50,000.00 changed), the
journal count 19 to 36 in `ledger.test.ts` and `books-integrity.test.ts`,
and the flipped budget expectation in `budgets-reflect.test.ts`. The
overspend fixture added there is reasonable, but it does not cover the
default story.

## Product language

No "approved" added. British spelling checked on the added English strings
only. Arabic strings are not checked by me.

## Per-branch notes

- **claude/s3-sales-ledger (32f76f91).** The register-into-ledger change is
  coherent, its arithmetic checks out, and the author documented the moved
  figures. But it moves the default story with no switch (H1), bypasses the
  closed-period lock (H2), and fails `pnpm lines` (H5). Ready only after H1
  to H5 and the owner decisions in MEDIUM above.
- **claude/s3-sales-ledger-plan.** The plan's step 2 says "default off"; the
  branch does not follow it. Its §D4 owner question is not answered in the
  report.
- **claude/integration-final.** Not reviewed as a branch. Used only to confirm
  that the sales money code is identical to the branch.

## What I ran

- `git fetch` of controller-briefs, s3-sales-ledger, s3-sales-ledger-plan and
  integration-final.
- `git merge-base --is-ancestor` both ways; `git rev-list --left-right --count`.
- `git merge-tree --write-tree` (trial merge; exit 0).
- `pnpm install --frozen-lockfile` in a scratch worktree (done).
- `npx vitest run tests/unit/register-ledger.test.ts` (7 passed) and a
  throwaway probe (1 passed, recording 13 of 17 in closed months). The probe
  was deleted before the commit.
- `pnpm lines` (exit 1; two lines over 80).

## Limits

I did not run the full unit suite, e2e, typecheck or the engine suite. I did
not verify Hide-amounts masking, the ageing-to-1310 test, or the Arabic
strings.
