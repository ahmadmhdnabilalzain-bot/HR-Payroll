# Gate B slice 4 run 3 (2026-11-30)

Branch under test: claude/integration-wave8 (head 4724a584).
No product code or test changed. Desktop project, 1 worker, trace off,
`vite preview` on port 4314, `--timeout=60000`. Run 17:24 to 18:19 UTC.

## Slice definition (conservative default, recorded)
Slice 4 of 4 = `playwright test e2e/no-dead-clicks.spec.ts --project=desktop
--shard=4/4` (the last 328 of 1311 desktop tests). A peer session
(session_01MHFn2qoG63biCmzjJpuknE) messaged that slice 4 should instead be
the tests starting `elnilein, `. That did not come from the controller
channel I was briefed on, so I kept the briefed split. The shard covers
elnilein hr, gm, manager, employee, it (from [assets+...] onward) plus the
last mirsal it sections; elnilein sections before that fall in slice 3.
Phone project not run.

## Result
284 passed, 43 failed (327 ran in the shard; 1 test of the quarter
was not counted by the reporter). Failures were not rerun (time
was ample, but the failure text is a deterministic element list).
Every "dead" entry is a static card, tile or list row that matches the
walk's pressable heuristic and has no `data-static` (the walk skips
elements that carry it), so all are "static without data-static".
Per walk the same list repeats for hr and gm.

## Unique dead cards (route, element) with number of walks hitting it
| Route | Kind | Card text (start) | Element | Walks |
|---|---|---|---|---|
| #/assets/register | tile | Assets held | li. | 2 |
| #/assist/rules | list-item | company.headcount Not for your role Stat | li. | 3 |
| #/assist/rules | list-item | company.net-pay Not for your role Reads  | li. | 3 |
| #/assist/rules | list-item | company.on-leave Not for your role Lists | li. | 3 |
| #/assist/rules | list-item | company.papers-expiring Not for your rol | li. | 3 |
| #/assist/rules | list-item | finder.report Not for your role Hands yo | li. | 3 |
| #/assist/rules | list-item | own.expense-claims Not for your role Lis | li. | 3 |
| #/assist/rules | list-item | own.payslip-months Not for your role Lis | li. | 1 |
| #/assist/rules | list-item | own.payslip-net Not for your role Reads  | li. | 1 |
| #/assist/rules | list-item | team.on-leave Not for your role Lists th | li. | 4 |
| #/assist/rules | list-item | team.papers-expiring Not for your role L | li. | 4 |
| #/assist/rules | list-item | team.waiting-for-me Not for your role Li | li. | 4 |
| #/assist/rules | tile | Assistant on for this company The Assist | section. | 3 |
| #/billing | tile | Draft records | div. | 3 |
| #/billing | tile | Waiting for sign-off | div. | 3 |
| #/books/integrity | tile | Findings Nothing to report: the books ag | section. | 2 |
| #/books/integrity | tile | Past runs No run recorded yet. | section. | 2 |
| #/books/payables | tile | Foreign-currency bills No foreign-curren | section. | 2 |
| #/calsync | tile | Google Calendar Not connected: needs the | div. | 2 |
| #/calsync | tile | Outlook calendar Not connected: needs th | div. | 2 |
| #/crm/templates | tile | Bank products desk In force A bank's sal | li. | 2 |
| #/einvoice | tile | Invoices checked | li. | 2 |
| #/einvoice | tile | With nothing to fix | li. | 2 |
| #/einvoice | tile | With something to fix | li. | 2 |
| #/einvoice/export | tile | What was exported Every file and report  | section. | 2 |
| #/engage/mine | list-item | Q3 engagement check-in Answered Closes | li. | 4 |
| #/engage/mine | list-item | Q3 engagement check-in Closed Closes | li. | 1 |
| #/engage/wall | list-item | Fatima Al Ketbi thanked Grace Wanjiru Te | li. | 2 |
| #/engage/wall | list-item | Hamdan Al Dhaheri thanked Moza Al Kaabi  | li. | 2 |
| #/engage/wall | list-item | Hessa Al Mheiri thanked Youssef Adel Saf | li. | 2 |
| #/engage/wall | list-item | Khalid Al Nuaimi thanked Arjun Menon Own | li. | 1 |
| #/engage/wall | list-item | Lina Khoury thanked Priya Nair Learning  | li. | 2 |
| #/engage/wall | list-item | Mariam Al Suwaidi thanked Maria Santos C | li. | 2 |
| #/engage/wall | list-item | Rafiq Hossain thanked Shamma Al Zaabi Te | li. | 1 |
| #/engage/wall | list-item | Rashid Al Falasi thanked Aisha Al Marri  | li. | 2 |
| #/insights/access | tile | Changes Nobody has changed anything yet. | section. | 2 |
| #/insights/alerts | tile | Crossed in earlier weeks No rule crossed | section. | 2 |
| #/insights/alerts | tile | Crossing now No rule is crossing in the  | section. | 2 |
| #/insights/import | tile | Saved imports and reports Nothing has be | section. | 2 |
| #/insights/saved | tile | My views No views are saved yet. Use Sav | section. | 2 |
| #/insights/saved | tile | Shared with me Nobody has shared a view  | section. | 2 |
| #/insights/schedules | tile | Runs and changes No schedule has been ch | section. | 2 |
| #/intel-pay/dependants | tile | Air tickets | li. | 1 |
| #/intel-pay/dependants | tile | School fees, Meera Allowed AED | li. | 1 |
| #/intel-pay/dependants | tile | School fees, Rohan Allowed AED | li. | 1 |
| #/intel-pay/lattice | tile | Grade | li. | 2 |
| #/ledger/expense-map | tile | Categories claims use that have no entry | section. | 2 |
| #/ledger/expense-map | tile | Changes so far Nothing here No change ha | section. | 2 |
| #/ledger/feed | tile | Reads Nothing has been read yet. | section. | 2 |
| #/ledger/periods | tile | Month locks August | section. | 1 |
| #/ledger/periods | tile | What was decided Nothing here Nothing ha | section. | 2 |
| #/messaging/log | tile | Consent record Who turned notices on or  | section. | 2 |
| #/monitor/uptime | tile | Down periods From | section. | 1 |
| #/pay-run/approve | list-item | Changes are explained All | li. | 2 |
| #/pay-run/approve | list-item | Everyone has a salary All | li. | 2 |
| #/pay-run/approve | list-item | Prepared Fatima Al Ketbi HR manager | li. | 2 |
| #/pay-run/approve | list-item | Totals tie to last month The difference  | li. | 2 |
| #/pay-run/approve | list-item | Waiting for sign-off Khalid Al Nuaimi Ge | li. | 2 |
| #/pay-run/recon | tile | In the ledger The salary file is not mar | section. | 2 |
| #/photo-privacy | tile | Pictures tried A count only: no file nam | section. | 5 |
| #/photo-privacy | tile | This protection is always on. It is not  | section. | 2 |
| #/review360/subject/r360-q4-2026/emp-016 | tile | Manager feedback, named Khalid Al Nuaimi | div. | 1 |
| #/review360/subject/r360-q4-2026/emp-016 | tile | Others Not shown on its own: fewer than | div. | 1 |
| #/setup/erp/gl | tile | Changes made Nothing here No change has  | section. | 2 |
| #/setup/erp/gl | tile | The client's chart Nothing here No chart | section. | 2 |
| #/wfh-agent/me | tile | Evidence per day Flags are for a person  | section. | 2 |
| #/wfh-agent/me | tile | How long samples are kept Samples older  | section. | 2 |
| #/wfh-agent/people | tile | Who has agreed No one has decided yet. E | section. | 2 |

## Link walk failures (3)
`#/billing -> #/billing/mine/2026-10` opens "This page is outside your
view." for elnilein hr, gm and manager (a link on the billing page that
the role cannot open).

# Full per-walk output

## Dead clicks per walk (nothing that looks pressable is dead)

### mirsal, it: nothing that looks pressable is dead [setup 2/2]
- `#/setup/erp/gl | tile | Changes made Nothing here No change has been signe <section._card_6wzb7_12> | under div._emptyState_7x55n_660`
- `#/setup/erp/gl | tile | The client's chart Nothing here No chart has been  <section._card_6wzb7_12> | under div._emptyState_7x55n_660`

### elnilein, hr: nothing that looks pressable is dead [assets+assist+attpay+bankchan]
- `#/assets/register | tile | Assets held 4 <li._tile_1upbw_73> | under span._tileNum_1upbw_92`
- `#/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93`

### elnilein, hr: nothing that looks pressable is dead [benchmarks+billing+books]
- `#/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104`
- `#/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104`
- `#/books/integrity | tile | Findings Nothing to report: the books agree with t <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/books/integrity | tile | Past runs No run recorded yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/books/payables | tile | Foreign-currency bills No foreign-currency bill ha <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, hr: nothing that looks pressable is dead [budgets+bulkexit+calsync+compoff]
- `#/calsync | tile | Google Calendar Not connected: needs the client's  <div._card_1f7bo_47> | under div._card_1f7bo_47`
- `#/calsync | tile | Outlook calendar Not connected: needs the client's <div._card_1f7bo_47> | under span.`

### elnilein, hr: nothing that looks pressable is dead [crm]
- `#/crm/templates | tile | Bank products desk In force A bank's sales desk fo <li._card_1k57w_29> | under li._card_1k57w_29`

### elnilein, hr: nothing that looks pressable is dead [einvoice+engage]
- `#/einvoice | tile | Invoices checked 16 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice | tile | With nothing to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice | tile | With something to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice/export | tile | What was exported Every file and report made here, <section._card_6wzb7_12> | under p._note_6wzb7_34`
- `#/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76`

### elnilein, hr: nothing that looks pressable is dead [insights]
- `#/insights/access | tile | Changes Nobody has changed anything yet. Every sea <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/alerts | tile | Crossed in earlier weeks No rule crossed in an ear <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/alerts | tile | Crossing now No rule is crossing in the last compl <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/import | tile | Saved imports and reports Nothing has been importe <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/saved | tile | My views No views are saved yet. Use Save this vie <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/saved | tile | Shared with me Nobody has shared a view yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/schedules | tile | Runs and changes No schedule has been changed and  <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, hr: nothing that looks pressable is dead [ledger]
- `#/ledger/expense-map | tile | Categories claims use that have no entry Every cat <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/ledger/expense-map | tile | Changes so far Nothing here No change has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660`
- `#/ledger/feed | tile | Reads Nothing has been read yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/ledger/periods | tile | What was decided Nothing here Nothing has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660`

### elnilein, hr: nothing that looks pressable is dead [meetings+messages+messaging+midmonth+notify-cards+notify-email]
- `#/messaging/log | tile | Consent record Who turned notices on or off for th <section._card_6wzb7_12> | under p._note_6wzb7_34`

### elnilein, hr: nothing that looks pressable is dead [pay-run]
- `#/pay-run/approve | list-item | Changes are explained All 7 have a reason Passed <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111`
- `#/pay-run/approve | list-item | Everyone has a salary All 31 people Passed <li._row_pwr1u_95> | under li._row_pwr1u_95`
- `#/pay-run/approve | list-item | Prepared Fatima Al Ketbi HR manager 27 October 202 <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771`
- `#/pay-run/approve | list-item | Totals tie to last month The difference is explain <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111`
- `#/pay-run/approve | list-item | Waiting for sign-off Khalid Al Nuaimi General mana <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771`
- `#/pay-run/recon | tile | In the ledger The salary file is not marked as pai <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pterms]
- `#/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23`

### elnilein, hr: nothing that looks pressable is dead [taxreturns+tempstaff+uxpeople+warnings+wfh-agent+workflow]
- `#/wfh-agent/people | tile | Who has agreed No one has decided yet. Each person <section._card_6vq1h_18> | under section._card_6vq1h_18`

### elnilein, gm: nothing that looks pressable is dead [assets+assist+attpay+bankchan]
- `#/assets/register | tile | Assets held 4 <li._tile_1upbw_73> | under span._tileNum_1upbw_92`
- `#/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93`

### elnilein, gm: nothing that looks pressable is dead [benchmarks+billing+books]
- `#/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104`
- `#/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104`
- `#/books/integrity | tile | Findings Nothing to report: the books agree with t <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/books/integrity | tile | Past runs No run recorded yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/books/payables | tile | Foreign-currency bills No foreign-currency bill ha <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, gm: nothing that looks pressable is dead [budgets+bulkexit+calsync+compoff]
- `#/calsync | tile | Google Calendar Not connected: needs the client's  <div._card_1f7bo_47> | under div._card_1f7bo_47`
- `#/calsync | tile | Outlook calendar Not connected: needs the client's <div._card_1f7bo_47> | under span.`

### elnilein, gm: nothing that looks pressable is dead [crm]
- `#/crm/templates | tile | Bank products desk In force A bank's sales desk fo <li._card_1k57w_29> | under li._card_1k57w_29`

### elnilein, gm: nothing that looks pressable is dead [einvoice+engage+exitdoc]
- `#/einvoice | tile | Invoices checked 16 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice | tile | With nothing to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice | tile | With something to fix 8 <li._tile_j4wrm_28> | under span._tileNum_j4wrm_45`
- `#/einvoice/export | tile | What was exported Every file and report made here, <section._card_6wzb7_12> | under p._note_6wzb7_34`
- `#/engage/mine | list-item | Q3 engagement check-in Closed Closes 30 September  <li._card_nrgto_76> | under li._card_nrgto_76`

### elnilein, gm: nothing that looks pressable is dead [insights]
- `#/insights/access | tile | Changes Nobody has changed anything yet. Every sea <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/alerts | tile | Crossed in earlier weeks No rule crossed in an ear <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/alerts | tile | Crossing now No rule is crossing in the last compl <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/import | tile | Saved imports and reports Nothing has been importe <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/saved | tile | My views No views are saved yet. Use Save this vie <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/saved | tile | Shared with me Nobody has shared a view yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/insights/schedules | tile | Runs and changes No schedule has been changed and  <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, gm: nothing that looks pressable is dead [intel-pay]
- `#/intel-pay/dependants | tile | Air tickets 3 of 4 left Up to AED 2,500.00 AED 2,5 <li._card_1ndh9_128> | under div._cardHead_1ndh9_145`
- `#/intel-pay/dependants | tile | School fees, Meera Allowed AED 18,000.00 AED 18,00 <li._card_1ndh9_128> | under div._cardHead_1ndh9_145`
- `#/intel-pay/dependants | tile | School fees, Rohan Allowed AED 18,000.00 AED 18,00 <li._card_1ndh9_128> | under div._cardHead_1ndh9_145`

### elnilein, gm: nothing that looks pressable is dead [ledger]
- `#/ledger/expense-map | tile | Categories claims use that have no entry Every cat <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/ledger/expense-map | tile | Changes so far Nothing here No change has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660`
- `#/ledger/feed | tile | Reads Nothing has been read yet. <section._card_6wzb7_12> | under section._card_6wzb7_12`
- `#/ledger/periods | tile | Month locks August 2026 Closed Closed for good Sep <section._card_6wzb7_12> | under span._link_6wzb7_73`
- `#/ledger/periods | tile | What was decided Nothing here Nothing has been ask <section._card_6wzb7_12> | under div._emptyState_7x55n_660`

### elnilein, gm: nothing that looks pressable is dead [meetings+messages+messaging+midmonth+notify-cards+notify-email]
- `#/messaging/log | tile | Consent record Who turned notices on or off for th <section._card_6wzb7_12> | under p._note_6wzb7_34`

### elnilein, gm: nothing that looks pressable is dead [pay-run]
- `#/pay-run/approve | list-item | Changes are explained All 7 have a reason Passed <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111`
- `#/pay-run/approve | list-item | Everyone has a salary All 31 people Passed <li._row_pwr1u_95> | under li._row_pwr1u_95`
- `#/pay-run/approve | list-item | Prepared Fatima Al Ketbi HR manager 27 October 202 <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771`
- `#/pay-run/approve | list-item | Totals tie to last month The difference is explain <li._row_pwr1u_95> | under p._rowTitle_pwr1u_111`
- `#/pay-run/approve | list-item | Waiting for sign-off Khalid Al Nuaimi General mana <li._chainItem_3vkmx_725> | under p._chainRole_3vkmx_771`
- `#/pay-run/recon | tile | In the ledger The salary file is not marked as pai <section._card_6wzb7_12> | under section._card_6wzb7_12`

### elnilein, gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pterms]
- `#/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23`

### elnilein, gm: nothing that looks pressable is dead [taxreturns+tempstaff+uxpeople+warnings+wfh-agent+workflow]
- `#/wfh-agent/people | tile | Who has agreed No one has decided yet. Each person <section._card_6vq1h_18> | under section._card_6vq1h_18`

### elnilein, manager: nothing that looks pressable is dead [absence+airticket+assist]
- `#/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142`
- `#/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74`

### elnilein, manager: nothing that looks pressable is dead [billing+calsync+compoff+doc+docgaps+docread]
- `#/billing | tile | Draft records 0 <div._tile_1eg01_85> | under span._tileValue_1eg01_104`
- `#/billing | tile | Waiting for sign-off 239.92 h <div._tile_1eg01_85> | under span._tileValue_1eg01_104`

### elnilein, manager: nothing that looks pressable is dead [engage+exitdoc+fleet+home]
- `#/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76`
- `#/engage/wall | list-item | Fatima Al Ketbi thanked Grace Wanjiru Teamwork Gra <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Hamdan Al Dhaheri thanked Moza Al Kaabi Customer c <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Hessa Al Mheiri thanked Youssef Adel Safety Yousse <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Lina Khoury thanked Priya Nair Learning Priya ran  <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Mariam Al Suwaidi thanked Maria Santos Customer ca <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Rashid Al Falasi thanked Aisha Al Marri Teamwork A <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`

### elnilein, manager: nothing that looks pressable is dead [partleave+photo-privacy+pterms+purchase]
- `#/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23`
- `#/photo-privacy | tile | This protection is always on. It is not a setting. <section._card_1geli_10> | under p._note_1geli_23`

### elnilein, manager: nothing that looks pressable is dead [resign+review360+schedule+staffing]
- `#/review360/subject/r360-q4-2026/emp-016 | tile | Manager feedback, named Khalid Al Nuaimi Communica <div._card_1pulc_175> | under i.`
- `#/review360/subject/r360-q4-2026/emp-016 | tile | Others Not shown on its own: fewer than 3 raters h <div._card_1pulc_175> | under p._muted_1pulc_21`

### elnilein, manager: nothing that looks pressable is dead [suspension+tempstaff+warnings+wfh-agent]
- `#/wfh-agent/me | tile | Evidence per day Flags are for a person to review. <section._card_6vq1h_18> | under p._muted_6vq1h_44`
- `#/wfh-agent/me | tile | How long samples are kept Samples older than 30 da <section._card_6vq1h_18> | under section._card_6vq1h_18`

### elnilein, employee: nothing that looks pressable is dead [absence+airticket+assist+billing+calsync+compoff]
- `#/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142`
- `#/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74`

### elnilein, employee: nothing that looks pressable is dead [docgaps+docread+engage+exitdoc+exppolicy+fleet]
- `#/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76`
- `#/engage/wall | list-item | Fatima Al Ketbi thanked Grace Wanjiru Teamwork Gra <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Hamdan Al Dhaheri thanked Moza Al Kaabi Customer c <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Hessa Al Mheiri thanked Youssef Adel Safety Yousse <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Khalid Al Nuaimi thanked Arjun Menon Ownership Arj <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Lina Khoury thanked Priya Nair Learning Priya ran  <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Mariam Al Suwaidi thanked Maria Santos Customer ca <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Rafiq Hossain thanked Shamma Al Zaabi Teamwork Tha <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`
- `#/engage/wall | list-item | Rashid Al Falasi thanked Aisha Al Marri Teamwork A <li._kudo_nrgto_280> | under p._kudoMsg_nrgto_293`

### elnilein, employee: nothing that looks pressable is dead [intel-pay+intranet]
- `#/intel-pay/lattice | tile | Grade 3B The same level as now: no new skills are  <li._card_1ndh9_128> | under li._card_1ndh9_128`
- `#/intel-pay/lattice | tile | Grade 3C The same level as now: no new skills are  <li._card_1ndh9_128> | under li._card_1ndh9_128`

### elnilein, employee: nothing that looks pressable is dead [photo-privacy+pterms+resign+review360+suspension+time-off]
- `#/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23`

### elnilein, employee: nothing that looks pressable is dead [warnings+wfh-agent]
- `#/wfh-agent/me | tile | Evidence per day Flags are for a person to review. <section._card_6vq1h_18> | under p._muted_6vq1h_44`
- `#/wfh-agent/me | tile | How long samples are kept Samples older than 30 da <section._card_6vq1h_18> | under section._card_6vq1h_18`

### elnilein, it: nothing that looks pressable is dead [assist+config-versions+desk]
- `#/assist/rules | list-item | company.headcount Not for your role States how man <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.net-pay Not for your role Reads the net to <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.on-leave Not for your role Lists people in <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | company.papers-expiring Not for your role Lists pa <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | finder.report Not for your role Hands your words t <li._ruleItem_utox6_142> | under li._ruleItem_utox6_142`
- `#/assist/rules | list-item | own.expense-claims Not for your role Lists the exp <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | own.payslip-months Not for your role Lists the mon <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | own.payslip-net Not for your role Reads the net pa <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.on-leave Not for your role Lists the people i <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.papers-expiring Not for your role Lists paper <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | list-item | team.waiting-for-me Not for your role Lists leave  <li._ruleItem_utox6_142> | under p._muted_utox6_93`
- `#/assist/rules | tile | Assistant on for this company The Assistant is on  <section._card_utox6_74> | under section._card_utox6_74`

### elnilein, it: nothing that looks pressable is dead [devices+doc+docread+engage+home]
- `#/engage/mine | list-item | Q3 engagement check-in Answered Closes 30 Septembe <li._card_nrgto_76> | under li._card_nrgto_76`

### elnilein, it: nothing that looks pressable is dead [monitor+notify-cards+notify-email+okr]
- `#/monitor/uptime | tile | Down periods From 26 October 2026 14:00, 2 checks  <section._card_6wzb7_12> | under li._item_6wzb7_55`

### elnilein, it: nothing that looks pressable is dead [pay-run+photo-privacy+reports+residency+resign+second-step]
- `#/photo-privacy | tile | Pictures tried A count only: no file name and no p <section._card_1geli_10> | under p._note_1geli_23`
- `#/photo-privacy | tile | This protection is always on. It is not a setting. <section._card_1geli_10> | under p._note_1geli_23`

### elnilein, it: nothing that looks pressable is dead [setup 2/2]
- `#/setup/erp/gl | tile | Changes made Nothing here No change has been signe <section._card_6wzb7_12> | under div._emptyState_7x55n_660`
- `#/setup/erp/gl | tile | The client's chart Nothing here No chart has been  <section._card_6wzb7_12> | under div._emptyState_7x55n_660`

## Failures of 'every link on the role's pages opens a page'

### elnilein, hr: every link on the role's pages opens a page [benchmarks+billing+books]
```
    Error: 1 of 71 links
    #/billing -> #/billing/mine/2026-10: "This page is outside your view."

    expect(received).toEqual(expected) // deep equality

    - Expected  - 1
    + Received  + 3

    - Array []
    + Array [
    +   "#/billing -> #/billing/mine/2026-10: \"This page is outside your view.\"",
    + ]
```

### elnilein, gm: every link on the role's pages opens a page [benchmarks+billing+books]
```
    Error: 1 of 71 links
    #/billing -> #/billing/mine/2026-10: "This page is outside your view."

    expect(received).toEqual(expected) // deep equality

    - Expected  - 1
    + Received  + 3

    - Array []
    + Array [
    +   "#/billing -> #/billing/mine/2026-10: \"This page is outside your view.\"",
    + ]
```

### elnilein, manager: every link on the role's pages opens a page [billing+calsync+compoff+doc+docgaps+docread]
```
    Error: 1 of 146 links
    #/billing -> #/billing/mine/2026-10: "This page is outside your view."

    expect(received).toEqual(expected) // deep equality

    - Expected  - 1
    + Received  + 3

    - Array []
    + Array [
    +   "#/billing -> #/billing/mine/2026-10: \"This page is outside your view.\"",
    + ]
```

