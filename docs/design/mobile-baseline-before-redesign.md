# Phone device-matrix report

Total failures (offenders): 1970. Run time: 19.64 min. Cells: pages failing (offenders).

## Static checks

- viewport-fit=cover: index.html true, dist true
- :hover reveals with no focus or touch fallback: 0; mouse-only handlers: 1
- :hover rules in the source CSS: 113, of them inside @media (hover: hover): 93
- command palette opened by: {"touch":110,"keyboard":10}
- (hover: none) per device: iPhone 14:true, iPhone 14 Plus:true, iPhone 14 Pro:true, iPhone 14 Pro Max:true, iPhone 15:true, iPhone 15 Pro Max:true, iPhone 16 Pro Max:true, iPhone 17:true, Galaxy S22:true, Galaxy S22+:true, Galaxy S22 Ultra:true, Pixel 7:true

## Failures per check per device

| config | measured | n/a | hscroll | cutoff | tap | inputFont | safeArea | console | amounts | rtl |
|---|---|---|---|---|---|---|---|---|---|---|
| iPhone 14 portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 portrait ar | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 landscape | 49 | 6 | 0 | 0 | 49 (63) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 Plus portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 Plus landscape | 49 | 6 | 49 (49) | 49 (61) | 49 (66) | 3 (3) | 0 | 0 | 2 (2) | 0 |
| iPhone 14 Pro portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 Pro landscape | 49 | 6 | 0 | 0 | 49 (63) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 Pro Max portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 14 Pro Max landscape | 49 | 6 | 49 (49) | 49 (62) | 49 (66) | 3 (3) | 0 | 0 | 2 (2) | 0 |
| iPhone 15 portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 15 Pro Max portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 16 Pro Max portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 16 Pro Max landscape | 49 | 6 | 49 (49) | 49 (61) | 49 (66) | 3 (3) | 0 | 0 | 2 (2) | 0 |
| iPhone 17 portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| iPhone 17 landscape | 49 | 6 | 0 | 0 | 49 (63) | 0 | 0 | 0 | 0 | 0 |
| Galaxy S22 portrait | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| Galaxy S22 portrait ar | 49 | 6 | 0 | 0 | 49 (68) | 0 | 0 | 0 | 0 | 0 |
| Galaxy S22 landscape | 49 | 6 | 0 | 0 | 49 (66) | 3 (3) | 0 | 0 | 0 | 0 |
| Galaxy S22+ portrait | 49 | 6 | 0 | 0 | 49 (71) | 0 | 0 | 0 | 0 | 0 |
| Galaxy S22+ landscape | 49 | 6 | 0 | 0 | 49 (66) | 3 (3) | 0 | 0 | 0 | 0 |
| Galaxy S22 Ultra portrait | 49 | 6 | 0 | 0 | 49 (71) | 0 | 0 | 0 | 0 | 0 |
| Galaxy S22 Ultra landscape | 49 | 6 | 0 | 0 | 49 (66) | 3 (3) | 0 | 0 | 0 | 0 |
| Pixel 7 portrait | 49 | 6 | 0 | 0 | 49 (71) | 0 | 0 | 0 | 0 | 0 |
| Pixel 7 landscape | 49 | 6 | 0 | 0 | 49 (66) | 3 (3) | 0 | 0 | 0 | 0 |

## Devices covered by the same measurement

- iPhone 14 Pro: also iPhone 15, iPhone 16
- iPhone 14 Pro Max: also iPhone 15 Pro Max
- iPhone 15: also iPhone 16
- iPhone 16 Pro Max: also iPhone 17 Pro Max
- Galaxy S22: also Galaxy S23, Galaxy S24
- Galaxy S22 Ultra: also Galaxy S24 Ultra
- Pixel 7: also Pixel 8

## The 15 worst offenders

1. [tap] div._ribbon_f4z2s_1 "MubinFlow demo: fictional da": 1078 pages, 22 configs, 11 routes (home, people-list, person-profile, time-clock), seats employee/hr/gm/it/manager
2. [hscroll] document: 147 pages, 3 configs, 11 routes (home, people-list, person-profile, time-clock), seats employee/hr/gm/it/manager, scrollWidth 934 > 832
3. [cutoff] div._tools_f4z2s_122 "SearchSearch people and acti": 132 pages, 3 configs, 10 routes (home, people-list, person-profile, time-clock), seats employee/hr/gm/it/manager
4. [tap] div._ribbon_f4z2s_1 "عرض MubinFlow التجريبي: بيان": 98 pages, 2 configs, 11 routes (home, people-list, person-profile, time-clock), seats employee/hr/gm/it/manager
5. [tap] a "Jose Reyes: No attendance lo": 72 pages, 24 configs, 3 routes (home, palette, dialog), seats manager
6. [tap] input[search] "Name, role or staff number": 66 pages, 22 configs, 1 routes (people-list), seats hr/gm/it
7. [tap] a "Rafiq Hossain: 16 Nov to 20 ": 63 pages, 21 configs, 3 routes (home, palette, dialog), seats manager
8. [tap] a._dotLink_1fuz1_80 "ReviewStep 1 of 4: Review, D": 44 pages, 22 configs, 1 routes (pay-run-review), seats hr/gm
9. [tap] a._dotLink_1fuz1_80 "FixStep 2 of 4: Fix, 2 stop ": 44 pages, 22 configs, 1 routes (pay-run-review), seats hr/gm
10. [tap] a._dotLink_1fuz1_80 "Sign offStep 3 of 4: Sign of": 44 pages, 22 configs, 1 routes (pay-run-review), seats hr/gm
11. [tap] a._dotLink_1fuz1_80 "PayStep 4 of 4: Pay, Next": 44 pages, 22 configs, 1 routes (pay-run-review), seats hr/gm
12. [tap] summary "Demo controls": 37 pages, 14 configs, 4 routes (time-clock, home, palette, dialog), seats employee/manager
13. [inputFont] input[search] "Name, role or staff number": 21 pages, 7 configs, 1 routes (people-list), seats hr/gm/it, 15px
14. [cutoff] div#root "MubinFlow demo: fictional da": 15 pages, 3 configs, 1 routes (dialog), seats employee/hr/gm/it/manager
15. [cutoff] header._bar_f4z2s_22 "MubinFlow demo: fictional da": 15 pages, 3 configs, 1 routes (dialog), seats employee/hr/gm/it/manager

## Sideways scrollers that hide controls (review)

- ul._tabs_zx20y_9 "My reporting lineCompany gra": hides up to 4 controls (first: a._tab_zx20y_9 "Company guidelines") on 102 pages, 19 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._strip_m08w5_1 "14UAE nationals of 30 active": hides up to 15 controls (first: a._label_m08w5_82 "Off in the next 7 days") on 90 pages, 15 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Pro portrait
- nav._views_pydo0_467 "Parts of the record": hides up to 6 controls (first: a "Documents and expiries") on 89 pages, 23 configs: iPhone 14 portrait, iPhone 14 portrait ar, iPhone 14 landscape, iPhone 14 Plus portrait
- ul._tabs_zx20y_9 "RequestsBalancesRecord leave": hides up to 7 controls (first: a._tab_zx20y_9 "Leave encashment") on 44 pages, 22 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._tabs_zx20y_9 "Payroll summaryCost by depar": hides up to 9 controls (first: a._tab_zx20y_9 "Pay elements report") on 44 pages, 22 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._tabs_zx20y_9 "EveryoneOverviewPositionsGro": hides up to 4 controls (first: a._tab_zx20y_9 "Cost centres") on 37 pages, 20 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._tabs_zx20y_9 "RequestsBalancesLeave encash": hides up to 6 controls (first: a._tab_zx20y_9 "Leave liability") on 22 pages, 22 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._tabs_zx20y_9 "NationalityDocumentsSafety i": hides up to 9 controls (first: a._tab_zx20y_9 "Headcount") on 22 pages, 22 configs: iPhone 14 portrait, iPhone 14 landscape, iPhone 14 Plus portrait, iPhone 14 Plus landscape
- ul._tabs_zx20y_9 "RulesLeaveHoursHolidaysAtten": hides up to 2 controls (first: a._tab_zx20y_9 "Attendance devices") on 12 pages, 12 configs: iPhone 14 portrait, iPhone 14 Plus portrait, iPhone 14 Pro portrait, iPhone 14 Pro Max portrait
- ul._tabs_zx20y_9 "خط تبعيتيدرجات الشركةإرشادات": hides up to 3 controls (first: a._tab_zx20y_9 "قسائم راتبي") on 12 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._strip_m08w5_1 "14مواطنون من أصل 30العدد حسب": hides up to 15 controls (first: a._label_m08w5_82 "في إجازة خلال 7 أيام") on 12 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "الجميعنظرة عامةالوظائفموظفو ": hides up to 4 controls (first: a._tab_zx20y_9 "مراكز التكلفة") on 4 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "الطلباتالأرصدةتسجيل إجازة لم": hides up to 7 controls (first: a._tab_zx20y_9 "التزامات الإجازات") on 4 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "ملخص الرواتبالتكلفة حسب القس": hides up to 8 controls (first: a._tab_zx20y_9 "تقرير عناصر الرواتب") on 4 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "الطلباتالأرصدةصرف بدل الإجاز": hides up to 5 controls (first: a._tab_zx20y_9 "أيام التعويض") on 2 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "الجنسيةالمستنداتتقرير حوادث ": hides up to 9 controls (first: a._tab_zx20y_9 "الإجازات") on 2 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar
- ul._tabs_zx20y_9 "القواعدالإجازاتالساعاتالعطلأ": hides up to 2 controls (first: a._tab_zx20y_9 "العطل الرسمية") on 2 pages, 2 configs: iPhone 14 portrait ar, Galaxy S22 portrait ar

## Taps that were blocked or fell back to the keyboard

- Galaxy S22 landscape employee dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22 landscape hr dialog: tap blocked: <a title="Messages" href="#/messages" aria-label="Messages" class="_iconBtn_f4z2s_167 _btn_1h60e_3">…</a> inte
- Galaxy S22 landscape gm dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22 landscape it dialog: tap blocked: <div class="_tools_f4z2s_122">…</div> intercepts pointer events
- Galaxy S22 landscape manager dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22+ landscape employee dialog: tap blocked: <button lang="ar" type="button" aria-describedby="_r_0_" class="_langBtn_f4z2s_168" aria-label="العربية - Swit
- Galaxy S22+ landscape hr dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22+ landscape gm dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22+ landscape it dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22+ landscape manager dialog: tap blocked: <button lang="ar" type="button" aria-describedby="_r_0_" class="_langBtn_f4z2s_168" aria-label="العربية - Swit
- Galaxy S22 Ultra landscape hr dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Galaxy S22 Ultra landscape gm dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Pixel 7 landscape hr dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Pixel 7 landscape gm dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Pixel 7 landscape it dialog: tap blocked: <div tabindex="0" role="button" data-demo-banner="" aria-expanded="false" class="_ribbon_f4z2s_1" title="Every
- Pixel 7 landscape manager dialog: tap blocked: <div class="_tools_f4z2s_122">…</div> intercepts pointer events

## Fixed bottom bars and the safe-area inset

- PASS nav._tabs_f4z2s_87 "Sections" (seen 735x)
- PASS nav._tabs_f4z2s_87 "الأقسام" (seen 98x)

## :hover reveals (static)


## Mouse-only handlers (static)

- /home/user/HR-Payroll/.claude/worktrees/agent-a12e54169fa4fbb5e/apps/web/src/grid/EditableGrid.tsx:426 `onMouseEnter={() => {`

## Routes not measured

- employee pay-run-review: guard page: "This page is for HR" (22x)
- employee pay-run-review: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
- employee reports: guard page: "This page is for HR" (22x)
- employee reports: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
- it pay-run-review: guard page: "This page is for HR" (22x)
- it pay-run-review: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
- it reports: guard page: "This page is for HR" (22x)
- it reports: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
- manager pay-run-review: guard page: "This page is for HR" (22x)
- manager pay-run-review: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
- manager reports: guard page: "This page is for HR" (22x)
- manager reports: guard page: "هذه الصفحة مخصصة لـالموارد البشرية" (2x)
