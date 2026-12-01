# Sweep: "approved" in product code (2026-12-01, branch claude/sec-6b-wording)

Scope: `grep -rniI approved apps/web/src packages/*/src`, excluding tests,
migrations, e2e and golden. 561 hits. Each hit is classified by pattern below.
Items changed by this branch are listed first. Everything else is left as
an internal identifier, status code or comment.

## Changed in this branch

| Where | What changed |
|---|---|
| packages/contract/src/webhooks.ts | Outcome `approved` renamed to `signed-off`; `currentOutcome` maps the old value on read |
| packages/api/src/webhooks/fanout.ts | New events store only the current outcome |
| packages/api/src/webhooks/deliver.ts | Read-time mapping of stored outcome |
| packages/api/migrations/2144_webhook_outcome_rename.sql | Data rewrite of stored `approved` outcomes (no schema change) |
| apps/web/src/reports/source.ts | Audit label for `pay-run.approved` added: "Pay run signed off" (display layer only) |

Stored audit key `pay-run.approved` (packages/api/src/payroll/pay-runs.ts:381),
the audit hash chain and all audit migrations are unchanged.

## Categories used

- comment: a comment line. Never rendered.
- status/code value: a DB, API or enum status such as `'approved'`. Users see
  a mapped label. Not every label path was traced by hand.
- identifier: a camelCase or snake_case name. Never rendered as text.
- other code: a literal checked against the display maps.

## Hits

| File:line | Category | Decision |
|---|---|---|
| apps/web/src/sales/words-en.ts:4 | comment | Comment only; never rendered. |
| apps/web/src/crm/words.ts:15 | comment | Comment only; never rendered. |
| apps/web/src/crm/actions.ts:15 | comment | Comment only; never rendered. |
| apps/web/src/einvoice/words.ts:12 | comment | Comment only; never rendered. |
| apps/web/src/payrun/flow/words.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/payrun/RunBar.tsx:183 | comment | Comment only; never rendered. |
| apps/web/src/payrun/corr/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/payrun/corr/model.ts:102 | identifier | Identifier; never rendered as text. |
| apps/web/src/payrun/corr/model.ts:127 | identifier | Identifier; never rendered as text. |
| apps/web/src/payrun/corr/model.ts:149 | identifier | Identifier; never rendered as text. |
| apps/web/src/payrun/model.ts:29 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/payrun/model.ts:33 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/payrun/model.ts:34 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/loanask/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/talentx/payprop/words.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/talentx/assess/words.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/talentx/verify/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/ux/flow/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/ux/shell/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/ux/people/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/compoff/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/bulkexit/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/assets/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/attpay/collect.ts:21 | comment | Comment only; never rendered. |
| apps/web/src/attpay/state.ts:18 | comment | Comment only; never rendered. |
| apps/web/src/meetings/words.ts:14 | comment | Comment only; never rendered. |
| apps/web/src/pay/elements/words.ts:10 | comment | Comment only; never rendered. |
| apps/web/src/pay/derive.ts:10 | comment | Comment only; never rendered. |
| apps/web/src/pay/variable/bonus-parts.tsx:8 | comment | Comment only; never rendered. |
| apps/web/src/pro/words.ts:9 | comment | Comment only; never rendered. |
| apps/web/src/payhist/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/handlers-payroll.ts:70 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-payroll.ts:71 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-payroll.ts:98 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-payroll.ts:99 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-payroll.ts:101 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/api/mock/handlers-payroll.ts:118 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/handlers-payroll.ts:125 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/seed-activity.ts:25 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/seed-activity.ts:43 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/seed-activity.ts:44 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/seed-activity.ts:71 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/seed-activity.ts:79 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-pay-corrections.ts:17 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/handlers-pay-corrections.ts:56 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-pay-corrections.ts:58 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-pay-corrections.ts:59 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-pay-corrections.ts:69 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-pay-corrections.ts:151 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-sif.ts:34 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-sif.ts:35 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/handlers-leave.ts:29 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-leave.ts:49 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/handlers-leave.ts:121 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/pay.ts:53 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/snapshot.ts:21 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/snapshot.ts:30 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/snapshot.ts:39 | comment | Comment only; never rendered. |
| apps/web/src/api/mock/seed-history.ts:35 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/api/mock/seed-history.ts:36 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/seed-history.ts:37 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/seed-history.ts:68 | identifier | Identifier; never rendered as text. |
| apps/web/src/api/mock/seed-history.ts:74 | comment | Comment only; never rendered. |
| apps/web/src/otherpay/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/intel/pay/travel/Travel.tsx:24 | comment | Comment only; never rendered. |
| apps/web/src/intel/pay/travel/Travel.tsx:83 | identifier | Identifier; never rendered as text. |
| apps/web/src/intel/pay/travel/Travel.tsx:84 | identifier | Identifier; never rendered as text. |
| apps/web/src/hirepol/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/leaveadv/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/partleave/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/desk/focus/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/desk/quota/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/desk/building/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/desk/ipleak/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/desk/cashflow/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/desk/space/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/desk/dupwork/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/desk/policygap/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/desk/midday/words.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/item/words-payflow.ts:5 | comment | Comment only; never rendered. |
| apps/web/src/dataimport/strings.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/purchase/words.ts:12 | comment | Comment only; never rendered. |
| apps/web/src/absence/detect.ts:11 | comment | Comment only; never rendered. |
| apps/web/src/schedule/rows.ts:45 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/payables/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/taxreturns/words-en.ts:3 | comment | Comment only; never rendered. |
| apps/web/src/workflow/words.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/budgets/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/entities/words.ts:13 | comment | Comment only; never rendered. |
| apps/web/src/demo/pro-seed.ts:17 | comment | Comment only; never rendered. |
| apps/web/src/demo/data/moves.ts:24 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/demo/data/moves.ts:25 | other | Internal. |
| apps/web/src/demo/data/moves.ts:27 | other | Internal. |
| apps/web/src/demo/data/moves.ts:29 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/demo/data/time.ts:59 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/demo/data/home.ts:21 | comment | Comment only; never rendered. |
| apps/web/src/demo/data/home.ts:26 | other | Internal. |
| apps/web/src/demo/data/home.ts:27 | identifier | Identifier; never rendered as text. |
| apps/web/src/demo/data/pay.ts:48 | comment | Comment only; never rendered. |
| apps/web/src/demo/data/pay.ts:51 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/demo/data/pay.ts:52 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/demo/data/pay.ts:53 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/demo/data/pay.ts:234 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/demo/data/people-types.ts:103 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/demo/figures.ts:15 | comment | Comment only; never rendered. |
| apps/web/src/demo/time-off.ts:104 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/demo/audit-gaps.ts:13 | comment | Comment only; never rendered. |
| apps/web/src/demo/audit-gaps.ts:30 | comment | Comment only; never rendered. |
| apps/web/src/demo/audit-gaps.ts:32 | other | Internal. |
| apps/web/src/residency/words.ts:7 | comment | Comment only; never rendered. |
| apps/web/src/resign/flow.ts:121 | comment | Comment only; never rendered. |
| apps/web/src/time/words.ts:5 | comment | Comment only; never rendered. |
| apps/web/src/time/uiWords.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/setup/access/Connections.tsx:116 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/setup/privacy/removal.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/setup/privacy/removal-words.ts:10 | comment | Comment only; never rendered. |
| apps/web/src/reports/source.ts:59 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/source.ts:64 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/source.ts:69 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/source.ts:72 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/source.ts:132 | comment | Comment only; never rendered. |
| apps/web/src/reports/source.ts:135 | other | Internal. |
| apps/web/src/reports/source.ts:235 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/reports/source.ts:236 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/reports/builder/statutory/templates.ts:6 | comment | Comment only; never rendered. |
| apps/web/src/reports/builder/datasets/leave.ts:63 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| apps/web/src/reports/defs.ts:50 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/defs.ts:157 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/reports/Reports.tsx:90 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| apps/web/src/contracts/wordsEn.ts:2 | comment | Comment only; never rendered. |
| apps/web/src/contracts/words.ts:9 | comment | Comment only; never rendered. |
| apps/web/src/helpdesk/words.ts:13 | comment | Comment only; never rendered. |
| apps/web/src/tempstaff/strings.ts:8 | comment | Comment only; never rendered. |
| apps/web/src/stock/words.ts:9 | comment | Comment only; never rendered. |
| apps/web/src/i18n/en/errors-other-pay.ts:11 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/en/errors.ts:64 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/en/errors.ts:187 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/en/errors.ts:192 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/ar/errors-other-pay.ts:11 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/ar/errors.ts:62 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/ar/errors.ts:174 | identifier | Identifier; never rendered as text. |
| apps/web/src/i18n/ar/errors.ts:179 | identifier | Identifier; never rendered as text. |
| apps/web/src/people/moves/Offers.tsx:135 | identifier | Identifier; never rendered as text. |
| apps/web/src/people/moves/Offers.tsx:136 | identifier | Identifier; never rendered as text. |
| apps/web/src/people/moves/Offers.tsx:164 | identifier | Identifier; never rendered as text. |
| apps/web/src/people/moves/Offers.tsx:168 | identifier | Identifier; never rendered as text. |
| packages/api/src/attendance/attendance.ts:173 | comment | Comment only; never rendered. |
| packages/api/src/hiring/offers.ts:116 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/hiring/offers.ts:117 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/hiring/offers.ts:122 | comment | Comment only; never rendered. |
| packages/api/src/hiring/offers.ts:125 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/hiring/offers.ts:142 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/hiring/requisitions.ts:179 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/hiring/application-view.ts:106 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/leaver-settlement.ts:64 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif-files.ts:99 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif-files.ts:261 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif-files.ts:277 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/account-corrections.ts:21 | comment | Comment only; never rendered. |
| packages/api/src/payroll/account-corrections.ts:23 | comment | Comment only; never rendered. |
| packages/api/src/payroll/account-corrections.ts:119 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/account-corrections.ts:121 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/account-corrections.ts:137 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/account-corrections.ts:189 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/run-load-inputs.ts:43 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-load-inputs.ts:136 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/run-load-inputs.ts:137 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/run-types.ts:118 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-types.ts:125 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-types.ts:136 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-load.ts:43 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-load.ts:52 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/run-load.ts:102 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-load.ts:141 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-load.ts:158 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payee-account.ts:8 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payee-account.ts:90 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payee-account.ts:116 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payee-account.ts:117 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:35 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:102 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:112 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:115 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:116 | comment | Comment only; never rendered. |
| packages/api/src/payroll/sif.ts:182 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payslips.ts:93 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payslips.ts:99 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/payslips.ts:104 | comment | Comment only; never rendered. |
| packages/api/src/payroll/payslips.ts:111 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/loan-balances.ts:14 | comment | Comment only; never rendered. |
| packages/api/src/payroll/absence-decisions.ts:19 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:32 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:59 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:60 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:81 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:93 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:94 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:174 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:213 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/pay-runs.ts:253 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:306 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:320 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:345 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:355 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-runs.ts:365 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/pay-runs.ts:366 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-runs.ts:381 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/pay-runs.ts:392 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/snapshot.ts:23 | comment | Comment only; never rendered. |
| packages/api/src/payroll/snapshot.ts:45 | comment | Comment only; never rendered. |
| packages/api/src/payroll/snapshot.ts:47 | comment | Comment only; never rendered. |
| packages/api/src/payroll/changes.ts:37 | comment | Comment only; never rendered. |
| packages/api/src/payroll/changes.ts:38 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/changes.ts:42 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/pay-corrections.ts:43 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-corrections.ts:46 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payroll/pay-corrections.ts:54 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/pay-corrections.ts:129 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-corrections.ts:139 | identifier | Identifier; never rendered as text. |
| packages/api/src/payroll/run-totals.ts:63 | comment | Comment only; never rendered. |
| packages/api/src/payroll/run-totals.ts:67 | comment | Comment only; never rendered. |
| packages/api/src/payroll/pay-correction-file.ts:14 | comment | Comment only; never rendered. |
| packages/api/src/channels/events.ts:6 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/channels/events.ts:18 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/channels/recipients.ts:82 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/otherpay/create.ts:29 | comment | Comment only; never rendered. |
| packages/api/src/otherpay/create.ts:66 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/otherpay/create.ts:67 | identifier | Identifier; never rendered as text. |
| packages/api/src/inbound/review.ts:63 | comment | Comment only; never rendered. |
| packages/api/src/approvals/pay-run-steps.ts:81 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/pay-run-steps.ts:88 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:58 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:101 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:114 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:115 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:131 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/decide.ts:161 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/approvals/resolve.ts:128 | comment | Comment only; never rendered. |
| packages/api/src/approvals/subjects.ts:26 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/run-claims.ts:10 | comment | Comment only; never rendered. |
| packages/api/src/expenses/run-claims.ts:22 | comment | Comment only; never rendered. |
| packages/api/src/expenses/run-claims.ts:28 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/run-claims.ts:39 | comment | Comment only; never rendered. |
| packages/api/src/expenses/run-claims.ts:49 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/run-claims.ts:93 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/run-claims.ts:101 | comment | Comment only; never rendered. |
| packages/api/src/expenses/run-claims.ts:108 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/run-claims.ts:119 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/subject.ts:25 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/subject.ts:51 | comment | Comment only; never rendered. |
| packages/api/src/expenses/subject.ts:63 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/claims.ts:117 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/claims.ts:160 | comment | Comment only; never rendered. |
| packages/api/src/expenses/claims.ts:161 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/submit-facts.ts:100 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/submit-facts.ts:105 | comment | Comment only; never rendered. |
| packages/api/src/expenses/submit-facts.ts:119 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/claim-view.ts:76 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/reimburse.ts:19 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports.ts:14 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports.ts:28 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/reports-payroll.ts:49 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports-payroll.ts:50 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports-payroll.ts:55 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/expenses/reports-payroll.ts:66 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports-payroll.ts:79 | comment | Comment only; never rendered. |
| packages/api/src/expenses/reports-payroll.ts:86 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/exits/hooks.ts:31 | comment | Comment only; never rendered. |
| packages/api/src/exits/hooks.ts:37 | identifier | Identifier; never rendered as text. |
| packages/api/src/exits/exit-decide.ts:67 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/exits/exit-decide.ts:132 | identifier | Identifier; never rendered as text. |
| packages/api/src/exits/revoke.ts:122 | identifier | Identifier; never rendered as text. |
| packages/api/src/exits/close.ts:20 | identifier | Identifier; never rendered as text. |
| packages/api/src/exits/signature.ts:92 | identifier | Identifier; never rendered as text. |
| packages/api/src/exits/signature.ts:126 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/accrual-store.ts:123 | comment | Comment only; never rendered. |
| packages/api/src/ledger/payroll-events.ts:216 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:221 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:231 | comment | Comment only; never rendered. |
| packages/api/src/ledger/payroll-events.ts:235 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:251 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:265 | comment | Comment only; never rendered. |
| packages/api/src/ledger/payroll-events.ts:274 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:275 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:277 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/ledger/payroll-events.ts:278 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/payroll-events.ts:286 | identifier | Identifier; never rendered as text. |
| packages/api/src/ledger/period-close.ts:83 | comment | Comment only; never rendered. |
| packages/api/src/ledger/period-close.ts:107 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/ledger/expense-claim-posting.ts:160 | comment | Comment only; never rendered. |
| packages/api/src/ledger/periods.ts:58 | comment | Comment only; never rendered. |
| packages/api/src/ledger/periods.ts:59 | comment | Comment only; never rendered. |
| packages/api/src/ledger/manual.ts:123 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/ledger/manual.ts:128 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/ledger/manual.ts:137 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/ledger/subjects.ts:81 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/ledger/subjects.ts:113 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/whatsapp/inbound.ts:88 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/whatsapp/action-checks.ts:24 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payables/bills.ts:345 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payables/batches.ts:137 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/batches.ts:143 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/batches.ts:166 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/batches.ts:168 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/suppliers.ts:64 | comment | Comment only; never rendered. |
| packages/api/src/payables/suppliers.ts:220 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/suppliers.ts:225 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/payables/suppliers.ts:241 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payables/suppliers.ts:245 | comment | Comment only; never rendered. |
| packages/api/src/payables/subjects.ts:108 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payables/subjects.ts:140 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/leave/policy-balance.ts:25 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/leave/requests.ts:140 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/leave/requests.ts:143 | comment | Comment only; never rendered. |
| packages/api/src/leave/requests.ts:156 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/leave/balances.ts:49 | comment | Comment only; never rendered. |
| packages/api/src/leave/balances.ts:63 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/leave/leave-calendar.ts:60 | comment | Comment only; never rendered. |
| packages/api/src/leave/leave-calendar.ts:69 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payments/file-life.ts:196 | identifier | Identifier; never rendered as text. |
| packages/api/src/payments/file-life.ts:235 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/payments/file-life.ts:323 | identifier | Identifier; never rendered as text. |
| packages/api/src/payments/send.ts:27 | comment | Comment only; never rendered. |
| packages/api/src/payments/send.ts:89 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/roster-flags.ts:36 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/swaps.ts:44 | comment | Comment only; never rendered. |
| packages/api/src/time/swaps.ts:51 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/timesheet-build.ts:74 | comment | Comment only; never rendered. |
| packages/api/src/time/overtime-decisions.ts:12 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:13 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:20 | comment | Comment only; never rendered. |
| packages/api/src/time/overtime-decisions.ts:46 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:50 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:51 | other | Internal. |
| packages/api/src/time/overtime-decisions.ts:53 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:54 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:72 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/overtime-decisions.ts:73 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/availability.ts:27 | comment | Comment only; never rendered. |
| packages/api/src/time/leave-map.ts:9 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/leave-map.ts:32 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/leave-map.ts:33 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/leave-map.ts:38 | comment | Comment only; never rendered. |
| packages/api/src/time/leave-map.ts:45 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/locks.ts:4 | comment | Comment only; never rendered. |
| packages/api/src/time/locks.ts:9 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/pay-inputs.ts:12 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs.ts:42 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/pay-inputs.ts:43 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/pay-inputs.ts:45 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/time/pay-inputs.ts:47 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/pay-inputs.ts:48 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/pay-inputs.ts:64 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/time/pay-inputs.ts:134 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/pay-inputs.ts:139 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/pay-inputs.ts:140 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/device-attendance.ts:29 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs-load.ts:24 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs-load.ts:66 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs-load.ts:67 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs-load.ts:68 | comment | Comment only; never rendered. |
| packages/api/src/time/pay-inputs-load.ts:83 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/team-calendar.ts:34 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/time/timesheets.ts:26 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:53 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:54 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:60 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:61 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:62 | other | Internal. |
| packages/api/src/time/timesheets.ts:63 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/time/timesheets.ts:89 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:90 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:95 | comment | Comment only; never rendered. |
| packages/api/src/time/timesheets.ts:116 | identifier | Identifier; never rendered as text. |
| packages/api/src/time/timesheets.ts:117 | identifier | Identifier; never rendered as text. |
| packages/api/src/calendar/feed.ts:34 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/calendar/feed.ts:60 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/calendar/feed.ts:63 | comment | Comment only; never rendered. |
| packages/api/src/calendar/feed.ts:64 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/calendar/sources.ts:16 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/calendar/sources.ts:21 | comment | Comment only; never rendered. |
| packages/api/src/calendar/sources.ts:32 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-timesheets.ts:105 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-timesheets.ts:128 | identifier | Identifier; never rendered as text. |
| packages/api/src/routes/time-timesheets.ts:131 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-timesheets.ts:134 | comment | Comment only; never rendered. |
| packages/api/src/routes/time-timesheets.ts:135 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-timesheets.ts:142 | identifier | Identifier; never rendered as text. |
| packages/api/src/routes/time-timesheets.ts:184 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/leave.ts:112 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/leave.ts:178 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-corrections.ts:78 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-corrections.ts:90 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/api/src/routes/time-corrections.ts:121 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-swaps.ts:60 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-swaps.ts:69 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/routes/time-swaps.ts:102 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/api/src/people/employee-actions.ts:20 | comment | Comment only; never rendered. |
| packages/contract/src/routes-pay-fix.ts:16 | comment | Comment only; never rendered. |
| packages/contract/src/templates.ts:14 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/time-timesheets.ts:11 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:12 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:13 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/contract/src/time-timesheets.ts:50 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/time-timesheets.ts:61 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:62 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:66 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:67 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:86 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:87 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-timesheets.ts:88 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/contract/src/offers.ts:6 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/examples-time.ts:45 | identifier | Identifier; never rendered as text. |
| packages/contract/src/examples-time.ts:46 | identifier | Identifier; never rendered as text. |
| packages/contract/src/examples-time.ts:47 | identifier | Identifier; never rendered as text. |
| packages/contract/src/examples-time.ts:137 | identifier | Identifier; never rendered as text. |
| packages/contract/src/payroll-policy.ts:8 | comment | Comment only; never rendered. |
| packages/contract/src/payroll-policy.ts:16 | comment | Comment only; never rendered. |
| packages/contract/src/leave.ts:28 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/expenses.ts:83 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/attendance.ts:13 | comment | Comment only; never rendered. |
| packages/contract/src/payroll-corrections.ts:5 | comment | Comment only; never rendered. |
| packages/contract/src/payroll-corrections.ts:21 | comment | Comment only; never rendered. |
| packages/contract/src/errors-pay-correction.ts:4 | comment | Comment only; never rendered. |
| packages/contract/src/examples-pay.ts:55 | identifier | Identifier; never rendered as text. |
| packages/contract/src/examples-pay.ts:57 | identifier | Identifier; never rendered as text. |
| packages/contract/src/ledger-payables.ts:89 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/errors-hr.ts:11 | identifier | Identifier; never rendered as text. |
| packages/contract/src/errors-hr.ts:16 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-pay-inputs.ts:59 | identifier | Identifier; never rendered as text. |
| packages/contract/src/payroll.ts:73 | comment | Comment only; never rendered. |
| packages/contract/src/payroll.ts:107 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/payroll.ts:114 | identifier | Identifier; never rendered as text. |
| packages/contract/src/payroll.ts:116 | identifier | Identifier; never rendered as text. |
| packages/contract/src/payroll.ts:123 | comment | Comment only; never rendered. |
| packages/contract/src/payroll.ts:138 | comment | Comment only; never rendered. |
| packages/contract/src/payroll.ts:157 | comment | Comment only; never rendered. |
| packages/contract/src/payroll.ts:244 | comment | Comment only; never rendered. |
| packages/contract/src/payroll-records.ts:60 | comment | Comment only; never rendered. |
| packages/contract/src/ledger-posting.ts:147 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/sif.ts:39 | comment | Comment only; never rendered. |
| packages/contract/src/approvals.ts:49 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/approvals.ts:63 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/examples-expenses.ts:107 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/examples-expenses.ts:122 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/time-rosters.ts:126 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/expense-reports.ts:16 | comment | Comment only; never rendered. |
| packages/contract/src/expense-reports.ts:94 | comment | Comment only; never rendered. |
| packages/contract/src/examples-hr.ts:117 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/errors-other-pay.ts:15 | comment | Comment only; never rendered. |
| packages/contract/src/errors-other-pay.ts:16 | identifier | Identifier; never rendered as text. |
| packages/contract/src/time-calendar.ts:11 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/errors.ts:122 | identifier | Identifier; never rendered as text. |
| packages/contract/src/whatsapp-actions.ts:22 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/contract/src/time-clock.ts:37 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/contract/src/webhooks.ts:14 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/contract/src/webhooks.ts:41 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wpe-brief.ts:262 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/demo-data/src/wpd-structure.ts:191 | other | Internal. |
| packages/demo-data/src/settlement.ts:37 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wpe-payroll-extras.ts:278 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/demo-data/src/recon.ts:15 | comment | Comment only; never rendered. |
| packages/demo-data/src/recon.ts:158 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp10.ts:228 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp10.ts:388 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp10.ts:389 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp10.ts:407 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp10.ts:512 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/intel-pay-travel.ts:5 | comment | Comment only; never rendered. |
| packages/demo-data/src/intel-pay-travel.ts:26 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/intel-pay-travel.ts:27 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/intel-pay-travel.ts:33 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/intel-pay-travel.ts:36 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/intel-pay-travel.ts:39 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/intel-pay-travel.ts:42 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/time.ts:142 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/time.ts:257 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/time.ts:269 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/time.ts:279 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/leave.ts:134 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/leave.ts:136 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/leave.ts:138 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/leave.ts:172 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp2.ts:532 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/labels-en.ts:42 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wpd-templates.ts:181 | comment | Comment only; never rendered. |
| packages/demo-data/src/wpd-templates.ts:183 | other | Internal. |
| packages/demo-data/src/run-records.ts:45 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/attendance.ts:48 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wpe-connect.ts:155 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/shifts-rules.ts:100 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/shifts-rules.ts:119 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/labels-ar.ts:47 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/intel-governance-fraud.ts:111 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/demo-data/src/intel-governance-fraud.ts:112 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/intel-governance-fraud.ts:121 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/demo-data/src/pay.ts:97 | comment | Comment only; never rendered. |
| packages/demo-data/src/pay.ts:291 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/pay.ts:369 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:28 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:29 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:30 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:31 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:32 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:33 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:35 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:36 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:37 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:38 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:39 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:40 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:41 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:42 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:43 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:44 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:45 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:46 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:47 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:48 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:49 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:50 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:51 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:52 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:53 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:54 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:55 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:56 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/fill-leave.ts:81 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/intel-pay-liability.ts:175 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/workplace.ts:54 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wpe-esign.ts:358 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp7.ts:225 | comment | Comment only; never rendered. |
| packages/demo-data/src/wp7.ts:226 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp7.ts:505 | comment | Comment only; never rendered. |
| packages/demo-data/src/wp7.ts:525 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp3.ts:185 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp3.ts:244 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp3.ts:486 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp3.ts:501 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp3.ts:502 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp3.ts:700 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp3.ts:703 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/wp3.ts:790 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/wp3.ts:791 | identifier | Identifier; never rendered as text. |
| packages/demo-data/src/types.ts:138 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/demo-data/src/types.ts:233 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/engine/src/leave-accrual.ts:26 | comment | Comment only; never rendered. |
| packages/engine/src/termination.ts:108 | comment | Comment only; never rendered. |
| packages/engine/src/payroll/attendance-pay.ts:26 | comment | Comment only; never rendered. |
| packages/engine/src/payroll/attendance-pay.ts:53 | comment | Comment only; never rendered. |
| packages/engine/src/payroll/attendance-pay.ts:189 | comment | Comment only; never rendered. |
| packages/engine/src/ledger/rules.ts:297 | comment | Comment only; never rendered. |
| packages/engine/src/time/roster-checks.ts:95 | identifier | Identifier; never rendered as text. |
| packages/engine/src/time/types.ts:57 | identifier | Identifier; never rendered as text. |
| packages/glossary/src/forbidden.ts:4 | comment | Comment only; never rendered. |
| packages/glossary/src/forbidden.ts:47 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/glossary/src/forbidden.ts:92 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/glossary/src/forbidden.ts:93 | other code | Internal literal; checked against display maps; no user-visible English text found. |
| packages/glossary/src/terms.ts:82 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
| packages/glossary/src/terms.ts:269 | comment | Comment only; never rendered. |
| packages/glossary/src/allow.ts:15 | status/code value | Internal status or code value; users see its mapped label (not individually traced). |
