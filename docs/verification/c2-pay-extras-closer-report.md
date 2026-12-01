Status: NOT READY: golden hr and gm fail (removed lines present; unverified against the integration base); blank shards not run; switched-on leak walks for najma, mirsal and elnilein not run; full default-run output identity not proven; /paypolicy guard left as a finding (controller decision 1)

# C2 pay extras: closer report

Branch: claude/c2-pay-extras. Commit at writing: d9646292.

## Features on the branch and their switches (all OFF by default)
- Pay to several accounts (module acct-split): Setup row "Pay to several accounts" on the Feature switches page (feature id acct-split). Also needs the module setting. Pages: #/acct-split, #/acct-split-me.
- Direct bank payment status (module bank-status): Setup row "Direct bank payment status" (bank-direct). Also needs the company setting bankChan.direct. Tab: #/bankchan (Payment status tab).
- DIFC savings scheme (DEWS): Setup row "DIFC savings scheme (DEWS)" (dews). DIFC employer setting in pension/module.ts is ignored while the row is off.
- Bonus pool drafts: Setup row "Bonus pool drafts" (bonus-pool). Also needs tenant setting poolDrafts. Page: #/desk/bonus (PoolSection).
- Remittance split / WPS account split file (packages/wps): no switch of its own; reached only through acct-split.

## Gates on this head
- pnpm -r typecheck: passed (earlier head; web typecheck re-run after the Setup rows: passed).
- pnpm lines: passed (max 80), last run after the Setup rows.
- engine unit suite: 121 files, 1741 tests, all passed (engine unchanged since).
- web unit suite (final head d9646292): 623 of 623 files passed; 7497 tests passed, 1 skipped.
- pay-extras e2e shard (desktop and phone): 18 of 18 passed.
- leak-bank-hidden shard: 18 of 18 passed.
- golden shard: FAILED (2 of 2 desktop tests: the demo bank text is unchanged, hr and gm). Removed lines are not empty. Golden files untouched.
- blank shards: not run.
- switched-on leak walks for najma, mirsal, elnilein: not run.

## Golden lines (hr and gm)
- Removed (must be empty): NOT EMPTY. Lines present in the golden file and missing from the walk include "No recurring journal yet.", "10188 Why this figure" and the building energy table lines ("A2 Open floor ...", "B3 Project floor ...", "C1 Meeting rooms ...", "L0 Lobby and reception ..."). The walk shows "10188 kWh Why this figure" instead. The branch diff against integration-s2 does not touch the recurring journal or building pages, so these most likely come from the integration base. Not proven by a baseline run.
- Added: the walk adds lines for the forecast and project pages (not-on text), the Feature switches page and the recurring journal and building lines above. Not sorted into Setup rows versus other lines.

## Default pay run identity
- pay-extras-default-run.test.ts proves the headline figures and switch defaults only: net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held; leaver 191,702.27; PR-0001 journal 938,680.94 (asserted in the existing golden tests). Full output identity with every switch off is not proven.

## Refusals and security
- Refusal-by-URL tests exist for acct-split, acct-split-me, bank status, bonus pool, DEWS statement (pay-extras-refusal.test.ts).
- /paypolicy (existing HR flags page with the DIFC employer block): no URL guard. Pre-existing. Left unchanged per controller decision 1. Finding: a seat can open the page by URL; the view refuses non-HR seats.

## Not done
- Golden hr and gm: removed lines not empty (see above). Needs a baseline run on integration-s2 to separate branch changes from the base.
- Blank shards, switched-on leak walks for najma, mirsal and elnilein.
- Full default-run output identity test.
- /paypolicy URL guard (finding only, per controller decision).
- Demo channel labels in bankchan/words.ts still say "Demo channel" in places.
- Bank status note "Line returned on the Demo connector" is English-only in Arabic mode (bankchan/status/model.ts).
- GccRecords.tsx toFils uses Number x 100 (not DEWS; not changed).
