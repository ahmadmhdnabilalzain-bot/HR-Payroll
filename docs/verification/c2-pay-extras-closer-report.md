# C2 pay extras: closer report (partial)

Branch: claude/c2-pay-extras. Last commit at writing: ad8288cd.

Status: NOT ready to merge. Several brief items are open (see "Not done").

## Features on the branch
- DEWS savings scheme ("DIFC employer" setting in pension/module.ts; off by default).
- Bonus pool drafts (desk/bonus, tenant setting poolDrafts; off unless true).
- Remittance split / WPS account split file (packages/wps; reached only via acct-split).
- Direct bank payment as a Demo connector (module bank-status; company setting bankChan.direct; off).
- Pay to several accounts (module acct-split; sectors []; off by default).

## Gates run on this head
- pnpm -r typecheck: passed.
- pnpm lines: passed (max 80).
- engine unit suite: 121 files, 1741 tests, all passed.
- web unit suite (tests/unit, run before the last test-only fix): 622 of 623 files passed; 7496 tests passed, 1 skipped, 1 failed (leak-routes "switched-on files" test). That test was fixed in the last commit; leak-routes.test.ts alone: 9 of 9 passed. A full re-run on the final head has not been done.

## Not done
- Setup switch rows and switch screens for each feature (brief item 2). Not built.
- DEWS statement sections (statementPdf.ts dewsStatementSections) are not wired to any path.
- /paypolicy (pre-existing HR flags page with DEWS settings block) has no URL guard. Pre-existing gap; a fix changes what existing seats see; needs a decision.
- pension/GccRecords.tsx converts money with Number x 100 and Math.round (not DEWS code; not changed).
- Refusal tests added by audit (4 DEWS, 1 acct-split-me) have not been run.
- Bank channel labels still say "Demo channel" in some places (bankchan/words.ts); the brief requires "Demo connector".
- Bank status note "Line returned on the Demo connector" is English-only in Arabic mode (bankchan/status/model.ts:89).
- Audit text for acct-split and bankchan is English-only (codebase convention; flagged).
- Leak routes for the new pages: apps/web/e2e/leak-routes.s/pay-extras.json; leak-scan.spec.ts switches them on. Not run.
- e2e specs (desktop and phone, each switch on, main flow and refusals): not run.
- e2e shard runs, leak-bank-hidden, blank shards, golden hr and gm diffs: not run. Golden files untouched.
- Default pay run identity with switches off: asserted by pay-extras-default-run.test.ts (headline figures and switch defaults); full-output identity not proven.
- Headline figures were not re-checked after the final commits.

## Golden lines
None added or removed in this work; golden diffs not yet run.
