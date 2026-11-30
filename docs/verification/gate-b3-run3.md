# Gate B3, run 3: nodead-clicks slice 3 of 4 (2026-11-30)

Head under test: `4724a584` (claude/integration-wave8). Desktop project,
1 worker, trace off, preview on port 4413. Run 17:23 to 18:20 UTC
(57 minutes). No product code and no test was changed.

## Slice definition (conservative default, recorded)
`--shard=3/4` of the 1311 desktop tests of `e2e/no-dead-clicks.spec.ts`
= 328 tests (the third quarter by test index). Command:
`E2E_BASE_URL=http://localhost:4413 pnpm exec playwright test
e2e/no-dead-clicks.spec.ts --project=desktop --shard=3/4 --workers=1
--trace off`. The slice holds najma `it` (people onward) and the mirsal
seats hr, gm, manager, employee, it (up to the start of elnilein).
A message from another session asked for a different slice 3 (tests
titled "mirsal, " via `scripts/e2e-shard.mjs`); it was not from the
task owner and conflicts with the quarter split, so it was **not**
applied. The mirsal seats it names are all inside this slice; the najma-it
tests here are extra to it. Recorded for the controller to reconcile.

## Result
328 tests: 282 passed, 46 failed. All 46 were rerun once (last-failed)
and failed again, so none is flaky.

Every "dead" row below is a card, tile or list row that matches the
walk's heuristic and is not reachable by a live control. The walk skips
anything with `data-static`, so **every row here lacks `data-static`**
(they are static, information-only, and need the marker or a link).
"Under" is the element at the click point.

## Per-card dead clicks (route, card, seats)
| Route | Kind | Card or row (text start, element) | Seats |
|---|---|---|---|
| #/assets/register | tile | Assets held 4 <li._tile_1upbw_73> | mirsal/gm, mirsal/hr |
| #/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | mirsal/employee, mirsal/it, mirsal/manager |
| #/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | mirsal/gm, mirsal/hr, mirsal/it |
| #/assist/rules | list-item | own.payslip-months Not for your role Lists the mon <li._ruleItem_utox6_142> | mirsal/it |
| #/assist/rules | list-item | own.payslip-net Not for your role Reads the net pa <li._ruleItem_utox6_142> | mirsal/it |
| #/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | mirsal/employee, mirsal/gm, mirsal/hr, mirsal/it |
| #/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | mirsal/employee, mirsal/gm, mirsal/hr, mirsal/it |
| #/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | mirsal/employee, mirsal/gm, mirsal/hr, mirsal/it |
| #/billing | tile | Draft records 0 <div._tile_1eg01_85> | mirsal/gm, mirsal/hr, mirsal/manager |
| #/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | mirsal/gm, mirsal/hr, mirsal/manager |
| #/books/integrity | tile | Findings Nothing to report: the books agree with t <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/books/integrity | tile | Past runs No run recorded yet. <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/books/payables | tile | Foreign-currency bills No foreign-currency bill ha <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/calsync | tile | Google Calendar Not connected: needs the client's  <div._card_1f7bo_47> | mirsal/gm, mirsal/hr |
| #/calsync | tile | Outlook calendar Not connected: needs the client's <div._card_1f7bo_47> | mirsal/gm, mirsal/hr |
| #/crm/templates | tile | Bank products desk In force A bank's sales desk fo <li._card_1k57w_29> | mirsal/gm, mirsal/hr |
| #/einvoice | tile | Invoices checked 16 <li._tile_j4wrm_28> | mirsal/gm, mirsal/hr |
| #/einvoice | tile | With nothing to fix 8 <li._tile_j4wrm_28> | mirsal/gm, mirsal/hr |
| #/einvoice | tile | With something to fix 8 <li._tile_j4wrm_28> | mirsal/gm, mirsal/hr |
| #/einvoice/export | tile | What was exported Every file and report made here, <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | mirsal/employee, mirsal/hr, mirsal/it, mirsal/manager |
| #/engage/mine | list-item | Q3 engagement check-in Closed Closes 30 September  <li._card_nrgto_76> | mirsal/gm |
| #/engage/wall | list-item | Asma Al Katheeri thanked Beatrice Wambui Teamwork  <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Dalal Mansour thanked Deepa Krishnan Learning Priy <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Rashed Al Naqbi thanked Mouza Al Teneiji Customer  <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Saif Al Awadhi thanked Amna Al Rumaithi Teamwork A <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Salma Al Kharji thanked Walid Mostafa Safety Youss <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Shafiq Alam thanked Hana Al Rashdi Teamwork Thank  <li._kudo_nrgto_280> | mirsal/employee |
| #/engage/wall | list-item | Shamsa Al Junaibi thanked Joy Villanueva Customer  <li._kudo_nrgto_280> | mirsal/employee, mirsal/manager |
| #/engage/wall | list-item | Zayed Al Ali thanked Mahesh Iyengar Ownership Arju <li._kudo_nrgto_280> | mirsal/employee |
| #/insights/access | tile | Changes Nobody has changed anything yet. Every sea <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/alerts | tile | Crossed in earlier weeks No rule crossed in an ear <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/alerts | tile | Crossing now No rule is crossing in the last compl <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/import | tile | Saved imports and reports Nothing has been importe <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/saved | tile | My views No views are saved yet. Use Save this vie <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/saved | tile | Shared with me Nobody has shared a view yet. <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/insights/schedules | tile | Runs and changes No schedule has been changed and  <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/ledger/expense-map | tile | Categories claims use that have no entry Every cat <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/ledger/expense-map | tile | Changes so far Nothing here No change has been ask <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/ledger/feed | tile | Reads Nothing has been read yet. <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/ledger/periods | tile | Month locks August 2026 Closed Closed for good Sep <section._card_6wzb7_12> | mirsal/gm |
| #/ledger/periods | tile | What was decided Nothing here Nothing has been ask <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/messaging/log | tile | Consent record Who turned notices on or off for th <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/monitor/uptime | tile | Down periods From 26 October 2026 14:00, 2 checks  <section._card_6wzb7_12> | mirsal/it, najma/it |
| #/pay-run/approve | list-item | Changes are explained All 7 have a reason Passed <li._row_pwr1u_95> | mirsal/gm, mirsal/hr |
| #/pay-run/approve | list-item | Everyone has a salary All 31 people Passed <li._row_pwr1u_95> | mirsal/gm, mirsal/hr |
| #/pay-run/approve | list-item | Prepared Asma Al Katheeri HR manager 27 October 20 <li._chainItem_3vkmx_725> | mirsal/gm, mirsal/hr |
| #/pay-run/approve | list-item | Totals tie to last month The difference is explain <li._row_pwr1u_95> | mirsal/gm, mirsal/hr |
| #/pay-run/approve | list-item | Waiting for sign-off Zayed Al Ali General manager  <li._chainItem_3vkmx_725> | mirsal/gm, mirsal/hr |
| #/pay-run/recon | tile | In the ledger The salary file is not marked as pai <section._card_6wzb7_12> | mirsal/gm, mirsal/hr |
| #/people/emp-001 | list-item | Role record Expires 13 March 2027, in 137 days Val <li._item_5ieyc_250> | najma/it |
| #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | mirsal/employee, mirsal/gm, mirsal/hr, mirsal/it, mirsal/manager, najma/it |
| #/photo-privacy | tile | This protection is always on. It is not a setting. <section._card_1geli_10> | mirsal/it, mirsal/manager, najma/it |
| #/review360/subject/r360-q4-2026/emp-016 | tile | Manager feedback, named Zayed Al Ali Communication <div._card_1pulc_175> | mirsal/manager |
| #/review360/subject/r360-q4-2026/emp-016 | tile | Others Not shown on its own: fewer than 3 raters h <div._card_1pulc_175> | mirsal/manager |
| #/setup/erp/gl | tile | Changes made Nothing here No change has been signe <section._card_6wzb7_12> | mirsal/gm, najma/it |
| #/setup/erp/gl | tile | The client's chart Nothing here No chart has been  <section._card_6wzb7_12> | mirsal/gm, najma/it |
| #/wfh-agent/me | tile | Evidence per day Flags are for a person to review. <section._card_6vq1h_18> | mirsal/employee, mirsal/manager |
| #/wfh-agent/me | tile | How long samples are kept Samples older than 30 da <section._card_6vq1h_18> | mirsal/employee, mirsal/manager |
| #/wfh-agent/people | tile | Who has agreed No one has decided yet. Each person <section._card_6vq1h_18> | mirsal/gm, mirsal/hr |

## Links that open a wall page (not a static-card issue)
| Link | Seats |
|---|---|
| #/billing -> #/billing/mine/2026-10: "This page is outside your view." | mirsal/gm, mirsal/hr, mirsal/manager |
| #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company" | mirsal/gm, mirsal/hr |

## Notes
- All five mirsal seats show the same static cards on the same routes
  (#/assist/rules, #/billing, #/books/*, #/calsync, #/insights/*,
  #/ledger/*, #/pay-run/approve and /recon, #/photo-privacy,
  #/wfh-agent/*, #/engage/*); najma it repeats #/monitor/uptime,
  #/people/emp-001, #/photo-privacy, #/setup/erp/gl.
- #/billing links to #/billing/mine/2026-10 which says "This page is
  outside your view" (hr, gm, manager); #/otherpay links to
  #/pay-run/commission which says "Sales commission is not on for your
  company" (hr, gm). These are real link bugs: hide the link or
  fix the route guard.
- The text in the walk is cut at 50 characters; the raw per-seat
  output is in the Playwright JSON of the run (not committed).
- Not run here: slices 1, 2 and 4 (other sessions).
