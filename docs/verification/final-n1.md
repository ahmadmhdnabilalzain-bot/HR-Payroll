# final-n1 verification — nodead-clicks shard 1/4

- Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Command: `pnpm e2e:shard nodead-clicks -- --workers=4 --trace off --shard=1/4` (PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, frozen-lockfile install)
- No product code, tests or scanners were edited.

## Listing (counts sum)
| shard | tests |
|---|---|
| 1/4 | 731 |
| 2/4 | 731 |
| 3/4 | 730 |
| 4/4 | 730 |
| unsharded | 2922 |

731+731+730+730 = 2922. Shard 1/4 is non-empty.

## Result: FAIL
Listed 731, passed 702, failed 29, skipped 0. Wall time 36.1 min (36m10s incl. startup).

Rerun of the 29 failures once (`--last-failed`, 69 s): **29 failed again** — deterministic, none flaky.

## Failures (test name — first error output; identical on rerun)

1. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › hr: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

2. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › gm: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

3. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › najma, hr: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

4. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › najma, gm: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

5. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › mirsal, hr: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

6. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › mirsal, gm: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

7. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › elnilein, hr: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

8. `[desktop] › e2e/no-dead-clicks.spec.ts:379:3 › elnilein, gm: Home counts, names and statuses open something`
   - Error: 2 dead on Home
   - expect(received).toEqual(expected) // deep equality

9. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › hr: nothing that looks pressable is dead [intel]`
   - Error: 1 dead
   - #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100

10. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › hr: nothing that looks pressable is dead [hirepol+home+intranet]`
   - Error: 1 dead
   - #/home | list-item | Other changes up +AED 1,635.77 + AED 1,635.77 <li.> | under span._name_1u0w7_233

11. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › hr: nothing that looks pressable is dead [ledger]`
   - Error: 1 dead
   - #/ledger/expense-map | table-row | CLM-S3Nimal Perera: Office supplies, Paper Dune St <tr.> | under td.

12. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

13. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › gm: nothing that looks pressable is dead [intel]`
   - Error: 1 dead
   - #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100

14. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › gm: nothing that looks pressable is dead [hirepol+home+intranet]`
   - Error: 1 dead
   - #/home | list-item | Other changes up +AED 1,635.77 + AED 1,635.77 <li.> | under span._name_1u0w7_233

15. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › gm: nothing that looks pressable is dead [ledger]`
   - Error: 1 dead
   - #/ledger/expense-map | table-row | CLM-S3Nimal Perera: Office supplies, Paper Dune St <tr.> | under td.

16. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

17. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › manager: nothing that looks pressable is dead [partleave+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

18. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, hr: nothing that looks pressable is dead [intel]`
   - Error: 1 dead
   - #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100

19. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, hr: nothing that looks pressable is dead [hirepol+home+intranet]`
   - Error: 1 dead
   - #/home | list-item | Other changes up +AED 1,589.60 + AED 1,589.60 <li.> | under span._name_1u0w7_233

20. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, hr: nothing that looks pressable is dead [ledger]`
   - Error: 1 dead
   - #/ledger/expense-map | table-row | CLM-S3Chaminda Silva: Office supplies, Paper Dune  <tr.> | under td.

21. `[desktop] › e2e/no-dead-clicks.spec.ts:484:3 › najma, hr: every link on the role's pages opens a page [otherpay+partleave+parttime+payables]`
   - Error: 1 of 145 links
   - #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company"

22. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, hr: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

23. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, gm: nothing that looks pressable is dead [intel]`
   - Error: 1 dead
   - #/intel/emirati-records | tile | Waiting for a second person The waiting list is em <div._card_hx20o_100> | under div._card_hx20o_100

24. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, gm: nothing that looks pressable is dead [hirepol+home+intranet]`
   - Error: 1 dead
   - #/home | list-item | Other changes up +AED 1,589.60 + AED 1,589.60 <li.> | under span._name_1u0w7_233

25. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, gm: nothing that looks pressable is dead [ledger]`
   - Error: 1 dead
   - #/ledger/expense-map | table-row | CLM-S3Chaminda Silva: Office supplies, Paper Dune  <tr.> | under td.

26. `[desktop] › e2e/no-dead-clicks.spec.ts:484:3 › najma, gm: every link on the role's pages opens a page [otherpay+partleave+parttime+payables]`
   - Error: 1 of 141 links
   - #/otherpay -> #/pay-run/commission: "Sales commission is not on for your company"

27. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, gm: nothing that looks pressable is dead [people 2/2]`
   - Error: 1 dead
   - #/people/emp-001 | list-item | Role record Expires 13 March 2027, in 137 days Val <li._item_5ieyc_250> | under span._itemTitle_5ieyc_290

28. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, gm: nothing that looks pressable is dead [payelements+payhist+paypolicy+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

29. `[desktop] › e2e/no-dead-clicks.spec.ts:429:3 › najma, manager: nothing that looks pressable is dead [partleave+photo-privacy+pos]`
   - Error: 1 dead
   - #/pos | list-item | Discounts waiting 0 A manager or the General manag <li._tileCard_1absx_288> | under span._big_1absx_300

## First dead-element / link detail (from each failure's output)
- Home tests (8; hr/gm × default/najma/mirsal/elnilein): `2 dead on Home` (elements listed in the Playwright output, e.g. `#/home | list-item | Other changes up +AED 1,635.77`)
- `#/intel/emirati-records | tile | Waiting for a second person` (intel, hirepol+home+intranet, payelements… variants)
- `#/pos | list-item | Discounts waiting 0` (payelements+payhist+paypolicy+photo-privacy+pos; manager/najma-manager partleave+photo-privacy+pos)
- `#/ledger/expense-map | table-row | CLM-S3Nimal Perera: Office supplies` (ledger)
- `#/people/emp-001 | list-item | Role record Expires 13 March 2027` (najma, gm people 2/2)
- Link tests (najma hr/gm, otherpay+partleave+parttime+payables): `#/otherpay -> #/pay-run/commission: "Sales commission is not on for your company"`
