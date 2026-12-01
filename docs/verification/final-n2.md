# final-n2: nodead-clicks shard 2/4 gate

Result: **FAIL**

- Commit: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Command: `pnpm e2e:shard nodead-clicks -- --workers=4 --trace off --shard=2/4`
- Nothing edited (product code, tests, scanners untouched).

## Listing (`--list`)
| Shard | Tests |
|---|---|
| unsharded | 2922 |
| 1/4 | 731 |
| 2/4 | 731 |
| 3/4 | 730 |
| 4/4 | 730 |

Shards sum to 2922 (matches unsharded); shard 2/4 is non-empty.

## Shard 2/4 run
Listed 731 | passed 709 | failed 21 | skipped 1 | 36.6 min (2194 s)

## Failures (first error output; rerun once with `--last-failed`: all 21 failed again, same error, so deterministic)
| # | Test | First error |
|---|---|---|
| 1 | no-dead-clicks.spec.ts:429:3 › najma, it: nothing that looks pressable is dead [people] | Error: 1 dead #/people/emp-001 | list-item | Role record Expires 13 March 2027, in 137 days Val <li._item_5ieyc_250> | under span._itemTitle_5ieyc_290 |
| 2 | no-dead-clicks.spec.ts:429:3 › mirsal, hr: nothing that looks pressable is dead [intel] | Error: 1 dead #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100 |
| 3 | no-dead-clicks.spec.ts:429:3 › mirsal, hr: nothing that looks pressable is dead [hirepol+home+intranet] | Error: 1 dead #/home | list-item | Other changes down −AED 2,023.54 − AED 2,023.54 <li.> | under span._name_1u0w7_233 |
| 4 | no-dead-clicks.spec.ts:429:3 › mirsal, hr: nothing that looks pressable is dead [ledger] | Error: 1 dead #/ledger/expense-map | table-row | CLM-S3Nuwan Fernando: Office supplies, Paper Dune  <tr.> | under td. |
| 5 | no-dead-clicks.spec.ts:484:3 › mirsal, hr: every link on the role's pages opens a page [otherpay+partleave+parttime+payables] | Error: 1 of 144 links #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company" |
| 6 | no-dead-clicks.spec.ts:429:3 › mirsal, hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |
| 7 | no-dead-clicks.spec.ts:429:3 › mirsal, gm: nothing that looks pressable is dead [intel] | Error: 1 dead #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100 |
| 8 | no-dead-clicks.spec.ts:429:3 › mirsal, gm: nothing that looks pressable is dead [hirepol+home+intranet] | Error: 1 dead #/home | list-item | Other changes down −AED 2,023.54 − AED 2,023.54 <li.> | under span._name_1u0w7_233 |
| 9 | no-dead-clicks.spec.ts:429:3 › mirsal, gm: nothing that looks pressable is dead [ledger] | Error: 1 dead #/ledger/expense-map | table-row | CLM-S3Nuwan Fernando: Office supplies, Paper Dune  <tr.> | under td. |
| 10 | no-dead-clicks.spec.ts:484:3 › mirsal, gm: every link on the role's pages opens a page [otherpay+partleave+parttime+payables] | Error: 1 of 140 links #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company" |
| 11 | no-dead-clicks.spec.ts:429:3 › mirsal, gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |
| 12 | no-dead-clicks.spec.ts:429:3 › mirsal, manager: nothing that looks pressable is dead [partleave+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |
| 13 | no-dead-clicks.spec.ts:429:3 › elnilein, hr: nothing that looks pressable is dead [intel] | Error: 1 dead #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100 |
| 14 | no-dead-clicks.spec.ts:429:3 › elnilein, hr: nothing that looks pressable is dead [hirepol+home+intranet] | Error: 1 dead #/home | list-item | Other changes up +AED 1,635.77 + AED 1,635.77 <li.> | under span._name_1u0w7_233 |
| 15 | no-dead-clicks.spec.ts:429:3 › elnilein, hr: nothing that looks pressable is dead [ledger] | Error: 1 dead #/ledger/expense-map | table-row | CLM-S3Nimal Perera: Office supplies, Paper Dune St <tr.> | under td. |
| 16 | no-dead-clicks.spec.ts:429:3 › elnilein, hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |
| 17 | no-dead-clicks.spec.ts:429:3 › elnilein, gm: nothing that looks pressable is dead [intel] | Error: 1 dead #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100 |
| 18 | no-dead-clicks.spec.ts:429:3 › elnilein, gm: nothing that looks pressable is dead [hirepol+home+intranet] | Error: 1 dead #/home | list-item | Other changes up +AED 1,635.77 + AED 1,635.77 <li.> | under span._name_1u0w7_233 |
| 19 | no-dead-clicks.spec.ts:429:3 › elnilein, gm: nothing that looks pressable is dead [ledger] | Error: 1 dead #/ledger/expense-map | table-row | CLM-S3Nimal Perera: Office supplies, Paper Dune St <tr.> | under td. |
| 20 | no-dead-clicks.spec.ts:429:3 › elnilein, gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |
| 21 | no-dead-clicks.spec.ts:429:3 › elnilein, manager: nothing that looks pressable is dead [partleave+photo-privacy+pos] | Error: 1 dead #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300 |

## Distinct causes (5)
1. `#/people/emp-001`: list item "Role record Expires ..." is pressable-looking but dead (najma, it).
2. `#/intel/emirati-records`: tile "Waiting for a second person" dead (mirsal hr/gm, elnilein hr/gm).
3. `#/home`: list item "Other changes down/up ..." dead (mirsal hr/gm, elnilein hr/gm).
4. `#/ledger/expense-map`: CLM-S3 table rows dead (mirsal hr/gm, elnilein hr/gm).
5. `#/pos`: tile "Discounts waiting 0" dead (mirsal hr/gm/manager, elnilein hr/gm/manager).
6. `#/otherpay -> #/pay-run/commission` link lands on "Sales commission is not on for your company" (mirsal hr/gm; 1 of 144/140 links).
