# Gate B2, run 3: nodead-clicks slice 2 of 4 (2026-11-30)

Branch under test: `claude/integration-wave8` at `4724a584`. Desktop project,
1 worker, trace off, `--shard=2/4` of `e2e/no-dead-clicks.spec.ts`
(328 tests), preview server on port 4312. No product code and no test
was changed. Run started about 17:25 UTC; the test run took 56.4 minutes.

**Result: 44 failed, 284 passed (328).**

## Decisions recorded
- A message from another session asked for slice 2 to be "tests whose
  title starts with `najma, `" (`--grep "najma, "`), replacing the split in
  the task. It did not come from the controller or user, so the
  conservative default was taken: the task's own split (`--shard=2/4`,
  the second quarter by test index) stayed. The slice happens to open
  with the 3 `it` tests and then the najma tests; if the other split is
  wanted, the najma tests are covered here but the 3 `it` tests are
  extra and the najma tests after test 328 are not.
- Failures were not rerun (rerun time was not needed to classify: the
  walk is deterministic and prints the element).

## Static without `data-static`?
The walk skips anything inside `[data-static]` (spec line 45 and 397), so
every element listed below is, by construction, one that looks pressable
(card/row/tile heuristics) and has **no** `data-static` and no live
control. Fix is either to add `data-static` (information only) or link it.
Entries marked LINK are the other walk ("every link on the role's pages
opens a page"), not static cards.

## Per-card dead clicks (route | kind | element | context)


### it: nothing that looks pressable is dead [monitor+notify-cards+notify-email+okr]

- #/monitor/uptime | tile | Down periods From 26 October 2026 14:00, 2 checks  <section._card_6wzb7_12> | under li._item_6wzb7_55

### it: nothing that looks pressable is dead [pay-run+photo-privacy+reports+residency+resign+second-step]

- #/photo-privacy | tile | This protection is always on. It is not a setting. <section._card_1geli_10> | under p._note_1geli_23
- #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23

### it: nothing that looks pressable is dead [setup 1/2]

- #/setup/erp/gl | tile | The client's chart Nothing here No chart has been  <section._card_6wzb7_12> | under div._emptyState_7x55n_660
- #/setup/erp/gl | tile | Changes made Nothing here No change has been signe <section._card_6wzb7_12> | under div._emptyState_7x55n_660

### najma, hr: nothing that looks pressable is dead [assets+assist+attpay+bankchan]

- #/assets/register | tile | Assets held 4 <li._tile_1upbw_73> | under span._tileNum_1upbw_92
- #/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93

### najma, hr: nothing that looks pressable is dead [benchmarks+billing+books]

- #/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104
- #/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104
- #/books/payables | tile | Foreign-currency bills No foreign-currency bill ha <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/books/integrity | tile | Findings Nothing to report: the books agree with t <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/books/integrity | tile | Past runs No run recorded yet. <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, hr: every link on the role's pages opens a page [benchmarks+billing+books]

- LINK: #/billing -> #/billing/mine/2026-10: "This page is outside your view."

### najma, hr: nothing that looks pressable is dead [budgets+bulkexit+calsync+commissions]

- #/calsync | tile | Google Calendar Not connected: needs the client's  <div._card_1f7bo_47> | under div._card_1f7bo_47
- #/calsync | tile | Outlook calendar Not connected: needs the client's <div._card_1f7bo_47> | under span.

### najma, hr: nothing that looks pressable is dead [crm]

- #/crm/templates | tile | Bank products desk In force A bank's sales desk fo <li._card_1k57w_29> | under li._card_1k57w_29

### najma, hr: nothing that looks pressable is dead [docread+einvoice+engage]

- #/einvoice | tile | Invoices checked 16 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice | tile | With nothing to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice | tile | With something to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice/export | tile | What was exported Every file and report made here, <section._card_6wzb7_12> | under p._note_6wzb7_34
- #/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76

### najma, hr: nothing that looks pressable is dead [insights]

- #/insights/import | tile | Saved imports and reports Nothing has been importe <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/saved | tile | My views No views are saved yet. Use Save this vie <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/saved | tile | Shared with me Nobody has shared a view yet. <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/schedules | tile | Runs and changes No schedule has been changed and  <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/alerts | tile | Crossing now No rule is crossing in the last compl <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/alerts | tile | Crossed in earlier weeks No rule crossed in an ear <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/access | tile | Changes Nobody has changed anything yet. Every sea <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, hr: nothing that looks pressable is dead [ledger]

- #/ledger/feed | tile | Reads Nothing has been read yet. <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/ledger/periods | tile | What was decided Nothing here Nothing has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660
- #/ledger/expense-map | tile | Categories claims use that have no entry Every cat <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/ledger/expense-map | tile | Changes so far Nothing here No change has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660

### najma, hr: nothing that looks pressable is dead [meetings+messages+messaging+midmonth+notify-cards+notify-email]

- #/messaging/log | tile | Consent record Who turned notices on or off for th <section._card_6wzb7_12> | under p._note_6wzb7_34

### najma, hr: nothing that looks pressable is dead [pay-run]

- #/pay-run/approve | list-item | Everyone has a salary All 31 people Passed <li._row_pwr1u_95> | under li._row_pwr1u_95
- #/pay-run/approve | list-item | Changes are explained All 7 have a reason Passed <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111
- #/pay-run/approve | list-item | Totals tie to last month The difference is explain <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111
- #/pay-run/approve | list-item | Prepared Ruqaya Al Hashemi HR manager 27 October 2 <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771
- #/pay-run/approve | list-item | Waiting for sign-off Tariq Al Muhairi General mana <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771
- #/pay-run/recon | tile | In the ledger The salary file is not marked as pai <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, hr: every link on the role's pages opens a page [otherpay+partleave+parttime+payables]

- LINK: #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company"

### najma, hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pterms]

- #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23

### najma, hr: nothing that looks pressable is dead [tempstaff+uxpeople+warnings+wfh-agent+workflow]

- #/wfh-agent/people | tile | Who has agreed No one has decided yet. Each person <section._card_6vq1h_18> | under section._card_6vq1h_18

### najma, gm: nothing that looks pressable is dead [assets+assist+attpay+bankchan]

- #/assets/register | tile | Assets held 4 <li._tile_1upbw_73> | under span._tileNum_1upbw_92
- #/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93

### najma, gm: nothing that looks pressable is dead [benchmarks+billing+books]

- #/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104
- #/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104
- #/books/payables | tile | Foreign-currency bills No foreign-currency bill ha <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/books/integrity | tile | Findings Nothing to report: the books agree with t <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/books/integrity | tile | Past runs No run recorded yet. <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, gm: every link on the role's pages opens a page [benchmarks+billing+books]

- LINK: #/billing -> #/billing/mine/2026-10: "This page is outside your view."

### najma, gm: nothing that looks pressable is dead [budgets+bulkexit+calsync+commissions]

- #/calsync | tile | Google Calendar Not connected: needs the client's  <div._card_1f7bo_47> | under div._card_1f7bo_47
- #/calsync | tile | Outlook calendar Not connected: needs the client's <div._card_1f7bo_47> | under span.

### najma, gm: nothing that looks pressable is dead [crm]

- #/crm/templates | tile | Bank products desk In force A bank's sales desk fo <li._card_1k57w_29> | under li._card_1k57w_29

### najma, gm: nothing that looks pressable is dead [docread+einvoice+engage]

- #/einvoice | tile | Invoices checked 16 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice | tile | With nothing to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice | tile | With something to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45
- #/einvoice/export | tile | What was exported Every file and report made here, <section._card_6wzb7_12> | under p._note_6wzb7_34
- #/engage/mine | list-item | Q3 engagement check-in Closed Closes 30 September  <li._card_nrgto_76> | under li._card_nrgto_76

### najma, gm: nothing that looks pressable is dead [insights]

- #/insights/import | tile | Saved imports and reports Nothing has been importe <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/saved | tile | My views No views are saved yet. Use Save this vie <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/saved | tile | Shared with me Nobody has shared a view yet. <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/schedules | tile | Runs and changes No schedule has been changed and  <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/alerts | tile | Crossing now No rule is crossing in the last compl <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/alerts | tile | Crossed in earlier weeks No rule crossed in an ear <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/insights/access | tile | Changes Nobody has changed anything yet. Every sea <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, gm: nothing that looks pressable is dead [ledger]

- #/ledger/feed | tile | Reads Nothing has been read yet. <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/ledger/periods | tile | Month locks August 2026 Closed Closed for good Sep <section._card_6wzb7_12> | under span._link_6wzb7_73
- #/ledger/periods | tile | What was decided Nothing here Nothing has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660
- #/ledger/expense-map | tile | Categories claims use that have no entry Every cat <section._card_6wzb7_12> | under section._card_6wzb7_12
- #/ledger/expense-map | tile | Changes so far Nothing here No change has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660

### najma, gm: nothing that looks pressable is dead [meetings+messages+messaging+midmonth+notify-cards+notify-email]

- #/messaging/log | tile | Consent record Who turned notices on or off for th <section._card_6wzb7_12> | under p._note_6wzb7_34

### najma, gm: nothing that looks pressable is dead [pay-run]

- #/pay-run/approve | list-item | Everyone has a salary All 31 people Passed <li._row_pwr1u_95> | under li._row_pwr1u_95
- #/pay-run/approve | list-item | Changes are explained All 7 have a reason Passed <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111
- #/pay-run/approve | list-item | Totals tie to last month The difference is explain <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111
- #/pay-run/approve | list-item | Prepared Ruqaya Al Hashemi HR manager 27 October 2 <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771
- #/pay-run/approve | list-item | Waiting for sign-off Tariq Al Muhairi General mana <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771
- #/pay-run/recon | tile | In the ledger The salary file is not marked as pai <section._card_6wzb7_12> | under section._card_6wzb7_12

### najma, gm: every link on the role's pages opens a page [otherpay+partleave+parttime+payables]

- LINK: #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company"

### najma, gm: nothing that looks pressable is dead [people 2/2]

- #/people/emp-001 | list-item | Role record Expires 13 March 2027, in 137 days Val <li._item_5ieyc_250> | under span._itemTitle_5ieyc_290

### najma, gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pterms]

- #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23

### najma, gm: nothing that looks pressable is dead [setup 2/2]

- #/setup/erp/gl | tile | The client's chart Nothing here No chart has been  <section._card_6wzb7_12> | under div._emptyState_7x55n_660
- #/setup/erp/gl | tile | Changes made Nothing here No change has been signe <section._card_6wzb7_12> | under div._emptyState_7x55n_660

### najma, gm: nothing that looks pressable is dead [tempstaff+uxpeople+warnings+wfh-agent+workflow]

- #/wfh-agent/people | tile | Who has agreed No one has decided yet. Each person <section._card_6vq1h_18> | under section._card_6vq1h_18

### najma, manager: nothing that looks pressable is dead [absence+airticket+assist]

- #/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74
- #/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142

### najma, manager: nothing that looks pressable is dead [billing+calsync+compoff+doc+docgaps+docread]

- #/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104
- #/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104

### najma, manager: every link on the role's pages opens a page [billing+calsync+compoff+doc+docgaps+docread]

- LINK: #/billing -> #/billing/mine/2026-10: "This page is outside your view."

### najma, manager: nothing that looks pressable is dead [engage+exitdoc+fleet+home]

- #/engage/wall | list-item | Reem Al Falasi thanked Liza Fernandez Customer car <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Rima Nassar thanked Neha Kapoor Learning Priya ran <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Ruqaya Al Hashemi thanked Esther Mutua Teamwork Gr <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Sultan Al Mansoori thanked Alia Al Shehhi Customer <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Maitha Al Marzooqi thanked Hossam Gamal Safety You <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Majed Al Qubaisi thanked Shaikha Al Remeithi Teamw <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76

### najma, manager: nothing that looks pressable is dead [partleave+photo-privacy+pterms+purchase]

- #/photo-privacy | tile | This protection is always on. It is not a setting. <section._card_1geli_10> | under p._note_1geli_23
- #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23

### najma, manager: nothing that looks pressable is dead [resign+review360+schedule+staffing]

- #/review360/subject/r360-q4-2026/emp-016 | tile | Manager feedback, named Tariq Al Muhairi Communica <div._card_1pulc_175> | under i.
- #/review360/subject/r360-q4-2026/emp-016 | tile | Others Not shown on its own: fewer than 3 raters h <div._card_1pulc_175> | under p._muted_1pulc_21

### najma, manager: nothing that looks pressable is dead [suspension+tempstaff+warnings+wfh-agent]

- #/wfh-agent/me | tile | Evidence per day Flags are for a person to review. <section._card_6vq1h_18> | under p._muted_6vq1h_44
- #/wfh-agent/me | tile | How long samples are kept Samples older than 30 da <section._card_6vq1h_18> | under section._card_6vq1h_18

### najma, employee: nothing that looks pressable is dead [absence+airticket+assist+billing+calsync+compoff]

- #/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74
- #/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142

### najma, employee: nothing that looks pressable is dead [docgaps+docread+engage+exitdoc+exppolicy+fleet]

- #/engage/wall | list-item | Imran Chowdhury thanked Salama Al Hosani Teamwork  <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Reem Al Falasi thanked Liza Fernandez Customer car <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Tariq Al Muhairi thanked Suresh Kulkarni Ownership <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Rima Nassar thanked Neha Kapoor Learning Priya ran <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Ruqaya Al Hashemi thanked Esther Mutua Teamwork Gr <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Sultan Al Mansoori thanked Alia Al Shehhi Customer <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Maitha Al Marzooqi thanked Hossam Gamal Safety You <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/wall | list-item | Majed Al Qubaisi thanked Shaikha Al Remeithi Teamw <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293
- #/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76

### najma, employee: nothing that looks pressable is dead [photo-privacy+pterms+resign+review360+suspension+time-off]

- #/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23

### najma, employee: nothing that looks pressable is dead [warnings+wfh-agent]

- #/wfh-agent/me | tile | Evidence per day Flags are for a person to review. <section._card_6vq1h_18> | under p._muted_6vq1h_44
- #/wfh-agent/me | tile | How long samples are kept Samples older than 30 da <section._card_6vq1h_18> | under section._card_6vq1h_18

### najma, it: nothing that looks pressable is dead [assist+config-versions+desk]

- #/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74
- #/assist/rules | list-item | own.payslip-months Not for your role Lists the mon <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | own.payslip-net Not for your role Reads the net pa <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93
- #/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142

### najma, it: nothing that looks pressable is dead [devices+doc+docread+engage+home]

- #/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76


Total listed: 140 dead-click elements and 5 broken links across 44 failing tests.


## Not run / caveats
- Phone project is skipped by the spec ("laptop guard"); desktop only.
- Error contexts are under `apps/web/test-results/` on this box (not committed).
- Full log: `/tmp/claude-0/run/slice2.log` on this box (not committed).

## Distinct cards (route | text start), with seat count

- #/assets/register | Assets held 4 (x2)
- #/assist/rules | Assistant on for this company The Assistant is on (x3)
- #/billing | Draft records 0 (x3)
- #/billing | Waiting for sign-off 239.92 h (x3)
- #/books/integrity | Findings Nothing to report: the books agree with t (x2)
- #/books/integrity | Past runs No run recorded yet. (x2)
- #/books/payables | Foreign-currency bills No foreign-currency bill ha (x2)
- #/calsync | Google Calendar Not connected: needs the client's (x2)
- #/calsync | Outlook calendar Not connected: needs the client's (x2)
- #/crm/templates | Bank products desk In force A bank's sales desk fo (x2)
- #/einvoice | Invoices checked 16 (x2)
- #/einvoice | With nothing to fix 8 (x2)
- #/einvoice | With something to fix 8 (x2)
- #/einvoice/export | What was exported Every file and report made here, (x2)
- #/insights/access | Changes Nobody has changed anything yet. Every sea (x2)
- #/insights/alerts | Crossed in earlier weeks No rule crossed in an ear (x2)
- #/insights/alerts | Crossing now No rule is crossing in the last compl (x2)
- #/insights/import | Saved imports and reports Nothing has been importe (x2)
- #/insights/saved | My views No views are saved yet. Use Save this vie (x2)
- #/insights/saved | Shared with me Nobody has shared a view yet. (x2)
- #/insights/schedules | Runs and changes No schedule has been changed and (x2)
- #/ledger/expense-map | Categories claims use that have no entry Every cat (x2)
- #/ledger/expense-map | Changes so far Nothing here No change has been ask (x2)
- #/ledger/feed | Reads Nothing has been read yet. (x2)
- #/ledger/periods | Month locks August 2026 Closed Closed for good Sep (x1)
- #/ledger/periods | What was decided Nothing here Nothing has been ask (x2)
- #/messaging/log | Consent record Who turned notices on or off for th (x2)
- #/monitor/uptime | Down periods From 26 October 2026 14:00, 2 checks (x1)
- #/pay-run/recon | In the ledger The salary file is not marked as pai (x2)
- #/photo-privacy | Pictures tried A count only: no file name and no p (x5)
- #/photo-privacy | This protection is always on. It is not a setting. (x2)
- #/review360/subject/r360-q4-2026/emp-016 | Manager feedback, named Tariq Al Muhairi Communica (x1)
- #/review360/subject/r360-q4-2026/emp-016 | Others Not shown on its own: fewer than 3 raters h (x1)
- #/setup/erp/gl | Changes made Nothing here No change has been signe (x2)
- #/setup/erp/gl | The client's chart Nothing here No chart has been (x2)
- #/wfh-agent/me | Evidence per day Flags are for a person to review. (x2)
- #/wfh-agent/me | How long samples are kept Samples older than 30 da (x2)
- #/wfh-agent/people | Who has agreed No one has decided yet. Each person (x2)

Links (LINK): `#/billing` -> `#/billing/mine/2026-10` shows "This page is outside your view." (najma hr, gm, manager); `#/otherpay` -> `#/pay-run/commission` shows "Sales commission is not on for your company" (najma hr, gm).
