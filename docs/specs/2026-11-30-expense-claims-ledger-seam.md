# Expense claims in the API ledger: what was built and the file seam

Status: built (LEDGER 24bn residuals, migrations 2120 to 2123). Extends
`2026-11-29-expense-map-api-note.md`, which this replaces for the
"what the API needs" list. Every account and VAT code is still a starting
choice for the company's accountant; nothing here says VAT can be
recovered.

## Events (engine `ledger/expense-events.ts`, `rules.ts`)

- `expense-claim`: Dr the category's account (net), Dr 1415 (only the VAT
  entered), Cr 2130; series EX. Source type `expense-claim`, source id the
  claim id, revision 1: signing off twice queues once.
- `expense-claim-void`: revision 2 of the same source. No rule and no
  lines: the worker reverses the journal of revision 1 and records the
  event against the reversal. If revision 1 has not posted (an exception
  is open on it) the void is held as `CLAIM_NOT_POSTED` and posts on the
  run after.
- `expense-paid`: Dr 2130, Cr 1090; series EP. Source type `expense-paid`,
  source id `<fileId>:<n>`.
- The two rules are built in (version 1, from 2000-01-01) like the pay and
  clearing rules. The three names are in the engine list, the contract's
  `RULE_EVENTS` (void excluded: it has no rule) and the two database
  constraints (migration 2120); `posting-event-lists.test.ts` holds them.

## Where it is called from

- Sign-off: `expenses/subject.ts` `onClosed(approved)` calls
  `queueExpenseClaimPosting` in the approving transaction.
- Void: `expenses/claims.ts` `cancelClaim` (an approved claim cancelled
  before a pay run took it) calls `queueExpenseClaimVoid`.
- No ledger entity: nothing is queued. More than one active entity: the
  sign-off is refused by name (`PAYROLL_ENTITY_AMBIGUOUS`), as for pay.

## Accounts

Order for a category: the company's own override of that category (tenant
module settings, module `expense-map`, `{ overrides: { "map.<code>.account":
"6640" } }`), then the company's account for the category's group
(`expense_group_accounts`; routes `listExpenseGroupAccounts`,
`setExpenseGroupAccount`, grant `manage-coa`, audited), then the map's own
account, then 6690 with a finding. Resolved at sign-off and sealed in the
event: a later change never moves a claim already signed off. A closed or
missing account holds the event as `ACCOUNT_NOT_OPEN`; it never posts to
a guessed account. Migration 2121 adds the 15 accounts to every entity
that already copied a chart, and touches no existing code.

## The file seam (owned by the pay file's code, not by this one)

`ledger/expense-claim-clearing.ts` exports two calls. The code that owns
the pay file calls them in its own transaction, right after its own step.
This file never imports or edits `file-clearing.ts`, and the file's own
`salary-file-release` and `statement-match` events are unchanged.

1. File marked paid: `repayClaimsViaFile(tx, deps, companyId, { fileId,
   payRunId, date, by, signedOffBy }, at)`. The claims of that run (status
   reimbursed) whose `expense-claim` event exists are recorded in
   `expense_claim_repayments` and one `expense-paid` event is queued.
   Returns `{ count, total }`; a repeat returns zero.
2. Statement line matched to the file: `matchClaimsStatementLine(tx, deps,
   companyId, { fileId, lineRef, amount?, date, by, signedOffBy }, at)`.
   Queues a `statement-match` event under its own source type
   `expense-statement-match` (source id `lineRef`, so it never meets the
   file's own statement step) and closes those claims. `amount`, when
   given, must equal the claims' total (`CLAIM_LINE_AMOUNT`).

`GET /v1/ledger/expense-claims` shows each claim as queued, posted, voided,
repaid or closed. Open: the statement line itself is the file owner's; the
caller decides whether the claims' share is its own line or part of the
file's, and passes `amount` accordingly.
