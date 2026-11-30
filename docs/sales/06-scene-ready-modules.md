# Scene-ready modules (for the social reels)

INTERNAL. Written 30 Nov 2026 on branch `claude/deal-kit`, which is at wave 8 head `b1f678a4`. Six release-candidate-2 modules (subscriptions, helpdesk, manufacturing, marketing, contracts, pos) were built from their own branches `claude/build-<name>` in scratch worktrees and judged as shipped on those branches. No product code was changed.

## Rule applied (the owner's)

A scene may never show: (1) an empty screen; (2) a zero total that should not be zero; (3) a past-dated item against the demo day, Tuesday 27 October 2026 (an item dated before it shown as due, valid or upcoming, or a date after it shown as done); (4) a figure that does not tie (a total that is not its rows, the same figure that differs between two screens, a headline that contradicts its neighbour).

- **yes**: every screen worth filming is free of 1 to 4 in the stated state. **partly**: some screens are, some are not (the exact screens are listed). **no**: nothing filmable.
- **State** says what a good scene needs: `fresh` (a fresh load), `story` (after the standard story: HR fixes two bank details, the General manager signs off October pay), `prep` (one named extra action first). A module that is empty until an action other than the standard story is **partly**.
- Nine HR figures never change: net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held; October against September -19,669.06; leaver settlement 191,702.27; hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00.

## Counts

**114 modules judged: 11 scene-ready (yes), 87 partly, 16 not (no).** The unit is a product module: the 108 `apps/web/src/*/module.ts` folders of wave 8, plus the 6 release-candidate-2 modules. (The kernel registry lists 191 entries; 83 of them are sub-areas folded under their parent, for example the `desk-*`, `people-*`, `intel-*`, `talentx-*` and `setup-*` entries. Their screens are covered under the parent.)

| Group | Modules | Yes | Partly | No |
|---|---|---|---|---|
| HR and Payroll | 45 | 1 | 35 | 9 |
| CRM and Sales | 5 | 0 | 5 | 0 |
| Purchase and Inventory | 3 | 0 | 3 | 0 |
| Finance and Bookkeeping | 14 | 0 | 13 | 1 |
| Hiring and Talent | 8 | 1 | 7 | 0 |
| Insights and Reports | 5 | 1 | 4 | 0 |
| other | 34 | 8 | 20 | 6 |
| **Total** | **114** | **11** | **87** | **16** |

The "other" group holds the platform, shell and vertical modules (34 entries) and two RC2 modules (helpdesk, contracts). The other four RC2 modules sit in the six groups: subscriptions in Finance and Bookkeeping, manufacturing in Purchase and Inventory, marketing and pos in CRM and Sales.
## Film these first (clean today)

From the audits and from the deal-kit script (`01-demo-script-20min.md`), the safest scenes, in the order that fills the screens:

1. **Home and the pay run** (fresh, then story): net AED 933,730.94, "Why this number", the two bank-detail fixes, the General manager's sign-off, the salary file (31 people, AED 933,730.94). HR and Payroll.
2. **Leaver settlement** (`#/pay-run/settlements/emp-014`, fresh): AED 191,702.27 with the working. HR and Payroll.
3. **Journals and trial balance** (story): PR-0001, AED 938,680.94, debits equal credits. Finance and Bookkeeping.
4. **Supplier bills and payments** (fresh): six bills, batch PB-0001. Finance and Bookkeeping.
5. **CRM overview, pipeline, quotation Q-S01** (fresh): AED 579,000.00 open, AED 380,550.00 weighted. CRM and Sales. Avoid the Follow-ups page, the Won column and Q-S03 (see the CRM block).
6. **Stock valuation** (fresh): AED 12,120.00. Purchase and Inventory.
7. **Purchase chain** (prep: the 30-second automated walk or Appendix A of the demo script). Purchase and Inventory.
8. **Hiring budget and pipeline board** (fresh): 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00. Hiring and Talent.
9. **Executive dashboard, variance, audit trail check** (story). Insights and Reports.
10. **Helpdesk** (RC2, fresh) and **Contracts** (RC2, fresh): the only two RC2 modules judged clean as shipped.
11. **Security review page** and **Asks / Who signs what** (fresh): clean, no figures to tie.

## Re-check of the 13 gaps in `05-demo-gaps.md` against wave 8 head `b1f678a4`

Checked on 30 Nov 2026 by opening each screen again on the new build (and by re-running the Hiring check). **12 of the 13 are still open; G3 (Purchase empty) is fixed on the newest wave 8 (`8ccd24f7`, which seeds Purchase).** The purchase module verdict below was made before that seed: it is now filled on a fresh load (Supplier quotes is still empty), so it would now read partly, fresh. The kit itself is the only thing that changed on wave 8 since the gaps were written (wave 8 merged `claude/deal-kit`).

| Gap | Status | Evidence now |
|---|---|---|
| G1 Finding a page | **Open** | Search for "trial balance", "vat return", "stock valuation", "website insights", "supplier bills", "low stock" and Return still lands on `#/reports/<name>` and shows the Reports list; "pipeline" still lands on the Hiring board. The rail still has no Finance, Sales, Purchase or Stock entry. |
| G2 Books carry payroll only | **Open** | Fresh: "Journals posted 0", "Nothing is posted yet". After the story: six accounts, AED 938,680.94, ties to net pay (2110 Cr 933,730.94). No sales, supplier or stock accounts; the balance sheet and cash flow show a negative asset (-4,950.00) and zero cash. |
| G3 Purchase empty | **FIXED** | Wave 8 `8ccd24f7` seeds Purchase (see `05-demo-gaps.md`). The finding below was made on the earlier head. |
| G4 Reconciliation does not tie | **Open, worse** | After "Load and match": Payroll expected 1,100,558.21, Bank shows 1,032,193.21, Unexplained difference 68,440.00 (the two figures differ by 68,365.00). Lines dated 29 to 31 Oct show "Matched" after the demo day. |
| G5 Budget against actual | **Open, worse** | Headline "Variance to date +AED 3,585,319.06" against a table total of +4,785,319.06 (fresh load shows +4,524,000.00); five cost centres at actual 0.00 "Favourable 100%". The budget plan total 8,308,800.00 differs from Cost and budget "Budget, year 11,422,800.00". |
| G6 VAT Box 1 | **Open** | Box 1 still AED 4,354,200.00 against aged receivables AED 32,375.00. |
| G7 Sample is a bank | **Open** | "Template in force: Bank products desk"; "The bank's target" on Recruiting reports. |
| G8 Insights | **Open** | Fresh: nothing connected; demo source "336 rows, 2026-09-28 to 2026-11-22" runs past the demo day. |
| G9 Stock thin, stale copy | **Open** | Five items; "The purchase module is not part of this copy" on Low stock and Receipts. |
| G10 Empty until an action | **Open** | "No accountant", "Not read yet", "No recurring journal yet", "0 journals checked", reconciliation "Waiting for the bank statement". |
| G11 Hiring one-step chain | **Open** | `hiring-req.spec.ts:145` still fails (re-run: 2 passed, 1 failed). |
| G12 Same name | **Open** | Priya Nair is still an employee and a Credit analyst candidate. |
| G13 Old salesman guide | **Open** | `docs/marketing/internal/Salesman-Demo-Guide.md` still marks the finance, inventory and insights screens "NO". |

## New cross-cutting problems found in this audit (rank by harm to a reel)

| Rank | Problem | Where | Rule |
|---|---|---|---|
| 1 | The October sign-off reads as outstanding in places (the overdue task also shows on a fresh load, before any story): `#/time-off/tasks` "Sign off the October pay run ... 1 day overdue"; `#/reports/trend`, `#/reports/forecast`, `#/reports/board-pack` say "waiting for sign-off" beside "signed off"; `#/home/tasks` "Was due 19 Oct 2026, 8 days ago". | HR, reports | 3, 4 |
| 2 | Counts that disagree between screens: attendance today "28 of 30 in" (Jose Reyes "Not in yet") against "29 of 30 in" ("In 08:03"); comp-off "None to take" against 1.5 to take; documents expiring "9 within 30 days" against 8, 4 / 6 / 12 expired on four screens; OKR 59 key results and 15 at risk against 31 and 6; Recruiting 10 candidates against "8 in process", vacancy counts 4 and 4 against 5 and 3, and Layla Barakat's interview on 29 Oct against 2 Nov. | HR, Hiring, reports | 4 |
| 3 | Dates after the demo day shown as done or current: Insights data to 22 Nov; Configuration versions "5 (Current) 2 November 2026"; Law watch and Desk midday "read on 29 and 30 November 2026"; Entities pay date 28 Oct against Home 30 Oct. | Insights, platform, finance | 3 |
| 4 | Past-due items: Sales invoices due 24 and 29 Sep; Fleet reminders; Desk "ip-leak" 16 steps "Past due"; Recruiting scorecard "due 26 October"; Documents "Expired ... Start renewal"; Government letters "Overdue by 3 days". | Sales, fleet, desk, hiring, HR | 3 |
| 5 | Expenses and fines: the October expense report counts one AED 1,180.00 claim while the list shows two (AED 425.00 and AED 1,180.00); a fines report row 1,440 + 1,450 + 20 = 2,910 shows 3,090; Accounting mapping says "All mapped" above 16 "Not mapped" rows (after the story "6 not mapped"). | Payroll, fleet, platform | 4 |
| 6 | Modules that are walls on the main company: Commissions ("not on for your company"; fills on the insurer tenant `/?tenant=najma`, figure 270,330.00 ties) and Labour (fills on the contractor tenant `/?tenant=mirsal`). A reel can use those tenants. | CRM, other | 1 |
| 7 | RC2 branches: Manufacturing MO-0001 "Standard 1,650.00, Actual 0.00, Variance 18.50" and 5 x 340.21 = 1,701.05 not 1,650.00; Subscriptions "Cycle starts 1 October 2026" shown as due and its revenue block empty; Marketing Leads "Captured 5" against 9 people listed and "Converted 0" beside a converted lead; Subscriptions customers and Manufacturing parts do not tie to the demo's customers and stock. | RC2 | 3, 4 |

## How this was done

1. Built wave 8 head (`b1f678a4`) and each of the five release-candidate-2 branches in scratch worktrees (`claude/build-subscriptions`, `build-helpdesk`, `build-manufacturing`, `build-marketing`, `build-contracts-pos`), and served each on its own port.
2. Automatic scan: opened all 596 registered pages of wave 8 in two states (fresh, after the standard story) as the role that owns each page: 1,164 page-states, no script errors. It flagged empty text, zero totals, overdue words and dates before the demo day. Flags were a heuristic; sub-agents read the text.
3. Ten sub-agents, one per module group (payroll, HR, hiring and talent, CRM and purchase and stock, finance, insights and reports, platform, verticals, and two for the RC2 branches) read each module's routes, probed live where needed, and tied figures across screens.
4. Not verified: the opening film, phone layout, Arabic layout, any downloaded file, and (for the `reports` and `intel` modules) every one of their 40 and 44 pages: about 40 reports and half of intel's 37 routes were screened.

## Decisions taken

- A "module" is a `module.ts` folder (108) plus the six RC2 modules (114). The 83 other kernel-registry entries are sub-areas, covered under their parent.
- A module that needs a prep action other than the standard story is **partly**, even when the prep is quick, because a reel should not need a hidden step.
- Modules that are feeders with no screen of their own (nav, item, shell) are judged from the nearest filmable screen.
- RC2 modules are judged as shipped on their own branch; they are not in wave 8.
- Findings use the screen text as read; where two agents' counts disagree with the sheet in `05-demo-gaps.md` the newer reading is shown.
- Advisor: no advisor tool is available in this session; an independent reviewer was run instead. It moved three modules from yes to partly (gratacc: AED 0.00 rows and "Posting to the ledger: Off"; postings and messages: need a prep action or show an empty "Pick a conversation" pane), which is why the totals read 11 / 87 / 16.
- Several "no" modules still have one filmable screen (for example the absence entitlements table, the other-pay explainer). "No" means no screen that passes the rule across the module's main routes; the one screen is listed if it passes.


## HR and Payroll

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| dayrules | Day and overtime rules | `#/dayrules`, `#/dayrules/days` | **yes** | fresh |
| gratacc | Gratuity by date | `#/gratacc` | **partly** | fresh |
| airticket | Air tickets | `#/airticket/my`, `#/airticket/register`, `#/airticket/claims` ... | **partly** | fresh |
| bankchan | Bank channel | `#/bankchan` | **partly** | prep |
| benchmarks | Pay benchmarks | `#/benchmarks`, `#/benchmarks/people`, `#/benchmarks/gaps` | **partly** | prep |
| bulkexit | Bulk final settlements | `#/bulkexit`, `#/bulkexit/resettle` | **partly** | prep |
| compoff | Comp-off ledger | `#/compoff`, `#/time-off/more/comp-off` | **partly** | fresh |
| dedbasis | Deduction basis | `#/dedbasis` | **partly** | fresh |
| docgaps | Missing documents | `#/docgaps`, `#/docgaps/rules`, `#/docgaps/mine` | **partly** | prep |
| docread | Documents read (document AI) | `#/docread` | **partly** | prep |
| docs | Documents | `#/doc`, `#/people/files/documents` | **partly** | fresh |
| emirati | Emiratisation and pension | `#/people/papers/emiratisation`, `#/people/papers/pension` | **partly** | fresh |
| exppolicy | Expense policy | `#/exppolicy/setup`, `#/exppolicy/breaches`, `#/exppolicy/reports` ... | **partly** | fresh |
| hrflags | Pay settings and red flags | `#/paypolicy` | **partly** | prep |
| labourrules | Labour rules (statutory reminders) | `#/labourrules/hire`, `#/labourrules/exit`, `#/labourrules/notice` ... | **partly** | fresh |
| leaveadv | Leave salary advance | `#/leaveadv` | **partly** | prep |
| loanask | Loan requests | `#/loanask` | **partly** | prep |
| mailmerge | Letter library and mail merge | `#/mailmerge`, `#/mailmerge/batches` | **partly** | prep |
| midmonth | Mid-month salary change | `#/midmonth` | **partly** | prep |
| partleave | Part-day leave | `#/partleave/mine`, `#/partleave/signoff`, `#/partleave/book` ... | **partly** | prep |
| parttime | Part-time workers | `#/parttime`, `#/parttime/probation` | **partly** | prep |
| pay | Pay (shared lists and setup) | `#/pay-run/runs`, `#/pay-run/off-cycle`, `#/pay-run/corrections` ... | **partly** | fresh |
| payhist | Salary history and bank records | `#/payhist`, `#/payhist/banks` | **partly** | prep |
| payrun | Pay run | `#/pay-run/review`, `#/pay-run/(Sign-off tab)`, `#/pay-run/pay` ... | **partly** | story |
| people | People | `#/people`, `#/people/team/overview`, `#/people/team/positions` ... | **partly** | fresh |
| peopleterms | Terms, categories and payroll defaults | `#/pterms`, `#/pterms/people`, `#/pterms/categories` ... | **partly** | prep |
| resign | Resignation | `#/resign`, `#/people/moves/end` | **partly** | prep |
| runkey | Start a pay run (request key) | `#/runkey` | **partly** | prep |
| selpay | Selective payments | `#/selpay` | **partly** | prep |
| shifts | Shifts and rosters | `#/time-off/shifts`, `#/time-off/roster`, `#/time-off/schedules` ... | **partly** | fresh |
| staffing | Staffing minimums | `#/staffing`, `#/staffing/setup` | **partly** | prep |
| suspension | Suspension | `#/suspension`, `#/suspension/settings` | **partly** | prep |
| time | Attendance and time | `#/time-off/today`, `#/time-off/attendance`, `#/time-off/register` ... | **partly** | fresh |
| timeoff | Time off and leave | `#/time-off`, `#/time-off/balances`, `#/time-off/more/encash` ... | **partly** | fresh |
| warnings | Warnings | `#/warnings`, `#/people/papers/warnings` | **partly** | prep |
| wfhagent | Work-from-home agent | `#/wfh-agent/people`, `#/wfh-agent/me` | **partly** | prep |
| absence | Absences and leave entitlements | `#/absence`, `#/absence/balances`, `#/absence/bradford` | **no** | fresh |
| attpay | Attendance in pay | `#/attpay` | **no** | fresh |
| clock | Clock and attendance capture | `#/time-off/clock-log`, `#/time-off/attendance` | **no** | fresh |
| devices | Attendance devices | `#/devices` | **no** | fresh |
| exitdocs | Settlement document | `#/exitdoc` | **no** | fresh |
| otherpay | Other payments | `#/otherpay` | **no** | fresh |
| pension | Pension (GPSSA and DEWS) | `#/people/papers/pension`, `#/reports/pension-contributions` | **no** | fresh |
| regulated-roles | Regulated roles | `#/regulated-roles/register`, `#/regulated-roles/list`, `#/regulated-roles/report` | **no** | fresh |
| resume | Return from leave | `#/resume` | **no** | fresh |

### Day and overtime rules (`dayrules`): yes, fresh
_Good as a settings plus read-only screen; choose Maria Santos on the days page._

**Screens that break the rule:**
- `#/dayrules/days`: Default person shows 'Half day 0, Below the standard 0, Absence 0, On leave 0, Days of pay 0 day(s), Pay effect AED 0'; pick Maria Santos for 'Absence 3 day(s)'. Pay effect stays AED 0.00 (rule 2 if the default person is filmed).

**Best features to film:**
- **Day policy form** (`#/dayrules`, fresh): Standard day, unpaid break, half-day minimum, overtime windows, premiums, tolerance and grace; footer 'No version saved yet: the starting values are shown.'
- **Try a day calculator** (`#/dayrules`, fresh): Working day 08:00-18:00 gives 'Full day, Worked 9h, Regular 8h, Overtime 1h, Break taken off 60 min'
- **Days from hours, October** (`#/dayrules/days`, fresh): Month 2026-10, 19 working days '8h of 8h Full day'; at a glance 'Full day 19 day(s)'
- **Days from hours with an absence (Maria Santos)** (`#/dayrules/days`, prep): pick Maria Santos in Person: 'Full day 16 day(s), Absence 3 day(s)'

### Gratuity by date (`gratacc`): partly, fresh
_Filmable fresh or story; film the top block and the first non-zero rows, scroll past the UAE-national zero rows._

**Screens that break the rule:**
- `#/gratacc`: Many rows show 'AED 0.00' with notes 'Not applicable: UAE national' / 'Under one year: nothing yet' (rule 2 optics, explained on screen); 'The pay run is not signed off yet: nothing to post.' in fresh and 'Posting to the ledger: Off' in both

**Best features to film:**
- **Liability at the end of range** (`#/gratacc`, fresh): 1 October 2026 to 27 October 2026: end AED 1,793,441.10, start (30 September) AED 1,944,767.73, change −AED 151,326.63
- **Per-person movement** (`#/gratacc`, fresh): Sara Haddad 107,583.90 to 108,305.14 (+721.24); Maria Santos 58,334.25 to 58,926.03 (+591.78); Omar Farouk 357,256.16 to 359,401.37 (+2,145.21); Ayesha Siddiqui 0.00 to 4,799.32 (+4,799.32)
- **Date range filter** (`#/gratacc`, fresh): From / To pickers and 'One date: set both to the same day.' with live figures

### Air tickets (`airticket`): partly, fresh
_Register and employee view are the filmable scenes._

**Screens that break the rule:**
- `#/airticket/my`: As HR/GM: 'Nothing here / No air ticket entitlement is set for this person.' (rule 1); as Employee it is filled but 'No claims yet.' and 'Booked AED 0.00'
- `#/airticket/claims`: 'Nothing waits for you.' (rule 1)
- `#/airticket/register`: Kavya Iyer 'Available AED 0.00' (rule 2, legitimate: joined 5 October)
- `#/airticket/setup`: Settings form: 'No version saved yet.'

**Best features to film:**
- **Register** (`#/airticket/register`, fresh): HR sees 16 people with allowance and 'Next due': Jose Reyes AED 29,250.00 next due 6 January 2027, Omar Farouk AED 41,500.00 6 December 2026, Maria Santos AED 26,500.00 16 December 2026, Karim Saade AED 39,750.00 28 June 2027; all due dates after 27 October 2026
- **My air ticket (Employee)** (`#/airticket/my`, fresh): Available to claim AED 29,250.00, accrued AED 29,250.00, next ticket due 6 January 2027, every 12 months, Economy, Home country, accrual starts 6 January 2017 (ties to register)
- **Manager register** (`#/airticket/register`, fresh): As Team manager: Arjun Menon AED 12,750.00, Jose Reyes 29,250.00, Nimal Perera 8,000.00, Rafiq Hossain 2,500.00 (next due 5 December 2026)

### Bank channel (`bankchan`): partly, prep
_Prep is story plus issuing the file. Demo disclaimer is prominent._

**Screens that break the rule:**
- `#/bankchan`: Fresh and after sign-off: 'The salary file is not issued yet. It is issued on the Pay step, after the final sign-off.' (rule 1)

**Best features to film:**
- **Send the salary file** (`#/bankchan`, prep): After the story, on Pay click 'Issue the salary file' then 'Issue now': 'File 9900000000031261027093000.txt: 31 payments.' layouts A/B/C, 'Send over the Demo channel'; demo notice that nothing is sent (send click not walked)

### Pay benchmarks (`benchmarks`): partly, prep
_One click of prep makes it a strong scene, with the sample label showing._

**Screens that break the rule:**
- `#/benchmarks`: Fresh: 'Import your own survey to see bands' and 'No figure appears until you do.' (rule 1); people and gaps tabs same

**Best features to film:**
- **Bands from the sample file** (`#/benchmarks`, prep): Click 'Load the sample file': 'Bands imported: 12.' grade 1 AED 3,600.00 to 5,000.00 (mid 4,300.00) ... grade 7 AED 23,500.00 to 32,500.00; labelled 'Sample data for the demo, not market data', survey date 30 September 2026
- **People against the bands** (`#/benchmarks/people`, prep): '30 of 30 people have a matching band. 1 below the minimum, 3 above the maximum.' Khalid Al Nuaimi compa-ratio 1.02, 56.9% in band; Saeed Al Mazrouei 1.21 'Above the maximum'; Rashid Al Falasi 0.81
- **Pay gaps** (`#/benchmarks/gaps`, prep): Women against men raw +1.4 points, survey bands +1.8; UAE nationals +1.9; shorter tenure −3.2; 'Worth a look' flags

### Bulk final settlements (`bulkexit`): partly, prep
_Prep scene is the sample file; the resettle list shows the headline leaver settlement 191,702.27._

**Screens that break the rule:**
- `#/bulkexit`: 'No batch has been booked yet' until a file is booked. Rule 1.
- `#/bulkexit/resettle`: 'Nobody has a balance due', 'No resettlement run has been made', 'No payment at exit has been recorded yet.' Rule 1 on three panels.

**Best features to film:**
- **Sample file preview (prep: 'Fill a sample file' then 'Check the file')** (`#/bulkexit`, prep): '3 rows read: 3 ready, 0 with problems'; Maria Santos AED 60,396.34; Sara Haddad AED 112,367.64; Arjun Menon AED 89,717.26; Batch total AED 262,481.24 (60,396.34+112,367.64+89,717.26 ties); all last day 27 October 2026
- **Leaver waiting for a payment record** (`#/bulkexit/resettle`, fresh): James Whitfield, 15 October 2026, AED 191,702.27 (ties to the leaver checklist); form 'Record a payment made at exit'

### Comp-off ledger (`compoff`): partly, fresh
_Film the HR ledger and employee page; avoid #/time-off/more/comp-off until it matches._

**Screens that break the rule:**
- `#/compoff`: 'Waiting for you (0) Nothing here / Nothing waits for your sign-off.' Rule 1 on that panel.
- `#/time-off/more/comp-off`: Contradicts #/compoff: Jose Reyes here 'None to take, 2 earned, 2 ran out' but ledger and 'My comp-off' say 2.5 earned, 1.5 to take, 1 lapsed; Emily Carter and Noora Al Shamsi appear here and not in the ledger. Rule 4.
- `#/time-off/more/comp-off`: Tile 'Ran out 6' while 'Days to take 2'. Rule 4 risk against ledger.

**Best features to film:**
- **HR comp-off ledger** (`#/compoff`, fresh): Jose Reyes earned 2.5 days / to take 1.5 / lapsed 1; Khalid Al Nuaimi 0.5 / 0 / 0.5; Rafiq Hossain 1/1/0; Shamma Al Zaabi 1/1/0
- **My comp-off (employee Jose Reyes)** (`#/compoff`, fresh): To take 1.5 days, Lapsed 1 day; rows 17 June Islamic New Year 8.5 h 1 day Lapsed; 25 August Prophet's Birthday 0.5 days Take soon, take by 23 November; 10 October Rest day 1 day To take, take by 8 January 2027
- **Add work on a rest day or holiday** (`#/compoff`, fresh): Form with person list, date worked, first punch in, last punch out, 'How long a day can be taken'

### Deduction basis (`dedbasis`): partly, fresh
_One filled row, rest empty text._

**Screens that break the rule:**
- `#/dedbasis`: Four of five groups say 'No one has this kind of deduction in the October 2026 run.' (fines, advances, corrections, other) (rule 1); 'No version saved yet' ; a figure 'Change in net pay AED 0.00'

**Best features to film:**
- **Loan instalment under the policy** (`#/dedbasis`, fresh): Loan instalments: Ayesha Siddiqui today AED 4,950.00, under the policy AED 4,950.00, change AED 0.00 (Loan repayment LN-2041); net of these people AED 4,950.00 both ways (ties to deductions ledger)

### Missing documents (`docgaps`): partly, prep
_Needs the suggested-list click. Note: the rule asks UAE nationals for a residence visa (14 missing), a wording oddity._

**Screens that break the rule:**
- `#/docgaps`: Fresh: 'No rules yet, so nothing is flagged.' '0 documents missing', 'No requirement is waived', 'No reminder sent yet.' Rule 1.
- `#/docgaps/mine`: Employee view: 'Nothing is missing on your file.' (0). Rule 1.

**Best features to film:**
- **Missing documents after the suggested rules (prep: #/docgaps/rules, 'Start from a suggested list')** (`#/docgaps`, prep): Passport everyone in scope 30 / hold 30 / missing 0; Residence visa everyone 30 / hold 16 / missing 14; '14 documents missing'; rows 'Aisha Al Marri Residence visa Asked since 27 October 2026' with Remind and Waive
- **Rules by requirement** (`#/docgaps`, prep): Passport, Residence visa, Emirates ID, Employment contract, Photo, each with In scope / Hold it / Waived / Missing counts

### Documents read (document AI) (`docread`): partly, prep
_Page shell is fine; the draft only appears after picking a sample (no button text 'Try a sample' matched in my probe; use 'Choose a sample'). Not run to the end._

**Screens that break the rule:**
- `#/docread`: Fresh: 'Drafts (0) Nothing here / No drafts yet'. Rule 1.

**Best features to film:**
- **Sample document reader** (`#/docread`, prep): Choose a sample: 'Garage repair: brakes', 'Invoice with a wrong total', 'IT supplier: four monitors', 'PRO fee invoice: visa renewals', 'Fine notice', 'Residence visa copy'; reading fills a draft (draft content not captured)

### Documents (`docs`): partly, fresh
_Film the employee view or scroll past the four Expired rows._

**Screens that break the rule:**
- `#/doc`: Tabs All 334 but Identity 111 + Pay 83 + Letters and signed 94 + Company 24 = 312. Rule 4.
- `#/doc`: First rows are 'Expired' (Passport Maria Santos 6 October 2026, Medical insurance card Rafiq Hossain 15 October 2026, Labour card Nimal Perera 18 October 2026). Rule 3 risk if filmed at the top of the list.
- `#/people/files/documents`: Only 4 papers on file for 4 people (Jose Reyes, Majid Al Ketbi, Youssef Adel, Hessa Al Mheiri); looks thin.

**Best features to film:**
- **Document register** (`#/doc`, fresh): '334 in the list'; Trade licence Zarqan Demo Bank 30 November 2026 Valid; Group medical policy 31 December 2026 Valid; Establishment card 23 January 2027 Valid; numbers masked (DEMO-P-****53)
- **Employee own documents (Jose Reyes)** (`#/doc`, fresh): '25 in the list. 309 more exist and are not shown to you.' Residence visa 8 November 2026 Ends soon; Payslip, October 2026 On file; 4+4+9+8 = 25 ties
- **Ends-soon documents** (`#/doc`, fresh): Residence visa Jose Reyes 8 November 2026 Ends soon; Labour card Lina Khoury 14 November 2026; Emirates ID Majid Al Ketbi 21 November 2026

### Emiratisation and pension (`emirati`): partly, fresh
_Headcount screen is strong; pension is not._

**Screens that break the rule:**
- `#/people/papers/pension`: Every one of 14 UAE nationals reads 'Not computed' (fund to be confirmed). No figure to film; rule 1 in spirit.
- `#/people/papers/emiratisation`: Page itself is clean: its warning 'Headcount only (Not confirmed yet). No target, rate, status or fine is worked out.'

**Best features to film:**
- **Emiratisation headcount** (`#/people/papers/emiratisation`, fresh): 'UAE nationals, active 14 of 30'; United Arab Emirates 14, India 4, Egypt 2, Lebanon 2, Philippines 2, Bangladesh 1, UK 1, Jordan 1, Kenya 1, Sri Lanka 1, Pakistan 1, Total 30 (ties)
- **Emiratisation in recruiting reports** (`#/people/recruiting/reports`, fresh): 'UAE nationals 14 of 30, 46.7%'; 'The bank's target 45%, which is 14 people at today's headcount'; 'Short of it 0 UAE nationals'
- **Pension register** (`#/people/papers/pension`, fresh): '30 in the list': UAE nationals 14, Others 16; Aisha Al Marri, Fatima Al Ketbi ... 'Not computed'

### Expense policy (`exppolicy`): partly, fresh
_Weak module: the only filled screen may not tie with the expenses list. Check Aisha's AED 425.00 claim before filming._

**Screens that break the rule:**
- `#/exppolicy/setup`: 'No version saved yet. No limits are set.' (rule 1)
- `#/exppolicy/breaches`: 'No claim breaks the policy.' (rule 1); same on #/exppolicy/mine (employee)
- `#/exppolicy/reports`: October report shows 1 claim, AED 1,180.00 (Rashid Al Falasi) while #/pay-run/expenses lists 2 October claims (Aisha Al Marri AED 425.00 15 October, Rashid Al Falasi AED 1,180.00) (rule 4 risk); 'Breaches 0'

**Best features to film:**
- **Expense report** (`#/exppolicy/reports`, fresh): '2026-10, as of 2026-10-27': Claimed AED 1,180.00; by person/category/cost centre tabs; Rashid Al Falasi 1 claim

### Pay settings and red flags (`hrflags`): partly, prep
_Settings only; no figures. Wording ties to the two bank-detail fixes in the story._

**Screens that break the rule:**
- `#/paypolicy`: 'No version saved yet. The defaults apply: hold, no cut-off day, and no pay effect from flags.' Rule 1; 'Today an entry goes into November's payroll.'

**Best features to film:**
- **Pay settings form** (`#/paypolicy`, fresh): Hold / Pay manually / Pay next month for a person with no payment account; 'Count an unjustified absence as unpaid'; cut-off day 1-28; 'Pension and DEWS' block
- **Payroll policy defaults** (`#/pterms`, fresh): 'In force on 27 October 2026': overtime below 0 minutes, rounding Nearest, accounts 'UAE accounts', policy 'hold'

### Labour rules (statutory reminders) (`labourrules`): partly, fresh
_Film notice, leavers, reference; scroll past the passed reminders on Hire._

**Screens that break the rule:**
- `#/labourrules/hire`: Past-dated reminders: Nimal Perera 'Reminder date: 19 August 2026 The date has passed' (permit ends 18 October 2026), Jose Reyes 9 September, Lina Khoury 15 September, Omar Farouk 14 October, all 'The date has passed'. Rule 3.
- `#/labourrules/exit`: 'Not computed. Reason: no official text gives a number of days'. Rule 1 in spirit.
- `#/labourrules/reference`: 'Short of 85% by AED 0.00', 'What we do not compute' list; fine but dry.

**Best features to film:**
- **Notice and leave calculator** (`#/labourrules/notice`, fresh): Pick a person; 'Notice starts 28 October 2026, Notice days 60, Last working day 26 December 2026, Final dues due by 9 January 2027'
- **Leaver dues date** (`#/labourrules/exit`, fresh): James Whitfield, ends 15 October 2026, 'all dues are due within 14 days ... by 29 October 2026'; visa grace 30 days then AED 50.00 a day
- **Wage Protection test** (`#/labourrules/reference`, fresh): Held out of the file AED 25,300.00, Paid share 97.29%, Reaches 85% Yes, Least amount that reaches 85% AED 793,671.30 (908,430.94 / 933,730.94 = 97.29% ties); after the story the held amount changes
- **Late-wage ladder** (`#/labourrules/reference`, fresh): Day 1 after the due date, 2 November 2026: monitoring ... Day 21, 22 November 2026: executive instrument
- **Upcoming hire reminders** (`#/labourrules/hire`, fresh): Grace Wanjiru permit renewal window reminder 11 November 2026 'Ahead'; Kavya Iyer application due 4 December 2026; Rafiq Hossain 2 January 2027

### Leave salary advance (`leaveadv`): partly, prep
_Fills only after an employee asks; prep is a 20-second form. Does not change headline figures._

**Screens that break the rule:**
- `#/leaveadv`: 'No leave salary advance has been asked for yet.' (rule 1) in fresh and story, for HR and employee; setting 'Most to ask for, AED (0 for no limit) AED 0.00' (rule 2)

**Best features to film:**
- **Employee asks for an advance** (`#/leaveadv`, prep): As Employee (Jose Reyes): 'Your limit now is AED 8,000.00', up to 100 percent of one month's basic, asked 14 days before, recovered over up to 3 months; first day away 10 November 2026; after 'Send for sign-off' LA-0001 AED 3,000.00 over 2 months, first instalment November 2026, 'Not a payroll'
- **HR list after the ask** (`#/leaveadv`, prep): LA-0001 Jose Reyes 10 November 2026, 'Waiting for HR (you)', AED 3,000.00, chain 'HR checks, Finance checks, the General Manager signs off'

### Loan requests (`loanask`): partly, prep
_Form screen is good; the request list fills only after a submit (not walked past the form)._

**Screens that break the rule:**
- `#/loanask`: 'No loan has been asked for from the portal yet.' (rule 1); limits show 'Fixed most, AED (0 is off) AED 0.00' (rule 2)

**Best features to film:**
- **Employee loan form** (`#/loanask`, fresh): As Employee: 'Your accrued gratuity today: AED 66,465.75', 'Up to 50 percent of your accrued gratuity', 'Your limit now is AED 33,232.87', repaid over at most 12 months, first instalment November 2026

### Letter library and mail merge (`mailmerge`): partly, prep
_Library is strong; batches screen needs a made batch (not run)._

**Screens that break the rule:**
- `#/mailmerge`: 'You have no templates yet. Use a sample to start.' Rule 1 on the Your templates panel.
- `#/mailmerge/batches`: 'No batch yet.' (whole screen). Rule 1.

**Best features to film:**
- **Library samples** (`#/mailmerge`, fresh): Offer of employment, Change of job title, Pay change notice, Written warning, Salary certificate, Experience certificate, Welcome letter, Proof of employment, each 'Signed by HR manager / General manager', 'Sample wording, check with your lawyer.'
- **Live letter preview (prep: click 'Use this sample' on Offer of employment)** (`#/mailmerge`, prep): 'ZARQAN DEMO BANK, Human resources and payroll, 27 October 2026, Dear Jose, ... position of Payments officer in Operations, reporting to Arjun Menon'; 'Every field is filled for this person.'
- **Request templates to copy** (`#/mailmerge`, fresh): Salary certificate, Proof of employment, Bank letter ... 'Copy as a merge template'

### Mid-month salary change (`midmonth`): partly, prep
_Needs a change entered with a date inside October; shows nothing otherwise._

**Screens that break the rule:**
- `#/midmonth`: 'No salary change is dated inside this month.' and 'No version saved yet: a change is a flag only.' (rule 1)

**Best features to film:**
- **Enter a salary change** (`#/midmonth`, prep): Policy choice 'Flag only' / 'Pro-rate by days' and a form with the 31 people; fills only after HR enters a change (not walked)

### Part-day leave (`partleave`): partly, prep
_Needs a three-step walk (employee asks, manager signs, HR books) to fill the queues; the 29.5 figure should be checked first._

**Screens that break the rule:**
- `#/partleave/mine`: 'No part-day request yet.' and form text 'About 29.5 days of annual leave would be left' against 22½ days left on #/time-off. Rules 1 and 4.
- `#/partleave/signoff`: 'Nothing waits for your sign off.' Rule 1.
- `#/partleave/book`: 'Nothing waits to be booked.' Rule 1.
- `#/partleave/setup`: 'No version saved yet. The company defaults apply.'

**Best features to film:**
- **Ask for part of a day** (`#/partleave/mine`, fresh): First half / Second half / From and to times; '4h off this day (0.5 of a standard day of 8h)'; 'Would take 0.5 days of annual leave'
- **Settings** (`#/partleave/setup`, fresh): Shortest request 30/60/90/120 minutes; allow from and to times

### Part-time workers (`parttime`): partly, prep
_Prep: save a full-time week, then record hours for someone._

**Screens that break the rule:**
- `#/parttime`: 'No full-time week set: previews cannot be worked out yet.' and every row 'Full-time (no hours set)'. Rule 1.
- `#/parttime/probation`: Probation ends all in the past (7 April 2026, 13 October 2023, ...) with 'No flag'; only Kavya Iyer is live. Mild rule 3.

**Best features to film:**
- **Probation check table** (`#/parttime/probation`, fresh): Kavya Iyer joined 5 October 2026, probation ends 4 April 2027, 6 months, 'No flag'; Ayesha Siddiqui 8 October 2025 to 7 April 2026; source DL 33 Art 9
- **Part-time list** (`#/parttime`, fresh): 30 people by department with 'Open' links; set the full-time week to get leave and gratuity previews (prep)

### Pay (shared lists and setup) (`pay`): partly, fresh
_Shared section pay-run; the lists are filmable fresh. Skip bonus, gm list, prior pay and sandbox (empty until used). Traffic fines (Aisha Al Marri AED 600, Jose Reyes AED 400, 'To decide') and expense claims (AED 425 / 1,180) are also fine._

**Screens that break the rule:**
- `#/pay-run/gm`: 'No pay request waits for a decision.' and 'No note has been sent.' (rule 1: empty screen)
- `#/pay-run/bonus`: 'No bonus run yet. Prepare the Q3 performance bonus.' (rule 1)
- `#/pay-run/groups`: Lower block 'Changes / Nothing here / No changes yet.' (rule 1); same block on #/pay-run/elements
- `#/pay-run/commission`: 'Not prepared HR has not prepared them yet.' beside five filled rows; Omar Farouk shows 74% and AED 0.00 to pay (rule 1/2)
- `#/pay-run/more/prior`: Both rows say 'None entered' / 'No record' (rule 1)
- `#/pay-run/more/sandbox`: 'None saved yet.' under Draft plans, 'Pick a change to start.' (rule 1)
- `#/pay-run/more/exit`: Thin: one row, James Whitfield '2 to check' (looks empty on film)
- `#/pay-run/loans`: Ayesha Siddiqui instalment AED 6,000.00 but the deductions ledger takes AED 4,950.00 in October (explained by deduction limits, not on screen; rule 4 risk); Arjun Menon balance AED 0.00 (Repaid, legitimate)

**Best features to film:**
- **Final settlements: James Whitfield** (`#/pay-run/settlements`, fresh): 1 in the list: James Whitfield, last day 15 October, pay by 29 October, 'Gratuity and leave pay so far' AED 191,702.27, status 'To send'
- **Off-cycle payments** (`#/pay-run/off-cycle`, fresh): 4 in the list: James Whitfield final settlement AED 191,702.27 (pay by 29 October); Rafiq Hossain advance ADV-1007 AED 3,000.00; Nimal Perera July correction AED 558.07; Rafiq Hossain September correction AED 128.91; 2 outside the run, 2 in the November 2026 run
- **Pay corrections** (`#/pay-run/corrections`, fresh): 2 corrections owed in November 2026: Nimal Perera July AED 558.07, Rafiq Hossain September AED 128.91 (ties to off-cycle and gate)
- **Salary revisions with back pay** (`#/pay-run/revisions`, fresh): Omar Farouk from 1 September new basic AED 29,000.00, back pay AED 1,000.00 'In the October 2026 run'; Hessa Al Mheiri from 1 July AED 20,500.00 'In pay'
- **Loans and advances** (`#/pay-run/loans`, fresh): 3 loans: Ayesha Siddiqui LN-2041 balance AED 19,050.00 Repaying; Arjun Menon LN-1880 Repaid; Rafiq Hossain ADV-1007 AED 3,000.00 'Starts in November'
- **Deductions ledger** (`#/pay-run/deductions`, fresh): 4 rows: Ayesha Siddiqui LN-2041 October AED 4,950.00; Arjun Menon LN-1880 June, July, August AED 1,500.00 each (ties to the review page deductions AED 4,950.00)
- **Salary hold list** (`#/pay-run/gate/holds`, fresh): 31 of 31 people with October net (Khalid Al Nuaimi AED 97,250.00 ...); Priya Nair AED 25,300.00 flagged 'No IBAN yet'
- **Pay groups** (`#/pay-run/groups`, fresh): Head office, monthly 23 people + Branches, monthly 8 people = 31, payday 'Last working day'

### Salary history and bank records (`payhist`): partly, prep
_Past dates are history, not due items. Import itself not completed._

**Screens that break the rule:**
- `#/payhist`: 'No salary history has been imported yet.' (rule 1) until the presenter clicks 'Fill a sample file' then 'Check the file'
- `#/payhist/banks`: '31 people: 0 with a SWIFT code, 31 without, 0 to look at.' and every row 'Not set' (rules 1 and 2)

**Best features to film:**
- **Salary history preview** (`#/payhist`, prep): Click 'Fill a sample file', 'Check the file': '9 rows read: 9 ready, 0 with problems.' Khalid Al Nuaimi 19 April 2018 AED 56,313.00, 1 January 2024 AED 61,613.00 (+5,300.00), 1 January 2025 AED 66,250.00 (+4,637.00); Sara Haddad 9,750.00 current
- **Bank records by last four digits** (`#/payhist/banks`, fresh): 31 people with account '•••• 0001' ...; Priya Nair 'No account on record' (fresh) (SWIFT column all 'Not set')

### Pay run (`payrun`): partly, story
_Best module for the reel. Core story screens are clean. Bank channel and recon are the weak ends. Pays-on date 30 Oct (after demo day) is fine._

**Screens that break the rule:**
- `#/pay-run/recon`: 'Waiting for the bank statement ... The bank statement for October 2026 has not been loaded.' and 'The salary file is not marked as paid yet.' in both fresh and story (rule 1). Needs prep: Issue now, record where it went, mark as paid, then Load and match (not walked)
- `#/pay-run/run-corrections`: 'No correction has been prepared for this run.' (rule 1)
- `#/pay-run/review`: Fresh: 'Agreed for the November 2026 run ... Nothing yet.' empty block (rule 1); heading 'People who cannot be paid in the file (2)' says Juma Al Zaabi is held out, yet the file/advice list contains Juma (AE64 ... 072, a typo IBAN) and sign-off says only 1 person held (rule 4, fresh only)
- `#/pay-run/(Sign-off tab)`: Story: 'Held back 0 people have no valid payment account AED 0.00' (rule 2 optics, legitimate)
- `#/pay-run/check`: Both states: '6 checks are not reviewed yet.' beside 'Checked' and 'The run is already checked.' (rule 4, headline contradicts)
- `#/pay-run/gate/what-if`: Fresh and story: every 'With the change' column reads 'No change' / 'October net pay does not change' until a figure is typed

**Best features to film:**
- **Review October pay** (`#/pay-run/review`, fresh): Net AED 933,730.94 (AED 19,669.06 less than September), gross AED 938,680.94, deductions AED 4,950.00, 31 people; two stops (Priya Nair AED 25,300.00 no account, Juma Al Zaabi AED 19,050.00 IBAN typo); changes: James Whitfield -22,141.93, Kavya Iyer 5,787.10, Omar Farouk +2,000.00, Maria Santos -1,180.64, Vikram Rao +566.41
- **Sign off October pay** (`#/pay-run/(Sign-off tab)`, fresh): Goes to the file, 30 people AED 908,430.94; net AED 933,730.94, held back AED 25,300.00; checks '3 of 5 clear'; Fatima Al Ketbi prepared 09:30, Karim Saade checked 09:38, waiting for Khalid Al Nuaimi
- **Signed off run** (`#/pay-run/(Sign-off tab)`, story): 'Signed off', goes to the file 31 people AED 933,730.94, held back 0; 'Sign-off recorded Khalid Al Nuaimi, General manager, 27 October 2026 at 09:42'; checks '4 of 5 clear'
- **Salary file** (`#/pay-run/pay`, story): 31 people, Zarqan Demo Bank, dated 27 October 2026, AED 933,730.94, file 9900000000031261027093000.txt, 63 lines (31 salary, 31 allowance, 1 control), 'Held out Nobody', 'No problems found in the file.'
- **Salary file with problems (before fixes)** (`#/pay-run/pay`, fresh): 30 people AED 908,430.94, 61 lines, 'Held out 1 person', 'Needs a fix: Bank account number has a typo, Juma Al Zaabi's IBAN does not add up'
- **Past runs** (`#/pay-run/runs`, fresh): 5 runs: October 2026 31 people gross 938,680.94 net 933,730.94 (-19,669.06); September 953,400.00 (+1,458.33); August 951,941.67; July 951,568.49; June 950,483.33; deltas tie
- **Checks before pay** (`#/pay-run/gate`, story): 6 checks, 'Every check passes. October can go to the General manager.' All 31 IBANs pass; 4 not paid in full; fresh shows 'Stop: 2 without a usable payment account'
- **Salary file list** (`#/pay-run/gate/advice`, fresh): 30 people in the salary file AED 908,430.94 (31 and AED 933,730.94 after the fixes), IBAN, amount, value date 27 October 2026 per person

### People (`people`): partly, fresh
_Shared section: film positions, cost centres, hiring budget, leavers, pipeline, overview; skip expiring/compliance/gov-letters/pension/PRO/postings. Goals 87 against performance 85 is a minor tie check._

**Screens that break the rule:**
- `#/people/papers/expiring`: Expired rows with action buttons: Maria Santos Passport '6 October · Expired 21 days ago', Rafiq Hossain Medical insurance 15 October, Nimal Perera Labour card 18 October, vehicle registration 15 October, each with 'Start renewal'. Rule 3. Same on #/people/verify/expiry and #/doc.
- `#/people/papers/compliance`: '9 documents expire within 30 days' against #/people/papers/expiring tiles 'Expired 4, 30 days 8'. Rule 4.
- `#/people/papers/gov-letters`: '24 October · Overdue by 3 days' (Labour ministry inspection notice) and '27 October · Due today'. Rule 3.
- `#/people/recruiting`: 'Scorecard due from Grace Wanjiru, due 26 October 2026' (past); '10 Candidates in the pipeline' against '8 candidates in process' on #/people/moves/board; Relationship manager '5 in the pipeline' against vacancies '4'. Rules 3 and 4.
- `#/people/papers/pro`: 'Nothing is with the PRO.' Rule 1.
- `#/people/papers/pension`: 14 rows of 'Not computed'.
- `#/people/moves/referrals`: 'Marked payable AED 0.00' beside Outstanding AED 13,740.00 (zero by design until someone clicks Mark payable).
- `#/people/recruiting/postings`: Both postings 'Draft, Not posted yet.'
- `#/people/talent/skills`: 13,000 characters of grid, many '– Not tracked for this person' cells; hard to film.

**Best features to film:**
- **Everyone** (`#/people`, fresh): 31 people; All 31, Needs action 7, Joining 0, Leavers 1; Aisha Al Marri Grade 7A Manager Corporate banking; Ayesha Siddiqui 'Needs attention'
- **Positions and seats** (`#/people/team/positions`, fresh): '34 in the list', Filled 30, Vacant 3, On hold 1; Relationship manager 'Was James Whitfield, Vacant since 16 Oct 2026, AED 27,000.00 to 29,000.00'; Faisal Chaudhry joins on 16 Nov 2026
- **Cost centres tie to the pay run** (`#/people/team/cost-centres`, fresh): 'All together AED 938,680.94'; 9 centres CC-100 to CC-180 (111,900.00 + 145,356.46 + 203,708.07 + 92,250.00 + 105,900.00 + 53,550.00 + 75,400.00 + 72,250.00 + 78,366.41 = 938,680.94)
- **Hiring budget** (`#/people/hiring/budget`, fresh): First-year budget AED 1,395,284.67; Committed AED 340,659.67; Offered AED 759,600.00; Left AED 295,025.00 (rows' Left 0+16,800+4,025+4,200+270,000 = 295,025 ties)
- **Leaver checklist** (`#/people/moves/leavers`, fresh): James Whitfield, Relationship manager, 15 Oct 2026, 'AED 191,702.27', 8 of 11 done
- **Candidates pipeline** (`#/people/moves/board`, fresh): '13 in the list'; Layla Barakat Interview on 29 Oct 2026; Daniel Okafor Offer 'Waiting for an answer by 29 Oct 2026'; Faisal Chaudhry 'Joins on 16 Nov 2026'
- **Goals and KPIs** (`#/people/growth/goals`, fresh): '87 in the list', Department 27, Individual 60, At risk 28; 'New savings accounts opened 426 of 600 accounts At risk'; plus #/people/growth/performance 'Goals at risk 28 of 85' (87 v 85, check)
- **People overview and Annual review** (`#/people/team/overview`, fresh): '31 on the October payroll, 30 active on 27 October (1 left on 15 October)'; People working today 30, Open seats 4; #/people/growth/appraisals '19 of 29 self reviews in, 9 manager reviews'

### Terms, categories and payroll defaults (`peopleterms`): partly, prep
_Report and people screens fill only after categories are assigned (prep)._

**Screens that break the rule:**
- `#/pterms/people`: 'No category yet' under all 30 names. Rule 1.
- `#/pterms/report`: Permanent 0 people, Fixed-term 0, Part-time 0, Intern 0, Contingent 0, 'No category yet 30 people', 'Counted in the headcount reports shown here: 0 of 30'. Rule 2.
- `#/pterms`: 'No version saved yet: these are the starting values.'

**Best features to film:**
- **People and their terms** (`#/pterms/people`, fresh): Aisha Al Marri 'Probation to 13 October 2023 · 8 h a day · Not a shift worker'; Kavya Iyer 'Probation to 4 April 2027'
- **Payroll policy defaults** (`#/pterms`, fresh): 'In force on 27 October 2026', overtime rounding Nearest, accounts must be UAE accounts, policy hold

### Resignation (`resign`): partly, prep
_Fills once a resignation is sent; the notice-period sentence is filmable now._

**Screens that break the rule:**
- `#/resign`: 'No resignations to show. Anyone on the staff list can send one.' for HR and employee. Rule 1.

**Best features to film:**
- **Resign form with notice rule (employee Jose Reyes)** (`#/resign`, fresh): 'Arjun Menon signs off first, then Fatima Al Ketbi accepts. Your last working day follows your notice period: 30 days, ending 26 November 2026.'
- **End employment list** (`#/people/moves/end`, fresh): '1 in the list' James Whitfield, last working day 15 October, 'On record'

### Start a pay run (request key) (`runkey`): partly, prep
_Thin single-action page; the two lines in the empty area are the only content._

**Screens that break the rule:**
- `#/runkey`: 'Runs started here ... No run started from this page yet.' and 'Repeats absorbed so far: 0' (rule 1/2) until the presenter clicks 'Start the November 2026 run'; not walked after the click

**Best features to film:**
- **Idempotent run start** (`#/runkey`, fresh): Pay month October 2026 / November 2026, 'Request key: mubinflow-demo:2026-11:0', button 'Start the November 2026 run', note that pressing twice gives one run

### Selective payments (`selpay`): partly, prep
_Needs a split saved for one person to fill; not walked. Skip unless prepped._

**Screens that break the rule:**
- `#/selpay`: 'Held for later AED 0.00', 'Carried into the next run AED 0.00', 'No pay is split. Choose a person above to pay part now.', 'Nothing is carried yet.' (rules 1 and 2); 'No version saved yet' (fresh and story)

**Best features to film:**
- **Payment file pays** (`#/selpay`, fresh): 'The payment file pays AED 908,430.94' (AED 933,730.94 after the story) from a 30-person file; person picker of 30 names

### Shifts and rosters (`shifts`): partly, fresh
_Film roster, schedules and branch pay; avoid Shifts tiles with AED 0.00 and Reports._

**Screens that break the rule:**
- `#/time-off/shifts`: Tiles '0 coverage gaps this week, 0 hours over the most wanted, 0 checks to look at, AED 0.00 extra pay if published as it is'. Rule 2.
- `#/time-off/shifts/reports`: Overtime planned 'AED 0.00 / 0 / 0' for all three branches; labour cost Head office AED 790,472.21 and Al Ain AED 73,089.37 against branch pay Head office AED 793,324.48 and Al Ain AED 70,237.10 (totals both 938,680.94, but branch figures differ). Rule 4.
- `#/time-off/shifts/pay`: Head office Net AED 793,324.48 equals its Gross; 'Cut-off for changes Thu 22 October' is in the past.
- `#/time-off/plan`: '1 flag' on both weeks with no text read.

**Best features to film:**
- **Rosters, two weeks** (`#/time-off/roster`, fresh): '9 - 22 November', 9 - 15 November Published, 16 - 22 November Draft; Khalid Al Nuaimi H Head office day 08:00 to 17:00; legend H, B, I (IT upgrade window 22:00 to 00:00), L, N
- **Schedules, today column** (`#/time-off/schedules`, fresh): '26 October - 1 November', Tue 27 today '30 on shift', Sat/Sun '0 on shift'; Day 08:00-17:00, Late 11:00-20:00, Night 22:00-06:00
- **Branch pay calendar** (`#/time-off/shifts/pay`, fresh): Branch managers sign off Tue 27 October: Khalidiya 'Signed off by Mariam Al Suwaidi', Head office and Al Ain Waiting; General manager signs off Wed 28 October; Payday Fri 30 October
- **Pay by branch ties** (`#/time-off/shifts/pay`, fresh): Gross Head office 793,324.48 (23 people) + Khalidiya 75,119.36 (4) + Al Ain 70,237.10 (4) = Company 938,680.94 (31); nets 793,324.48 + 70,169.36 + 70,237.10 = 933,730.94
- **Roster planning** (`#/time-off/plan`, fresh): 9 - 15 November Published, 30 people; 16 - 22 November Draft, 29 people, 5 leave days, 'Publish week'

### Staffing minimums (`staffing`): partly, prep
_Empty until a minimum is added; result not verified._

**Screens that break the rule:**
- `#/staffing`: 'No day in October 2026 is below a minimum.' Rule 1.
- `#/staffing/setup`: 'No minimum yet.' and 'Nothing saved yet.' Rule 1.

**Best features to film:**
- **Add a minimum** (`#/staffing/setup`, prep): Department and role pickers (21 roles), 'Minimum at work', 'Save version'; result not run

### Suspension (`suspension`): partly, prep
_Needs HR then General manager action._

**Screens that break the rule:**
- `#/suspension`: 'Waiting for the General manager / In force / History: Nothing here yet.' Rule 1 x3.
- `#/suspension/settings`: 'Version 0, No change to pay (the client has not chosen)'.

**Best features to film:**
- **Open a suspension, GM signs off** (`#/suspension`, prep): HR opens a suspension for a person, General manager signs off, status becomes 'Suspended' (from e2e; not run here)
- **Pay policy** (`#/suspension/settings`, fresh): Full pay / Half pay / Unpaid / Hold pay for review; 'Days in a month for a day's rate'

### Attendance and time (`time`): partly, fresh
_Shared section (time-off). Film today, register, against, overtime, corrections, wfh; avoid tasks (overdue pay run) and compare today vs attendance counts first._

**Screens that break the rule:**
- `#/time-off/today vs #/time-off/attendance`: '28 of 30 in', Present 26, Late 2, Absent 1, Not in yet 1, Jose Reyes 'Not in yet' on one screen; '29 of 30 in', Jose Reyes 'In 08:03' on the other. Rule 4.
- `#/time-off/tasks and #/time-off/team-today`: 'Sign off the October pay run, Khalid Al Nuaimi, Overdue, 1 day overdue, 26 October' stays overdue after the story signs off pay. Rules 3 and 4.
- `#/time-off/team-today`: 'Out today and tomorrow: Today: No one. Tomorrow: No one.' Rule 1 on that panel.
- `#/time-off/more/comp-off`: Disagrees with #/compoff (see compoff).
- `#/time-off/clock-log`: 'No clock events yet today.'
- `#/time-off/more/kiosk`: 'Nobody has logged attendance at a kiosk yet.'

**Best features to film:**
- **Attendance today with exceptions** (`#/time-off/today`, fresh): '27 October. 28 of 30 in'; Late: Omar Farouk in at 08:34, 34 minutes after shift start; Late: Youssef Adel 08:21; Absent: Nimal Perera; Missing punch badge; Overtime Rafiq Hossain 60 minutes
- **Register for October** (`#/time-off/register`, fresh): '31 in the list'; Khalid Al Nuaimi 19 of 19, 152 h; Maria Santos 16 of 19, 3 days unpaid absence; Jose Reyes 158 h overtime 6 h; Vikram Rao 154 h 30 min, 2 h 30 min
- **Attendance against shifts** (`#/time-off/against`, fresh): 'Late arrivals this month 5'; Saeed Al Mazrouei 5 October (38 min), 13 October (25 min), 21 October (47 min); Omar Farouk 27 October (34 min) (3+1+1 = 5 ties)
- **Overtime to decide** (`#/time-off/overtime`, fresh): Rafiq Hossain 26 October 1 h 30 min AED 64.45; 27 October 1 h AED 42.97; 'Decline' / 'Accept'
- **Attendance corrections** (`#/time-off/more/corrections`, fresh): '8 in the list'; Maria Santos 12 October 'Absent, unpaid. No punches' AED 266.67; Omar Farouk 27 October late AED 966.67
- **Work from home** (`#/time-off/more/wfh`, fresh): 'People over their limit 6' (Hessa Al Mheiri, Youssef Adel, Karim Saade, Juma Al Zaabi, Fatima Al Ketbi, Grace Wanjiru each 'Over by 2')
- **Punches to match** (`#/time-off/punches`, fresh): DEMO-BADGE-0042 27 October 07:58 Al Ain branch reader 'This badge is not assigned to anyone'; DEMO-BADGE-0020 26 October 17:04
- **Team today** (`#/time-off/team-today`, fresh): 'Attendance 93%', Headcount 30, Open positions 2; '28 in, 2 late, 1 absent'

### Time off and leave (`timeoff`): partly, fresh
_Shared section (time-off) split by label: leave side. Film requests, balances, liability, encashment._

**Screens that break the rule:**
- `#/time-off`: Request list includes past bookings shown 'Booked': Ayesha Siddiqui 29 - 31 October 2025, Vikram Rao 20 - 21 October 2025, James Whitfield 6 - 10 April, Maria Santos unpaid 12 - 14 October. Rule 3 (soft: history, not future).
- `#/time-off/balances`: Kavya Iyer 'Annual left 0 days' (joined 5 October).
- `#/absence/balances`: Annual 'Left 30' against 22½ days on #/time-off/balances. Rule 4.
- `#/time-off/more/leave-for`: 'Nothing recorded yet.' Rule 1.
- `#/time-off/more/cover`: November calendar shows only Rafiq Hossain 16 - 20 'Leave, waiting'; thin.

**Best features to film:**
- **Leave requests** (`#/time-off`, fresh): Noora Al Shamsi Annual leave 21 - 31 December 9 days 'Waiting for Hamdan Al Dhaheri'; Rafiq Hossain 16 - 20 November 5 days 'Waiting for Arjun Menon'; Emily Carter 2 - 4 November Declined
- **Leave balances** (`#/time-off/balances`, fresh): '30 in the list'; 22½ days left for most; Noora Al Shamsi 13½; Rafiq Hossain 17½; Maria Santos unpaid 3 days; 'Under 5 days left 1'
- **Leave liability** (`#/time-off/more/liability`, fresh): 'Owed in unused leave AED 452,750.00' at 27 October 2026; Khalid Al Nuaimi 22.5 days x AED 2,208.33 = AED 49,687.50; rows add to 452,750.00
- **Leave encashment** (`#/time-off/more/encash`, fresh): Moza Al Kaabi 5 days AED 875.00 Waiting for HR; Nimal Perera 3 days AED 575.00 Waiting for the General manager
- **Leave grants** (`#/time-off/more/grants`, fresh): Omar Farouk 1 day signed off by Khalid Al Nuaimi 6 Oct 2026; Arjun Menon 2 days 14 Sep 2026
- **Minimum on shift (cover)** (`#/time-off/more/cover`, fresh): 'November 2026' calendar, cover priced as 8 hours of overtime per missing seat

### Warnings (`warnings`): partly, prep
_Ties with attendance (Saeed 3 lates, Maria 3 absences). Needs the rules prep._

**Screens that break the rule:**
- `#/warnings`: Fresh: 'All rules are off.' and 'No case yet.' Rule 1.

**Best features to film:**
- **Suggested warnings after rules are turned on (prep: #/warnings/settings, tick three rules, 'Save rules and wording')** (`#/warnings`, prep): 'late arrival On: 3 within 30 days'; Maria Santos 'absence without a justification: 3 events, next step written caution, last 14 October 2026'; Saeed Al Mazrouei 'late arrival: 3 events ... last 21 October 2026'
- **Disciplinary records** (`#/people/papers/warnings`, fresh): '5 in the list', Drafts 1: 'First written warning, Saeed Al Mazrouei, Late on 3 days in October (5 October, 13 October, 21 October)'

### Work-from-home agent (`wfhagent`): partly, prep
_Privacy-explainer screens are filmable; evidence needs the employee to agree first._

**Screens that break the rule:**
- `#/wfh-agent/people`: 'No one has decided yet.' under Who has agreed; Rule 1.
- `#/wfh-agent/me`: 'You have not decided yet.' and 'No samples yet.' Rule 1.

**Best features to film:**
- **What the agent never captures** (`#/wfh-agent/people`, fresh): 'No screenshots or screen video. No keystrokes. No page contents. No window titles. No web addresses. No camera or microphone.'
- **Employee agrees, agent runs (prep)** (`#/wfh-agent/me`, prep): Agree / Decline buttons, demo agent sends simulated minutes into 'Evidence per day' (not run)

### Absences and leave entitlements (`absence`): no, fresh
_Empty by design until leave or absence is recorded; only the entitlement table is filmable._

**Screens that break the rule:**
- `#/absence`: Unexplained absence today (0); Proof awaited (0); Leave records (0) 'Nothing recorded yet.' Breaks rule 1 on every panel.
- `#/absence/bradford`: 'The Bradford score is switched off, so no score is shown anywhere.' Rule 1.
- `#/absence/balances`: Annual leave 'Used 0 / Left 30' (rule pack, not the person) while #/time-off/balances says 22½ days left; rule 4 mismatch. Footer 'No company values yet: the law's apply.'

**Best features to film:**
- **Leave entitlements rule pack** (`#/absence/balances`, fresh): Annual leave 30 days full pay; Sick 15 full / 30 half / 45 unpaid (90 a year); Maternity 45/15/45; Parental 5; Bereavement 5; Study 10; Hajj 'No entitlement found', each with source 'Law'

### Attendance in pay (`attpay`): no, fresh
_Settings page, no data rows._

**Screens that break the rule:**
- `#/attpay`: 'No version saved yet: both are flags only.' and 'No day below or above the standard in the counted days.' (rule 1)

**Best features to film:**
- **Policy choice** (`#/attpay`, fresh): Two policy choices: 'Flag only' or 'Deduct the minutes short' / 'Pay as overtime'; 'This run counts attendance from 1 Oct to 31 Oct'

### Clock and attendance capture (`clock`): no, fresh
_Shell/feeder: the clock card on Home feeds the time pages; its own log screen is empty. Nearest filmable screen is #/time-off/attendance._

**Screens that break the rule:**
- `#/time-off/clock-log`: 'No clock events yet today.' while #/time-off/attendance lists 29 punches today; rule 1 and rule 4. Capture setting reads 'Off'.

**Best features to film:**
- **Attendance today (feeder view of the clock)** (`#/time-off/attendance`, fresh): '29 of 30 in, 27 October', Khalid Al Nuaimi In 07:56 Out 16:56 Head office reader; Omar Farouk Late 08:34 'Phone, inside the office area'; Nimal Perera 'Not recorded'

### Attendance devices (`devices`): no, fresh
_IT-only screen, empty until a device is registered (prep would fill it; not verified)._

**Screens that break the rule:**
- `#/devices`: 'No device is registered yet. Register one, or import punches to see them here.' and 'Punches to match: 0' while HR sees 2 punches to match at #/time-off/punches. Rules 1 and 4.

### Settlement document (`exitdocs`): no, fresh
_Shell/feeder: the document comes from a leaver's settlement. Nearest filmable screen is #/people/moves/leavers._

**Screens that break the rule:**
- `#/exitdoc`: 'Not issued yet / Nothing here / No settlement document has been issued for you.' Rule 1.

**Best features to film:**
- **Leaver settlement figure (nearest screen)** (`#/people/moves/leavers`, fresh): James Whitfield, Relationship manager, last day 15 Oct 2026, 'Gratuity and leave pay so far AED 191,702.27', checklist 8 of 11 done

### Other payments (`otherpay`): no, fresh
_Empty until an Other payment is made; not walked after creating one._

**Screens that break the rule:**
- `#/otherpay`: 'Nothing waiting', 'No Other payment has been made yet.', '0 bonus runs made here', '0 requests made here' (rules 1 and 2)

**Best features to film:**
- **Explainer of other payment types** (`#/otherpay`, fresh): Lists Bonus, Commission, Leaver settlement, Leave salary in advance as 'Not a payroll' (no figures)

### Pension (GPSSA and DEWS) (`pension`): no, fresh
_Feeder: adds one state slice, no screen of its own. Turn on Compute pension in Pay settings to fill it; not walked._

**Screens that break the rule:**
- `#/reports/pension-contributions`: 'Compute pension is off, so no pension is worked out and no figure is shown.' (rule 1)
- `#/people/papers/pension`: 30 rows all 'Not computed' (14 UAE nationals, 16 others) (rule 1/2)

**Best features to film:**
- **Pension cohort list** (`#/people/papers/pension`, fresh): 30 in the list, UAE nationals 14, others 16, Abu Dhabi fund note; every Pension cell 'Not computed'

### Regulated roles (`regulated-roles`): no, fresh
_Module is off by default; switching it on in Setup is prep and was not verified._

**Screens that break the rule:**
- `#/regulated-roles/register`: 'Regulated roles is not on for your company. HR switches modules on in Setup.' (all 3 routes). Rule 1.

### Return from leave (`resume`): no, fresh
_Nobody is on 14+ day leave in the seed._

**Screens that break the rule:**
- `#/resume`: 'No one is on long leave or back from it.' Rule 1.


## CRM and Sales

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| commissions | Agent and broker commission | `#/commissions/statements`, `#/commissions/clawbacks`, `#/commissions/settings` ... | **partly** | prep |
| crm | CRM and sales | `#/crm`, `#/crm/leads`, `#/crm/contacts` ... | **partly** | fresh |
| marketing (RC2 branch) | Marketing | `#/marketing`, `#/marketing/campaigns`, `#/marketing/audiences` ... | **partly** | fresh |
| pos (RC2 branch) | Point of sale | `#/pos`, `#/pos/till`, `#/pos/sales` ... | **partly** | prep |
| sales | Sales invoicing | `#/sales`, `#/sales/customers`, `#/sales/quotes` ... | **partly** | fresh |

### Agent and broker commission (`commissions`): partly, prep
_Not part of the Zarqan bank demo: filmable only on the separate insurance tenant (URL ?tenant=najma, e.g. /?tenant=najma#/commissions/report), which is a different company from the bank story. Insurance wording, not bank._

**Screens that break the rule:**
- `#/commissions/statements`: On the standard Zarqan Demo Bank all four routes show only 'Agent and broker commission is not on for your company / HR switches modules on in Setup. Nothing here has been deleted.' (198 characters; rule 1). Same for clawbacks, settings and report, fresh and after the story.
- `#/commissions/settings`: Even on the insurance tenant 'Changes: Nothing here / No changes yet.' (rule 1); skip this page.
- `#/commissions/statements`: On the insurance tenant the banner reads 'Not prepared ... HR has not prepared them yet.'; carried-forward 'AED 1,170.00' for Hessa Kareem with AED 0.00 recorded as owed looks odd. The prepared state was not checked.

**Best features to film:**
- **Commission statements by agent and broker** (`#/commissions/statements`, prep): Open with ?tenant=najma (insurance company, 'Najma'). October 2026, 7 payees: Rashid Mansoori 18,400.00 less 592.00 given back = 17,808.00; Tariq Zaabi 21,920.00 less 1,500.00 = 20,420.00; Gulf Shield Brokers 107,000.00 less 1,860.00 = 105,140.00; Falcon Cover Brokerage 42,900.00; Sahara Risk Partners 64,000.00; commissions add to 270,330.00.
- **Cancelled policies (clawbacks)** (`#/commissions/clawbacks`, prep): ?tenant=najma. 5 policies: POL-10412 cancelled 9 October 2026 day 21 Inside, AED 592.00; POL-10977 day 48, 1,500.00; POL-11120 day 33, 1,860.00; POL-11288 day 12, 1,470.00; POL-11003 day 94 Outside, None. Window 60 days. 'Not a payroll' tag.
- **Commission report by line of business** (`#/commissions/report`, prep): ?tenant=najma. October 2026: Motor premium 1,185,000.00 commission 94,800.00; Medical 1,092,000.00 / 65,520.00; Property 798,000.00 / 95,760.00; Travel 95,000.00 / 14,250.00; Total premium 3,170,000.00, commission 270,330.00, given back 5,422.00. Ties to statements and clawbacks.

### CRM and sales (`crm`): partly, fresh
_Fully seeded, unchanged by the standard story. Avoid #/crm/nudges, the Won column, Q-S03 and the Reports index page. Detail routes such as #/crm/quotes/q-s01 are 'not found' (ids differ); open records by clicking._

**Screens that break the rule:**
- `#/crm/nudges`: Two empty blocks: 'Follow-up tasks made by the rule: Nothing here / The rule has made no task yet.' and 'Demo channel messages: Nothing here / No message has been logged yet.' (rule 1). Also 'Nudge due ... Sent on 14 October 2026 ... Next nudge 17 October 2026' is a past date shown as due (rule 3). Same on the Follow-ups tile of #/crm.
- `#/crm/quotes`: Q-S03 'Noor Dental: practice card ... Valid until 30 November 2025' (Accepted) is dated a year before the demo day (rule 3).
- `#/crm/pipeline`: Won column: 'Noor Dental: practice card ... Close by 10 November 2025' and 'Falcon Crest: staff savings plan ... Close by 12 December 2025' are past-dated (rule 3). Film the Board's open columns, not Won.
- `#/crm/activities`: 'Collect the updated salary letter ... Due 22 October 2026 Overdue' (rule 3, shown as overdue, deliberate but a past-dated item); also reads 'salary letter' on a bank-products desk.
- `#/crm/reports`: Index page is only five link cards (396 characters, no figures); film the sub-reports instead.

**Best features to film:**
- **Pipeline board with forecast** (`#/crm/pipeline`, fresh): Open value AED 579,000.00, Weighted forecast AED 380,550.00; stages New 1 (AED 8,000.00, 10%), Contacted 1 (6,000.00, 25%), Meeting 2 (195,000.00, 45%, weighted 87,750.00), Application 1 (120,000.00, 65%, weighted 78,000.00), Under review 1 (250,000.00, 85%, weighted 212,500.00). Weighted parts add to 380,550.00; values add to 579,000.00.
- **Forecast report** (`#/crm/reports/forecast`, fresh): As of 27 October 2026; Weighted forecast AED 380,550.00; Total 6 opportunities, AED 579,000.00; ties to the board and the overview.
- **CRM overview tiles** (`#/crm`, fresh): Open pipeline AED 579,000.00 (6 open opportunities), Weighted forecast AED 380,550.00, Leads 2, Quotations waiting for sign-off 1, Renewals due 1, Follow-ups due 1; template 'Bank products desk'. Tiles tie to the lists.
- **Leads by status** (`#/crm/leads`, fresh): All 8: New 1, Working 1, Qualified 1, Disqualified 1, Converted 4; Marsa Fresh Foods LLC, Noor Dental Clinic LLC, Dune Logistics FZ-LLC, Falcon Crest Contracting LLC, Palm Court Salon (26 October 2026), Sandstone Interiors, Hamdan Auto Spares.
- **Renewals due** (`#/crm/renewals`, fresh): Noor Dental: practice card due 10 November 2026, '14 days to go', reminder 11 October 2026; Falcon Crest: staff savings plan due 12 December 2026, '46 days to go'; counts 2 Open, 0 Overdue, 1 due in 30 days. Days check against 27 Oct.
- **Win rate by owner** (`#/crm/reports/win-rate`, fresh): Win rate 66.7%, average days to win 37; James Whitfield 1 won 100.0%, Omar Farouk 1 won 100.0%, Aisha Al Marri 0 won 1 lost 0.0%; Total won 2, lost 1, open 6.
- **Quotation list with sign-off** (`#/crm/quotes`, fresh): Q-S01 Marsa Fresh Foods working-capital facility AED 63,000.00 Sent (valid until 11 November 2026); Q-S02 Noor Dental savings deposit AED 78,750.00 Waiting for sign-off (valid until 25 November 2026). Skip Q-S03 (2025 date).
- **Contacts and companies** (`#/crm/contacts`, fresh): Hassan Al Rumaithi, Finance director, Marsa Fresh Foods LLC; Dr Salma Al Neyadi, Owner, Noor Dental Clinic LLC; Tariq Mansoor, Dune Logistics; Reem Al Blooshi, Falcon Crest; Omar Haddad, Saffron Bay Restaurants LLC; each with example e-mail and +971 phone.

### Marketing (`marketing`): partly, fresh
_No payroll story needed; independent of the story. Staff tie to the demo (Rashid Al Falasi, Omar Farouk) and contacts to CRM (Hassan Al Rumaithi, Dr Salma Al Neyadi, Tariq Mansoor, lead names also appear in #/crm/leads). All dates before 27 Oct 2026 are history, upcoming items are 2 Nov, 12 Nov, 3 Dec (demo day respected). Weak spots are the Leads figures, and the Performance connections wall._

**Screens that break the rule:**
- `#/marketing`: Rule 1/2: tile 'Need attention 0 / Declined drafts to fix' plus 'Campaigns that need attention: No declined drafts.'; funnel 'Converted 0'.
- `#/marketing/leads`: Rule 4: headline 'Captured 5' (and by-campaign captured 2+2+0+1+0=5) but the Captures table lists 9 people; 'Business account welcome' shows Captured 2 while the Forms page shows 'Business account enquiry' 3 captures and the table has 3 rows (Mina, Khalid, Reem). Funnel 'Converted 0' while Reem Al Blooshi's CRM column says 'Converted'. 'Clicked 97' here vs 'Tracked link clicks 137' on the overview and 41+96 on Links.
- `#/marketing/leads`: Rule 3: 2 captures (Rashid Al Mazrouei 19 Oct, Layla Haddad 18 Oct) are attributed to 'SME banking morning invitation', which is only 'Scheduled for 2 November 2026' (not sent); AED 800.00 spend entered against it. Table also has 'Company cards: short reminder' and 'Savings account tips' rows of AED 0.00 / 'Not computed' (rule 2).
- `#/marketing/audiences`: Rule 2: segments 'Qualified leads' and 'New website leads' each show 1 person but reached 0 by e-mail and 0 by message. Consent tile 'Consent 10' = 8 people with e-mail consent + 2 message consents, while the register lists 10 people.
- `#/marketing/performance`: Rule 1: 7 of 10 connection cards read 'Not connected / Never connected' (Facebook, X, TikTok, Snapchat, YouTube, AI readiness check ...). Calendar shows a Facebook content line 'Posted' 20 Oct though Facebook is 'Not connected'. Social weekly table has a row 'Week starting 27 October 2026' (full-week reach 12932, 9 posts) counted on the demo day itself (rule 3).
- `#/marketing/campaigns`: Rule 1: footer 'No scheduled campaign is due on 27 October 2026, so there is nothing to run. Nothing was sent.'
- `#/marketing/events`: Rule 4: past event 'Branch open day' shows Registered 0, Attended 2 while Leads lists 3 captures from it (Hala Nasser, Sami Karimi, Noura Siddiqui).
- `#/marketing/calendar`: Rule 1: October month (opens on the demo month) is empty from 21 Oct onward and on 'Today' 27 Oct; film the List view or November instead.

**Best features to film:**
- **Campaign list with states** (`#/marketing/campaigns`, fresh): 'Showing 5 of 5 campaigns': Savings account tips (Draft), Company cards: short reminder (Waiting for sign-off), SME banking morning invitation (Scheduled for 2 November 2026), LinkedIn: SME webinar teaser (Sent 16 Oct), Business account welcome (Sent 12 Oct); owner Rashid Al Falasi. Overview tiles tie: Waiting 1, Scheduled 1, Sent 2.
- **Sent campaign results and delivery log** (`#/marketing/campaigns/camp-s1`, fresh): Delivered 4, Skipped 1 (Opted out), Opened 3, Clicked 1, open rate 75%, click rate 25%; log Layla Haddad, Rashid Al Mazrouei, Noura Siddiqui, Sami Karimi, Hind Al Ketbi (skipped); spend AED 1,200.00; signed off by Omar Farouk on 8 October 2026.
- **Campaign preview in English and Arabic with sign-off** (`#/marketing/campaigns/camp-s2`, fresh): SME banking morning invitation, scheduled 2 November 2026, 'Signed off by Omar Farouk on 23 October 2026', bilingual preview 'Hello Amira...', total spend AED 800.00, cost per lead AED 400.00.
- **Events with seats and registrations** (`#/marketing/events`, fresh): SME banking morning, 12 November 2026 10:00, capacity 40, registered 2, state Open for registration; Cards and cash flow 3 December 2026 (Draft). Detail #/marketing/events/evt-s1: 'Seats left: 38 of 40', Layla Haddad (Oasis Trading LLC) and Rashid Al Mazrouei (Horizon Fitness) registered.
- **Tracked links with UTM** (`#/marketing/links`, fresh): Welcome e-mail button 41 clicks, LinkedIn teaser link 96 clicks (total 137 matches overview), built addresses with utm_source/medium/campaign.
- **Audiences, consent register and opt-outs** (`#/marketing/audiences`, fresh): All CRM contacts 6 (4 by e-mail, 2 by message), Our own subscribers 5 (4 reachable); register lines with dates (Hind Al Ketbi opted out 14 October 2026, Amna Al Suwaidi opted out 1 October 2026).
- **Cost per lead by campaign** (`#/marketing/leads`, fresh): Spend AED 4,400.00, cost per lead AED 880.00 (4,400/5); Business account welcome AED 1,200.00 / AED 600.00, LinkedIn teaser AED 2,400.00 / AED 2,400.00; reach 5404 = 4 delivered + 5400 social. Film the top funnel and by-campaign table only.
- **Social performance, week by week** (`#/marketing/performance/social`, fresh): Instagram + LinkedIn: total reach 95021, engagements 4926, rate 5.2%, follower growth 18.9%, best post 'LinkedIn: Business account walk-through', best hour 13:00; weekly rows add up to 95021 and 4926.

### Point of sale (`pos`): partly, prep
_prep: open a shift at #/pos/till (type 5 in the AED 100 box, click Open the shift), add toner + mouse, Card for the full amount, Complete the sale. Fresh state is empty for the till, shifts and overview. Shift close posts a journal and the trial balance (Inventory/COGS AED 310.00 appeared after the sale); not checked after close._

**Screens that break the rule:**
- `#/pos`: Rule 1/2 fresh: 'Today's sales AED 0.00 / 0 receipts today', 'Shift No shift open', 'Saved on this till 0', 'Discounts waiting 0', 'Discount sign-offs: No one has asked for a discount above their limit.' (the last two stay empty even after a sale).
- `#/pos/till`: Rule 1 fresh: till shows 'Open a shift to start selling' and cash float count with every denomination at 'Counted AED 0.00'.
- `#/pos/shifts`: Fresh: only closed SH-T1-0001 (28 Sept, variance −AED 5.00) plus the open-shift form with all counts at AED 0.00.
- `#/pos/sales`: Rule 3 minor: all 5 seeded receipts T1-0001..0005 are dated 28 September 2026 (a month before the demo day), so nothing is 'today' until the presenter sells.
- `#/pos/setup`: Discount limit table (Manager, HR manager, General manager) shows blank cells in the page text; check visually before filming. Overview after a sale says '1 receipts today'.

**Best features to film:**
- **Till basket and card payment** (`#/pos/till`, prep): After opening a shift (count 5 x AED 100 float) and adding Printer toner, black + Wireless mouse: Subtotal AED 465.00, VAT AED 23.25, Total AED 488.25; pay with 'Card for the full amount' (Demo terminal).
- **Demo receipt** (`#/pos/till`, prep): 'Sale T1-0006 is complete.' Receipt T1-0006, cashier Fatima Al Ketbi, date 27 October 2026, VAT breakdown SR net AED 465.00 / VAT AED 23.25, 'Accepted by the demo terminal, DEMO-0004', Download receipt PDF.
- **Overview takings after a sale** (`#/pos`, prep): Today's sales AED 488.25, shift SH-T1-0002 'Open since 27 October 2026'.
- **Receipt list** (`#/pos/sales`, fresh): T1-0005 AED 104.25, T1-0004 AED 280.09, T1-0003 AED 99.98, T1-0002 AED 660.45, T1-0001 AED 67.73 (cashier Juma Al Zaabi, 28 Sept); after prep T1-0006 AED 488.25 dated 27 October 2026 on top.
- **Price list with stock link** (`#/pos/products`, fresh): Full catalogue with SKU and barcode (Printer toner, black TON-K1, A4 copy paper PAP-A4, Wireless mouse ...), SR/ZR VAT codes, 'Takes from stock item'.
- **Return against a receipt** (`#/pos/returns`, fresh): 'Returns made': RF-T1-0001 of T1-0002, 28 September 2026, AED 441.00; find a receipt by number or barcode (needs open shift to refund).
- **VAT rule source** (`#/pos/setup`, fresh): VAT 5% with rule pack ae-vat, FTA VAT Returns User Guide V4.0, read only.

### Sales invoicing (`sales`): partly, fresh
_Fully seeded; unchanged by the story. Only two customers owe money, so the receivables story is small but ties. Past-dated invoices are the weak point; film aging first._

**Screens that break the rule:**
- `#/sales`: Overview tiles 'Quotes sent 0' and 'Waiting for your sign-off 0' read as empty counters (rule 2, mild).
- `#/sales/invoices`: INV-0002 Sahra Hospitality 'Dated 25 August 2026, due 24 September 2026 ... Issued' and INV-0003 'due 29 September 2026 ... Part-paid' are shown with due dates before 27 Oct without an overdue label on this list (rule 3). The aged receivables screen does bucket them (31 to 60 days, 1 to 30 days).
- `#/sales/customers`: Al Manara Logistics LLC and Qamar Retail Trading both show '0 open invoice(s) AED 0.00' (legitimately paid or none, but two zero rows).
- `#/sales/receipts`: RC-0002 cheque dated 28 September 2026 'Not yet on the statement' is a month old (rule 3, mild).
- `#/ledger/trial`: After the story the trial balance lists only payroll accounts (1110, 2110, 5010 to 5040), with no receivables, sales or inventory account although sales says 'the ledger reads the issued invoices'. Not checked further; possible rule 4 cross-screen gap.

**Best features to film:**
- **Aged receivables** (`#/sales/aging`, fresh): As at 27 October 2026; Owed by customers AED 32,375.00 = Sahra Hospitality Group 14,175.00 (31 to 60 days) + Bayt Al Hikma Schools 18,200.00 (1 to 30 days); column totals tie.
- **Sales invoice list** (`#/sales/invoices`, fresh): INV-0001 Al Manara Logistics LLC 13,125.00 Paid; INV-0002 Sahra Hospitality Group 14,175.00 Issued; INV-0003 Bayt Al Hikma Schools 28,200.00 Part-paid; INV-0004 Al Manara 7,350.00 Void; filter chips All/Draft/Waiting/Issued/Part-paid/Paid/Void.
- **Customers with what each owes** (`#/sales/customers`, fresh): Sahra Hospitality Group 30 days, TRN 1004 5678 9100 003, 1 open invoice AED 14,175.00; Bayt Al Hikma Schools 14 days, 1 open AED 18,200.00; 14,175 + 18,200 = 32,375 as on aging.
- **Customer receipts against the statement** (`#/sales/receipts`, fresh): RC-0001 5 September 2026 Transfer ALM-55021 AED 13,125.00 On the statement; RC-0002 CHQ-004417 AED 10,000.00 Not yet on the statement. 28,200 - 10,000 = 18,200 on aging.
- **Quotes** (`#/sales/quotes`, fresh): QT-0001 Al Manara Logistics LLC 4 August 2026 Accepted AED 13,125.00 (equals INV-0001); QT-0002 Qamar Retail Trading Declined AED 8,400.00.


## Purchase and Inventory

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| manufacturing (RC2 branch) | Manufacturing | `#/mfg`, `#/mfg/parts`, `#/mfg/boms` ... | **partly** | prep |
| purchase | Purchase | `#/purchase`, `#/purchase/requisitions`, `#/purchase/rfq` ... | **partly** | prep |
| stock | Stock | `#/stock`, `#/stock/items`, `#/stock/movements` ... | **partly** | fresh |

### Manufacturing (`manufacturing`): partly, prep
_Own demo workshop data, not tied to Stock or Purchase; film parts/BOM/routings/orders fresh, run the plan for MRP; avoid costing MO-0001 and the capacity grid. Not checked: after-story state (the story does not touch this module)._

**Screens that break the rule:**
- `#/mfg/mrp`: Rule 1 fresh: 'The plan has not been run yet.', 'No planned orders. Run the plan.', 'No requests kept here.' Fixed by one click on 'Run the plan' (then 'No shortages found.' and two planned orders with future dates).
- `#/mfg/capacity`: Rule 1/2 fresh: every cell of the 14-day load table is 0% (Closed on Fri/Sat) and 'Minutes beyond 0' for SAW, ASM, FIN; the 'Simple finite schedule' list is empty because no order is released. Releasing MO-0002 fills one row (ASM Assembly 27 Oct, 265 minutes beyond) but the load grid still shows 0% on every day.
- `#/mfg`: Rule 2 fresh: 'Planned orders waiting 0' and 'Shortages 0'. After 'Run the plan' they read 2 and 0; after releasing MO-0002 first then running, shortages read 2 and the planned orders say 'Late: the start day has already passed' with 'Short by 6 on 27 October 2026' (rule 3 look).
- `#/mfg/costing`: Rule 4: MO-0001 (5 desks, Done, built 14 October 2026) shows Standard (good units) AED 1,650.00, Actual AED 0.00, Variance AED 18.50, Work in progress AED 0.00, and 'All work in progress: AED 0.00'. Actual 0.00 with a variance of 18.50 does not tie; order page 'Costlier than standard by AED 18.50' with Material 1,500.00 / 0.00 / 8.00 and Labour and overhead 150.00 / 0.00 / 10.50. Also 1,650.00 for 5 desks is 330.00 each against DSK-140 standard AED 340.21 on the Parts and Costing tables (5 x 340.21 = 1,701.05).
- `#/mfg/orders`: Rule 1 (minor): tabs Released (0) and In progress (0) empty until an order is released; MO-0001 'Good 5' history order due 14 October 2026 is marked Done (acceptable); drafts due 20 and 25 November 2026 are future.
- `(whole module)`: Demo tie: none. The 10 parts (TMB-OAK ...) are not Stock items (Stock shows 5 items, value AED 12,120.00) and 'Finished goods at standard AED 3,277.42' is separate; open buy 'TMB-OAK 100 units, 3 December 2026, PO-DEMO-1' is not in Purchase ('Nothing has been raised yet'); subcontractor 'Gulf Coating Works (demo)' is not a supplier. Demo-day dates are respected (MRP 'Run the plan as at 27 October 2026', demand 10, 16, 28 December 2026). Overview note says it never moves the headline pay or books figures.

**Best features to film:**
- **Overview with OEE** (`#/mfg`, fresh): Parts 10, Open orders 2, Finished goods at standard AED 3,277.42 (8 x 340.21 + 2 x 277.87), OEE SAW Cutting 71% (availability 92%, performance 80%, quality 97%), ASM Assembly 73%, FIN Finishing 78%, 'Log a shift' form. Skip the two zero tiles.
- **Parts with stock and standard cost** (`#/mfg/parts`, fresh): Ten parts, e.g. TMB-OAK Oak board 2 m 120 on hand AED 45.00, SCR-M6 400 on hand 3.50, TOP-OAK Desk top 4 on hand 151.20, DSK-140 Desk, oak, 140 cm 8 on hand 340.21, SHL-80 Shelf unit 2 on hand 277.87; Bought / Sub-assembly / Finished kinds.
- **Bill of materials explode with cost** (`#/mfg/boms/part-s9`, fresh): DSK-140 version 1 Active (TOP-OAK 1, LEG-SET 1, SCR-M6 2); 'Explode' for 10 units: TMB-OAK 21 AED 945.00, VNH-CL 10 AED 220.00, LEG-STL 40 AED 1,120.00, PAD-FT 10 AED 60.00, SCR-M6 30 AED 105.00; levels 1 and 2.
- **Routings and work centres** (`#/mfg/routings`, fresh): TOP-OAK 2 steps, LEG-SET 3 steps 1 subcontract, DSK-140 1 step, SHL-80 2 steps; work centres SAW Cutting 480 minutes a day AED 60.00 per hour, ASM Assembly AED 70.00, FIN Finishing AED 66.00.
- **Production orders and release** (`#/mfg/orders`, fresh): All (3): MO-0003 Shelf unit 6 units due 25 November 2026 Draft, MO-0002 Desk 10 units due 20 November 2026 Draft, MO-0001 Desk 5 units due 14 October 2026 Done. Opening MO-0002 and clicking 'Release' gives 'Order released; material held.' with reserved quantities (TOP-OAK 10, LEG-SET 10, SCR-M6 20) and a step 'Assemble desk 265 minutes To do'.
- **Run the material plan** (`#/mfg/mrp`, prep): One click on 'Run the plan' (as at 27 October 2026, 60 days): demand DSK-140 12 units 10 December 2026 and 20 units 28 December 2026, SHL-80 8 units 16 December 2026; 'No shortages found.'; planned orders LEG-SET Make 5 (start 12 November 2026, needed 16 November 2026) and TOP-OAK Make 10 (start 13 November 2026), each with 'Raise draft order'. Do not release MO-0002 before this or it shows 'Late' and shortages.
- **Standard cost table** (`#/mfg/costing`, fresh): Standard cost of each part: TOP-OAK 151.20, LEG-SET 149.34, DSK-140 340.21, SHL-80 277.87 plus bought parts 45.00 / 39.00 / 28.00 / 3.50 / 22.00 / 6.00. Film the table, crop out the MO-0001 line.

### Purchase (`purchase`): partly, prep
_Empty on a fresh load. Prep (verified on the 4311 build): run the e2e walk apps/web/e2e/purchase.spec.ts, about 30 seconds, as Team manager, HR, General manager: REQ-0001..0003, sign-offs, RFQ with two suppliers, award, PO-0001 signed and sent, two receipts (6 + 4), two bills. All dates land on 27 Oct 2026 and the figures tie. Presenter must do this off camera, or film it as the story._

**Screens that break the rule:**
- `#/purchase/requisitions`: Fresh: '0 shown / Nothing here / No requisition yet. Raise one to start a purchase.' (rule 1). Identical empty states on #/purchase/rfq ('No request for quotes yet.'), #/purchase/orders ('No purchase orders yet.'), #/purchase/receipts ('No goods have been received yet.'), #/purchase/bills ('No supplier's bill has been entered yet.').
- `#/purchase/commitments`: Fresh: 'Open commitment AED 0.00', 'Total 0 orders ... 0 overdue', 'No order is signed off or sent yet, so nothing is committed.' (rules 1 and 2). #/purchase/performance: 'No supplier has an order yet.'
- `#/purchase`: Fresh overview: 'Nothing has been raised yet. Start with a requisition.', all tiles 0, Open commitment AED 0.00. After prep, tiles 'Requisitions waiting for you 0', 'Orders waiting for you 0', 'Overdue deliveries 0' remain zero (fine, but not the best frame).
- `#/purchase/performance`: After prep: one supplier row, 'Price difference 0.0%, Difference in money AED 0.00' even though bill PI-0001 was entered 'Price above the order' (does not match); the exception does not show here.

**Best features to film:**
- **Supplier quote comparison and award** (`#/purchase/rfq/rfq-1`, prep): After the prep chain: RFQ-0001 Office chairs; Desert Rose Stationery Trading 640.00 vs Gulf Peak Technology Trading LLC 600.00 per Desk chair; Total before VAT 6,400.00 vs 6,000.00; Rank 2 / 1; '(best)'; Less than the dearest 400.00; 'Awarded to Gulf Peak ... by Fatima Al Ketbi on 27 October 2026'; valid until 30 November 2026.
- **Purchase order with sign-off route** (`#/purchase/orders/po-1`, prep): PO-0001 v1, Sent, 'All received, partly billed', Gulf Peak; 10 Desk chair at 600.00 = Net 6,000.00, VAT 300.00, Total 6,300.00; Department head signed off by Arjun Menon, General manager by Khalid Al Nuaimi, both 27 October 2026; delivery 20 December 2026; Download PDF.
- **Requisition list with states** (`#/purchase/requisitions`, prep): 3 shown: REQ-0003 Office chairs AED 6,500.00 Ordered; REQ-0002 Whiteboard markers 300.00 Signed off; REQ-0001 Printer paper 1,200.00 Waiting for sign-off; needed by 20 December 2026.
- **Commitments and open orders** (`#/purchase/commitments`, prep): As of 27 October 2026; PO-0001 Ordered 6,000.00, Received 6,000.00, Billed 3,600.00, Open 2,400.00, Received not billed 2,400.00; Promised 20 December 2026 'Not overdue'; Total 1 order, 0 overdue. Open commitment 2,400.00 ties to the overview.
- **Goods received in two parts** (`#/purchase/receipts`, prep): GRN-0002 and GRN-0001 against PO-0001 Gulf Peak, 27 October 2026, delivery notes DN-502 and DN-501 (4 + 6 chairs); order shows Received 10.
- **Three-way bill matching** (`#/purchase/bills`, prep): PI-0002 GP-9002 'Handed over' (issued 27 October, due 26 November 2026, 3,780.00 in Payables as Draft); PI-0001 GP-9001 'Does not match' (Price above the order).
- **Sign-off routes and tryout** (`#/purchase/settings`, fresh): Fresh and filled: tolerance fields, sign-off ladder (Department head, Finance officer, General manager), cost centres CC-100 to CC-180, 'A net amount to try' (6000 gives Department head, General manager; 1200 gives Department head alone). Form-heavy, empty-looking inputs.

### Stock (`stock`): partly, fresh
_Seeded and unchanged by the story. Stock-in does not come from a Purchase receipt (GRN-0001/2 did not change Stock). Wording says 'purchase module is not part of this copy' on two pages, which is stale. Seeded history is dated 30 September 2026, before the demo day, as it should be._

**Screens that break the rule:**
- `#/stock/low`: 'Nothing here / Nothing is low.' and 'Reorder requests: Nothing here / No reorder requests.' (rule 1). Also says 'The purchase module is not part of this copy', which is wrong, since Purchase is present (rule 4).
- `#/stock/receipts`: Page is only 'Purchase orders are not part of this copy, so there is nothing to receive against here.' Contradicts the Purchase module even after PO-0001 exists (rules 1 and 4).
- `#/stock/transfers`: 'In transit now: 0 transfers, 0 units, worth AED 0.00' and 'Nothing here / No transfers to show.' (rules 1 and 2). Same emptiness on #/stock/reservations ('Nothing is held at the moment.'), #/stock/counts ('No counts yet.') and #/stock/variances (Gained 0 units AED 0.00, Lost 0, Net variance AED 0.00, 'No count has been closed yet.').
- `#/stock/valuation`: 'Stock the books should hold AED 0.00' and 'Balance of 1320 Inventory in the books AED 0.00' after 'Less opening balance, not in the books yet −AED 12,120.00' (rule 2, explained but zero-heavy). Top block and item table (Value of stock AED 12,120.00) are fine.
- `#/stock/locations`: SHELF-A, A-01 and WH-SITE each '0 items on hand AED 0.00' (rule 2, 3 of 4 rows). Same zero rows on #/stock/by-place.

**Best features to film:**
- **Stock overview** (`#/stock`, fresh): Items 5, Low stock 0, Movements 5, Stock value AED 12,120.00 'At cost, as at today'; weighted average cost explained.
- **Stock items with on-hand value** (`#/stock/items`, fresh): PAP-A4 A4 copy paper 60 Box AED 5,100.00; TON-K1 Printer toner 12 Each AED 3,720.00; CLN-FL Floor cleaner 120 Litre AED 780.00; CBL-C6 Cat6 cable 600 Metre AED 1,680.00; VST-HV Safety vest 35 Each AED 840.00; sums to 12,120.00.
- **Stock valuation report** (`#/stock/valuation`, fresh): As at 27 October 2026; Stock at locations AED 12,120.00; table with average costs 2.80, 6.50, 85.00, 310.00, 24.00 and values; Value of stock AED 12,120.00. Film the table, crop the books lines.
- **Movement history** (`#/stock/movements`, fresh): Five 'Stock in, opening count' lines dated 30 September 2026 (MOV-S1..S5) at WH-MAIN, e.g. +60 Box AED 5,100.00, +600 Metre AED 1,680.00; tagged 'History, before the books'; 'Record a movement' button for a live stock-in on camera.
- **Stock by location** (`#/stock/by-place`, fresh): WH-MAIN Main office store 5 items, 827 units, AED 12,120.00, reserved 0, free 827; 827 = 60+12+120+600+35. Crop the zero rows.


## Finance and Bookkeeping

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| assets | Fixed assets | `#/assets/register`, `#/assets/categories`, `#/assets/run` ... | **partly** | fresh |
| bankfeed | Bank feeds | `#/ledger/feed` | **partly** | prep |
| billing | Project billing | `#/billing`, `#/billing/drafts`, `#/billing/mine` | **partly** | fresh |
| books | Books | `#/books/statements`, `#/books/close`, `#/books/recurring` ... | **partly** | story |
| budgets | Budgets | `#/budgets/plan`, `#/budgets/actual`, `#/budgets/(Sign-off tab)` | **partly** | story |
| einvoice | E-invoicing readiness | `#/einvoice`, `#/einvoice/checks`, `#/einvoice/export` | **partly** | fresh |
| entities | Group entities | `#/entities`, `#/entities/profile`, `#/entities/rates` ... | **partly** | prep |
| gexport | Journal export | `#/ledger/export` | **partly** | story |
| ledger | Ledger | `#/ledger/journals`, `#/ledger/trial`, `#/ledger/accounts` ... | **partly** | story |
| payables | Supplier payables | `#/payables/suppliers`, `#/payables/bills`, `#/payables/payments` ... | **partly** | fresh |
| recon | Bank reconciliation | `#/pay-run/recon` | **partly** | prep |
| subscriptions (RC2 branch) | Subscriptions and recurring billing | `#/subscriptions`, `#/subscriptions/contracts`, `#/subscriptions/contracts/sub-1` ... | **partly** | prep |
| taxreturns | Tax returns (VAT and corporate tax) | `#/taxreturns/vat`, `#/taxreturns/ct` | **partly** | prep |
| accountant | Accountant workspace | `#/accountant` | **no** | prep |

### Fixed assets (`assets`): partly, fresh
_Fresh data already filled; no dependence on the story. Acquisition dates are history (2023 to 2025), fine._

**Screens that break the rule:**
- `#/assets/categories`: 'Changes so far: Nothing here, No change yet.' (rule 1) at the foot of the page.
- `#/assets/run`: Fresh: 'Not run', 'Every run: Nothing here, No run yet.' (rule 1) until HR clicks 'Run October 2026' (prep); then 'Waiting for sign-off', 'Nothing is posted yet.' A second person must sign off.

**Best features to film:**
- **Asset register** (`#/assets/register`, fresh): 4 assets: FA-0001 Laptop, general manager 7,800.00 (NBV 1,755.00); FA-0002 Laptops, finance and HR team (5) 18,455.00 (9,227.60); FA-0003 Pool car, white sedan 92,000.00 (72,373.44); FA-0004 Workstations and meeting table 24,600.00 (15,593.09). Cost AED 142,855.00, accumulated depreciation 43,905.87, NBV 98,949.13 (rows tie)
- **Fixed asset register report** (`#/assets/report`, fresh): By category: Computer equipment 26,255.00 / 15,272.40 / 10,982.60; Vehicles 92,000.00 / 19,626.56 / 72,373.44; Furniture 24,600.00 / 9,006.91 / 15,593.09; Total 142,855.00 / 43,905.87 / 98,949.13, as at 27 October 2026
- **Depreciation run October 2026** (`#/assets/run`, fresh): 4 assets, AED 2,126.46 (ties: 195.00 + 461.37 + 1,226.66 + 243.43)
- **Prepared run journal** (`#/assets/run`, prep): After Run October 2026: Dr 6130 Depreciation 2,126.46; Cr 1215 656.37, 1225 1,226.66, 1235 243.43; 'You prepared this run, so a colleague signs it off'
- **Asset categories and rules** (`#/assets/categories`, fresh): Computer equipment 36 months, 10% residual; Vehicles 60 months, 20%; Furniture and fittings 96 months, 5%; straight line, monthly

### Bank feeds (`bankfeed`): partly, prep
_Empty until the presenter clicks 'Read the feed' (not the standard story); Zarqan Demo Bank named in the copy._

**Screens that break the rule:**
- `#/ledger/feed`: Fresh and story: 'Last read: Not read yet', Lines received 0, matched 0, duplicates 0, errors 0, 'Nothing has been read yet.' (rules 1, 2); 'Live bank feed: Not connected' (rule 1) is always shown.
- `#/ledger/feed`: After 'Read the feed': lines are the October statement dated 29 to 31 October (after demo day 27 Oct) and later shown as matched (rule 3).
- `#/ledger/feed`: Figures depend on click order: feed read first gives 38 received, 30 already matched, 1 duplicate skipped (log row New 37, Skipped 1); read after loading the statement on Recon gives 'Lines already matched 0, Duplicates skipped 38', New 0 (looks like a failed read). Film feed first. Recon then says 31 of 38 matched vs 30 here.

**Best features to film:**
- **Read the demo feed (one click)** (`#/ledger/feed`, prep): Last read 27 October 2026, Lines received 38, Lines already matched 30, Duplicates skipped 1, Errors 0 (read the feed before loading the statement)
- **Reads log** (`#/ledger/feed`, prep): Row: No. 1, 27 October 2026, Fatima Al Ketbi, Demo feed, Received 38, New 37, Skipped 1, Result Read
- **Hand-off to reconciliation** (`#/pay-run/recon`, prep): After feed read, recon source line reads 'Demo feed: Payroll account, Zarqan Demo Bank: 38 lines found, loaded by Fatima Al Ketbi.'

### Project billing (`billing`): partly, fresh
_Fresh and rich, independent of the story. Nothing posts to the books._

**Screens that break the rule:**
- `#/billing`: 'Draft records 0' tile and 'Compliance health check ... 0 h AED 0.00' on hold (rule 2, minor); three of four projects read 'over budget' (329.67 of 160 h, 110.5 of 80 h, 298 of 120 h) beside 109.5 h billable.
- `#/billing/drafts`: 'Records (0): No draft records yet.' (rule 1) until 'Make draft record' is clicked; after one click: INV-D-001 AED 24,890.00 (8 h x 320.00 + 101.5 h x 220.00 = 24,890.00) and Ready to draft (3).
- `#/billing`: After one 'Sign off' of a timesheet the numbers move (Billable hours 191.5 h to 214.75 h, AED 47,810.00 to 54,203.75, Treasury process map 7,700.00 to 14,093.75); they still tie.

**Best features to film:**
- **Month totals** (`#/billing`, fresh): October 2026: Billable hours 191.5 h, Billable value AED 47,810.00, Waiting for sign-off 239.92 h (rows tie: 109.5 + 28 + 5 + 49 h; 24,890.00 + 7,700.00 + 1,500.00 + 13,720.00)
- **Projects table** (`#/billing`, fresh): Credit review pack (Gulf Harbour Trading) 109.5 h AED 24,890.00; Treasury process map 28 h 7,700.00; Payments reconciliation support (Al Noor Logistics) 5 h 1,500.00; Systems migration support 49 h 13,720.00
- **Timesheets waiting for sign-off** (`#/billing`, fresh): 7 timesheets: Aisha Al Marri 23.25 h, Jose Reyes 91.5 h, Rafiq Hossain 38.5 h, Priya Nair 42.67 h, Hessa Al Mheiri 18 h, Youssef Adel 22 h, Vikram Rao 4 h (sum 239.92 h) with Sign off buttons
- **Draft invoice records** (`#/billing/drafts`, fresh): Ready to draft (4): 24,890.00, 7,700.00, 1,500.00, 13,720.00; 'Make draft record' builds INV-D-001
- **Employee's own project hours** (`#/billing/mine`, fresh): Employee view: '91.5 h billable, 23.25 h not billable', daily rows for October 2026 on Payments reconciliation support

### Books (`books`): partly, story
_Trial balance is the only clean screen; it ties to Ledger trial balance and journal PR-0001._

**Screens that break the rule:**
- `#/books/statements`: Fresh: Debit AED 0.00, empty (rule 2). Story: Trial balance fine, but Income statement shows only expenses: 'Result for the month -AED 938,680.94'; Balance sheet 'Total assets -AED 4,950.00' and 'Liabilities, equity and result -AED 4,950.00'; Cash flow 'Cash at the end of the month AED 0.00' (rules 2, 4: negative assets and zero cash are not a story).
- `#/books/close`: 'October 2026: 0 of 8 steps done', Nov/Dec 0 of 8 (rule 2). Aug and Sep read 'Closed before these books began: nothing to tick'.
- `#/books/recurring`: 'Nothing is due.' and 'No recurring journal yet.' (rule 1).
- `#/books/import`: No data shown, only a file chooser and two demo-file buttons (rule 1, interactive only).
- `#/books/payables`: 'Foreign-currency bills: Nothing here', 'No payment has been recorded on a foreign bill.' (rule 1).
- `#/books/integrity`: Fresh/story before the click: 'Not run yet in this session.', 'Past runs: Nothing here' (rule 1). After 'Run the check now' it fills (prep).

**Best features to film:**
- **Trial balance statement** (`#/books/statements`, story): Debit = Credit AED 938,680.94; 5010 627,290.32; 5020 304,832.27; 5030 5,741.94; 5040 816.41; 2110 Cr 933,730.94; 1110 Cr 4,950.00
- **Books integrity check** (`#/books/integrity`, prep): Click 'Run the check now': 'Last run 27 October 2026: no problem found', Checks passed 8 of 8, 1 journals checked, Past runs row added
- **Income statement** (`#/books/statements`, story): Total expenses AED 938,680.94 (Salaries 627,290.32 and the other pay accounts)
- **Invoice file import demo files** (`#/books/import`, fresh): Buttons 'Demo file: supplier on file' and 'Demo file: new supplier'; XML only, 1 MB cap

### Budgets (`budgets`): partly, story
_Film only the Expenses table total after the story, crop out the headline tile._

**Screens that break the rule:**
- `#/budgets/actual`: Headline 'Variance to date +AED 3,585,319.06' does not equal the Expenses table total row '+AED 4,785,319.06' (rule 4). The headline is expenses +4,785,319.06 minus an income line of -1,200,000.00, and it is the same on both tabs.
- `#/budgets/actual`: Five cost centres show 'Actual to date AED 0.00' with 'Favourable 100.0%' (Executive office, Compliance, Finance, Human resources, Information technology) (rule 2). Fresh state: every actual is 0.00 (11 zeros) and headline +AED 4,524,000.00.
- `#/budgets/actual`: Income tab: Company budget AED 1,200,000.00, actual AED 0.00, variance -100.0% Adverse (rules 1, 2).
- `#/budgets/actual`: Actuals are only October pay (938,680.94) against a year to date budget of 5,724,000.00, so '83.6% Favourable' is not a believable story.
- `#/budgets/plan`: Budget 2026 version 1 total AED 8,308,800.00 vs #/reports/cost-budget 'Budget, year AED 11,422,800.00' for the same 2026 budget (rule 4).
- `#/budgets/(Sign-off tab)`: 'Budgets waiting for you: Nothing here' and 'Reasons waiting for you: Nothing here' (rule 1).

**Best features to film:**
- **Signed-off company budget** (`#/budgets/plan`, fresh): Budget 2026, version 1, prepared by Juma Al Zaabi, 5 January 2026, Signed off, AED 8,308,800.00
- **Against actual by cost centre (expenses)** (`#/budgets/actual`, story): Total row: Budget to date 5,724,000.00, Actual 938,680.94, Variance +4,785,319.06, 83.6% Favourable; actual column ties to the trial balance (145,356.46 + 203,708.07 + 92,250.00 + 105,900.00 + 391,466.41 = 938,680.94)
- **Retail and branches row** (`#/budgets/actual`, story): Budget 1,162,000.00, Actual 145,356.46, Variance +1,016,643.54, 87.4%
- **Company cost centre adverse** (`#/budgets/actual`, story): Budget 240,000.00, Actual 391,466.41, Variance -151,466.41, -63.1% Adverse, 3 reasons
- **Full-year forecast** (`#/budgets/actual`, story): Company total forecast AED 2,083,480.94

### E-invoicing readiness (`einvoice`): partly, fresh
_Fills on a fresh load; no dependence on the story._

**Screens that break the rule:**
- `#/einvoice`: 'Not worked out: revenue is not entered' (rule 1); 'Deadline to report to the tax authority: Not computed: no source found'.
- `#/einvoice/export`: 'What was exported: Nothing has been exported yet.' (rule 1) until a download is clicked.
- `#/einvoice/checks`: Intentional faults: SI-2026-0011 'The issue date is still to come' (a future date flagged as a fault, not a rule break). Counts do tie: 8 invoices with something to fix = 8 rows = failing counts 1+2+1+3+1.

**Best features to film:**
- **Readiness score** (`#/einvoice`, fresh): Invoices checked 16, with nothing to fix 8, with something to fix 8; Mandatory fields 15/16, TRNs 14/16, Tax lines 15/16, Numbering 13/16, Dates 15/16
- **Dates and rules** (`#/einvoice`, fresh): Appoint a service provider by (large group) 30 October 2026; start 1 January 2027; small group 31 March 2027 and 1 July 2027; threshold AED 50,000,000.00; rule pack 2026-11-26
- **Invoice checks list** (`#/einvoice/checks`, fresh): SI-2026-0005 number used twice, SI-2026-0007 gap from SI-2026-0006, SI-2026-0008 tax Stated AED 400.00 / Expected AED 500.00, SI-2026-0009 TRN not 15 digits, SI-2026-0010 TRN missing, GP-2026-0415 tax code not decided
- **Structured export** (`#/einvoice/export`, fresh): 16 invoices, invoice-export-all-2026-10-27.json, 20211 bytes, SHA-256 a75b4b71...f89f4c; Download JSON / XML, Verify a file

### Group entities (`entities`): partly, prep
_Whole module is hidden until Group view is switched on (prep click); Demo Bank is the home entity._

**Screens that break the rule:**
- `#/entities`: Fresh and story: 'Group view is off ... It is off for this company.' on every entities route (rule 1, 178 chars). Prep: #/entities/setup > 'Switch on Group view' (HR, one click).
- `#/entities`: After switch-on: Demo Bank 'Pay date 28 October 2026' while Home says 'pays on 30 Oct' (rule 4).
- `#/entities/ledger`: Empty until 'Post this month' on Group pay: 'Nothing is posted for this entity yet', Total AED 0.00 / AED 0.00 (rules 1, 2); filled only on the Digital entity after posting (GP-0022-a 20 October 2026, GP-0022-b 23 October 2026).
- `#/entities/recharges`: 'Posted recharges: No recharges posted yet.' (rule 1).
- `#/entities/profile`: Cost centre Headcount shows dashes ('BNK-OPS Operations —'); pay calendar fields blank.
- `#/entities/pay`: Other entities are 'Counted to 20 October 2026, paid on 23 October 2026' but still offer 'Post this month'. Priya Nair appears both in Digital Services and in Zarqan Demo Bank (moves list).

**Best features to film:**
- **All entities roll-up** (`#/entities`, prep): Zarqan Demo Bank 31 people AED 938,680.94; Digital Services 6, 94,411.05; Gulf Services 4, SAR 63,725.70 = AED 62,406.58 at 0.9793; Technology Services 4, INR 716,000.00 = AED 31,081.56 at 0.04341; Total 45, AED 1,126,580.13 (adds up)
- **Group pay in paid currencies** (`#/entities/pay`, prep): Tomas Keller EUR 5,400.00 at 4.3358 = AED 23,413.32 (+126.36); Oliver Grant GBP 3,900.00 at 4.8602 = 18,954.78 (-43.29); Total AED 94,411.05, realised difference +AED 102.87 (adds up)
- **Exchange rates** (`#/entities/rates`, prep): Latest per currency: USD 3.6725, EUR 4.3358, GBP 4.8602, SAR 0.9793, INR 0.04341, PKR 0.01302, PHP 0.0627, dated 23 October 2026, 'In force today'
- **Entity profile with letterhead** (`#/entities/profile`, prep): Zarqan Demo Bank, trade licence CN-1000001, WPS establishment 0000001000001, pay file 31 people AED 933,730.94 (= net pay), bilingual letterhead preview
- **Entity ledger after posting** (`#/entities/ledger`, prep): Switch to Zarqan Digital Services FZ-LLC after 'Post this month': GP-0022-a (20 October) accrued at cut-off rate, GP-0022-b (23 October) paid at pay date, 6010 Salary cost / 2310 Salaries payable pairs

### Journal export (`gexport`): partly, story
_Good tie-out scene after the story; click Download CSV once so the log row appears._

**Screens that break the rule:**
- `#/ledger/export`: Fresh: Journals 0 / empty (rule 1). Story: 'Export log: Nothing here, Nothing has been exported yet.' until the presenter clicks Download CSV (rule 1).

**Best features to film:**
- **What the file holds** (`#/ledger/export`, story): Journals 1, Records 19, Debits AED 938,680.94, Credits AED 938,680.94, 'Equal to the trial balance for these dates.'
- **Download CSV, then the Export log** (`#/ledger/export`, prep): Row: 27 October 2026, Fatima Al Ketbi, Generic journal lines, 2026-10-01 / 2026-10-31, journals-2026-10-generic.csv, 19 records, 938,680.94 / 938,680.94, SHA-256 hash 12eba8cc...
- **Two layouts** (`#/ledger/export`, story): Generic journal lines (one row per line) and Journal summary; BOM and checksum row options

### Ledger (`ledger`): partly, story
_Yes for journals, trial balance, accounts and matrix after the story; periods and expense-map should not be filmed. Fills only after sign-off. Ties across trial balance, journal, export, VAT/CT and budget actuals (938,680.94)._

**Screens that break the rule:**
- `#/ledger/trial`: Fresh state only: 'AED 0.00', 'Nothing is posted yet' (rules 1, 2). Fine after the story.
- `#/ledger/journals`: Fresh state only: 'Journals posted 0'. After the story: 1 journal, PR-0001.
- `#/ledger/periods`: Even after the story: 'What was decided: Nothing here, Nothing has been asked yet.' (rule 1) - leave this route out; the month locks list (Aug, Sep Closed; Oct, Nov, Dec Open) is fine.
- `#/ledger/expense-map`: Every VAT code reads 'Not decided' on most rows and the State is 'Starting choice' - reads as unfinished (soft rule 1); use accounts/trial/journals instead.

**Best features to film:**
- **Journal PR-0001** (`#/ledger/journals`, story): PR-0001, 27 October 2026, Pay run signed off, AED 938,680.94, Posted; 'Posted (1)'; posting-matrix rows for the next events
- **Trial balance** (`#/ledger/trial`, story): Debits equal credits AED 938,680.94; 2110 Salaries payable, pay file Cr 933,730.94 (equals net pay); 1110 Staff loans Cr 4,950.00; 5010 627,290.32; 5020 304,832.27; 5030 5,741.94; 5040 816.41
- **Chart of accounts** (`#/ledger/accounts`, fresh): 71 accounts, with type, normal side, class and what each holds (1090 Payments released, not yet cleared ... 2310 Output VAT)
- **Posting matrix** (`#/ledger/matrix`, fresh): 6 posting rules: Pay run signed off (PR), Salary file marked as paid (PF), Statement line matched (BM), Leaver settlement (final-settlement v1), Expense claim (EX), Expense claims repaid (EP), with Dr/Cr accounts
- **Month locks** (`#/ledger/periods`, fresh): August 2026 and September 2026 Closed for good; October, November, December 2026 Open
- **Gross ties to payroll** (`#/ledger/trial`, story): Total AED 938,680.94 = gross 938,680.94; 2110 credit 933,730.94 = net 933,730.94; 5010+5020+5030+5040 = 938,680.94

### Supplier payables (`payables`): partly, fresh
_Fresh data is rich and consistent; supplier IBANs read 'Sample Commercial A/B/C' not Zarqan Demo Bank._

**Screens that break the rule:**
- `#/payables/bills`: 'From documents that were read: Nothing here, No signed-off supplier invoice is waiting.' (rule 1). The scan flag PASTDATE8 is a false alarm: the two past-due bills are Paid and confirmed.
- `#/payables/statement`: Headline '1 not explained' and 'Paid, not on the statement yet: Nothing here' (rule 1); the unexplained line is 'Account charge, transfer fee 13 October 2026 AED 15.00'.
- `#/payables/payments`: 'Booked bills ready to pay' shows only CL-88107 12,600.00 (fine), no problem.

**Best features to film:**
- **Suppliers** (`#/payables/suppliers`, fresh): 5 suppliers, masked IBANs and TRNs: Gulf Peak Technology Trading LLC (2 bills), Al Noor Auto Garage LLC, Desert Rose Stationery Trading, Cloudline Software FZ-LLC, Tamkeen Training Institute (1 bill each), all Active
- **Supplier bills** (`#/payables/bills`, fresh): GP-2026-0388 3,360.00 Paid; AN-77102 1,890.00 Paid; TT-2026-221 4,725.00 Booked, due 5 November 2026; CL-88107 12,600.00 Booked, due 12 November 2026; DR-5421 997.50 Declined; GP-2026-0415 2,205.00 Draft
- **Payment batches** (`#/payables/payments`, fresh): PB-0001 2 bills 5,250.00 Paid, 'Account statement confirms' (= 3,360.00 + 1,890.00); PB-0002 1 bill 4,725.00 Signed off; CL-88107 12,600.00 ready to pay
- **Statement check** (`#/payables/statement`, fresh): PB-0001 'Matched by the batch reference, 12 October 2026', Confirmed, AED 5,250.00
- **Bills tie to the VAT return** (`#/taxreturns/vat`, fresh): Same bills: GP-2026-0388 3,200.00 + VAT 160.00 = 3,360.00; AN-77102 1,800.00 + 90.00 = 1,890.00

### Bank reconciliation (`recon`): partly, prep
_Strong visual but date-after-demo-day lines and the 75.00 gap must be fixed or cropped; needs 'Load and match' click._

**Screens that break the rule:**
- `#/pay-run/recon`: Fresh and story: 'Waiting for the bank statement', 'The salary file is not marked as paid yet' (rule 1) until HR taps 'Load and match' (prep, not the standard story).
- `#/pay-run/recon`: After load: 'Statement 31 October 2026', bank lines 29, 30, 31 October shown as 'Matched', exceptions 'since 30 October' / 'Returned, since 31 October' - all after demo day 27 Oct (rule 3).
- `#/pay-run/recon`: Headline: Payroll expected AED 1,125,858.21 minus Bank shows AED 1,057,493.21 = 68,365.00, but 'Unexplained difference AED 68,440.00' (rule 4, 75.00 apart). The five exceptions add to 68,440.00 (5 + 15,000 + 55,300 - 1,850 - 15).
- `#/pay-run/recon`: Both states: 'The salary file is not marked as paid yet' beside a matched statement. Grammar 'Settle the 1 open exceptions first'.

**Best features to film:**
- **Load and match statement** (`#/pay-run/recon`, prep): Matched 31 of 38, Exceptions 6 open of 7, Opening balance AED 4,750,000.00
- **Salary file line ties to net pay** (`#/pay-run/recon`, prep): SALARY FILE SAL-OCT26 31 CREDITS AED 933,730.94 = Salary file total AED 933,730.94 (matches net pay)
- **Leaver settlement line** (`#/pay-run/recon`, prep): FINAL SETTLEMENT JAMES WHITFIELD AED 191,702.27, Matched
- **Exceptions with one tap fixes** (`#/pay-run/recon`, prep): Noora Al Shamsi amount differs +AED 5.00; Shamma Al Zaabi credit returned +AED 15,000.00; SALARY FILE PROCESSING FEE -AED 15.00; Lina Khoury not on the statement +AED 55,300.00
- **Accept all 5 proposals** (`#/pay-run/recon`, prep): Button 'Accept all 5 proposals' takes 6 exceptions to 1; Unexplained difference AED 15,000.00
- **Learned rule** (`#/pay-run/recon`, fresh): 'Debits that say ACCOUNT MAINTENANCE FEE are bank charges', taught by Fatima Al Ketbi, 30 September, settled 1 line

### Subscriptions and recurring billing (`subscriptions`): partly, prep
_Own data, not tied to demo customers; cut the 'Due to bill'/'Next cycle' lines (1 Oct dates) and the empty revenue block. Best filmed fresh for KPIs, renewals, statements; Run billing is a good one-click action (prep: nothing but the click). Revenue booking needs a contract started in August first (not run by me)._

**Screens that break the rule:**
- `#/subscriptions`: Rule 3: 'Due to bill this month' lists SUB-0001 Desert Rose Trading and SUB-0004 Corniche Towers Owners with 'Cycle starts 1 October 2026' (AED 1,800.00 and AED 45,000.00), cycles dated before 27 Oct shown as due. After Run billing the same box reads 'No cycle is due this month.' (rule 1).
- `#/subscriptions`: Rule 4: 'Churn, last 12 months: -' with '0 lost of 0 at the start' while the list has a Cancelled contract (SUB-0005 Blue Dune Cafe).
- `#/subscriptions/contracts`: Rule 3: active SUB-0001 'Next cycle 1 October 2026', SUB-0004 'Next cycle 1 October 2026', cancelled SUB-0005 'Next cycle 1 August 2026', paused SUB-0006 'Next cycle 1 October 2026'; SUB-0003 Active shows 'Next cycle -'. All before the demo day.
- `#/subscriptions/billing`: Rule 1: bottom section 'Revenue over the term' says 'No signed-off subscription invoice yet.', 'No revenue is waiting to be booked.', 'No revenue run yet.' in the fresh state. Even after Run billing and a two-person sign-off (INV-0005 1,890.00, INV-0006 47,250.00) it still says 'No revenue is waiting to be booked.' with Booked AED 0.00 / Still deferred 1,800.00 and 45,000.00, so revenue only fills if a contract started in August is added first (the e2e's prep).
- `#/subscriptions/statements`: Rule 2: fresh state, Owed AED 0.00 for all six customers (Billed equals Received on every row). Ties (e.g. Corniche 3 x 47,250.00 = 141,750.00) but a statement page with nothing owed is dull. Owed fills (47,250.00 and 1,890.00) only after Run billing plus sign-off.
- `#/subscriptions/plans`: Rule 1 (minor): 'Your own plans: No plan of your own yet.' block on the page.
- `(whole module)`: Demo tie: none. The six customers (Desert Rose Trading, Falcon Logistics LLC, Sandstone Foods LLC, Corniche Towers Owners, Blue Dune Cafe, Oasis Pharmacy) are not in the Sales customers (Al Manara Logistics LLC, Sahra Hospitality Group, Bayt Al Hikma Schools). 'Desert Rose Trading' also clashes with the supplier 'Desert Rose Stationery Trading' in Payables. Billing's draft invoices are dated 27 October 2026 (demo day respected) but are not the sales invoices INV-0001..0004 the demo already has. Subscription bills are 'Opening history' with no invoice, so none of this touches the books headline figures.

**Best features to film:**
- **Recurring revenue headline** (`#/subscriptions`, fresh): Monthly recurring revenue AED 20,341.67 (ties: 1,800 + 2,000 + 1,541.67 + 15,000), Annual recurring revenue AED 244,100.00, Live contracts 4, Paused contracts 1, Renewals note '1 contract(s) end inside the reminder window'. Film only the KPI row, cut before the 'Due to bill' box.
- **Contract list with status filter** (`#/subscriptions/contracts`, fresh): Six contracts SUB-0001..0006 (Gold membership monthly AED 1,800.00, Business plan annual 24,000.00, Fleet motor policy annual 18,500.00, Cleaning quarterly 45,000.00, Silver membership 950.00 Cancelled, Team plan 2,400.00 Paused) with All/Active/Paused/Cancelled/Ended tabs. Hide the 'Next cycle' lines.
- **Renewals with days left** (`#/subscriptions/renewals`, fresh): 'As at 27 October 2026': SUB-0005 Blue Dune Cafe 1 Nov 2026, 5 days, Cancelled; SUB-0003 Sandstone Foods LLC 15 Nov 2026, 19 days, Active, 'Reminder'; SUB-0004 66 days; SUB-0001 125; SUB-0006 217; SUB-0002 445. Day counts tie to the demo day. Renew button page: 'Active Term ends 15 November 2026 (19 days left)'.
- **Industry plan templates** (`#/subscriptions/plans`, fresh): Four templates (Facilities contracts, Gym and club membership, Insurance policy renewals, Software service) each with plans and net amounts per cycle (read them off the screen).
- **Customer statements and one customer's statement** (`#/subscriptions/statements`, fresh): Billed/Received/Owed per customer, all ties (Corniche 141,750.00; Desert Rose 13,230.00 = 7 x 1,890.00; Falcon 25,200.00; Oasis 10,080.00; Sandstone 19,425.00; Blue Dune 8,977.50). Per-customer page has a Total row. Owed is 0.00 fresh.
- **Run billing makes draft invoices** (`#/subscriptions/billing`, prep): Click 'Run billing' on 'Cycles due on 27 October 2026': SUB-0001 net 1,800.00 VAT 90.00 total 1,890.00 and SUB-0004 net 45,000.00 VAT 2,250.00 total 47,250.00; Sales invoices then lists two 'Draft (no number yet)' dated 27 October 2026, due 26 November 2026 for those totals.
- **Sign-off then statements show what is owed** (`#/subscriptions/statements`, prep): After Run billing, HR 'Send for sign-off' and General manager 'Sign off and issue' on both drafts: INV-0005 and INV-0006 Issued; Corniche billed 189,000.00 / received 141,750.00 / owed 47,250.00; Desert Rose billed 15,120.00 / received 13,230.00 / owed 1,890.00; contract SUB-0001 Next cycle moves to 1 November 2026.

### Tax returns (VAT and corporate tax) (`taxreturns`): partly, prep
_VAT needs a 5-click prep to remove 'Not complete yet'; due date 28 October is tomorrow, correct against the demo day._

**Screens that break the rule:**
- `#/taxreturns/vat`: Fresh and story: 'Being prepared Not complete yet', 'Payable tax (Box 14) Not complete yet', 'To settle before it can be prepared (4)', Boxes 2, 6, 7 'Not entered yet', Boxes 8, 11, 12, 13, 14 'Waits for the problems above' (rule 1). Fixed by prep: click 'Claim in full' twice and 'Nothing this period' three times.
- `#/taxreturns/vat`: Before prep Box 9 shows Amount 5,000.00 with VAT blank while the bills show 'Not decided yet'.
- `#/taxreturns/ct`: Fresh: 'Corporate tax to date AED 892,098.00', 'Taxable income AED 10,287,200.00' (no payroll cost); story: 807,616.72 and 9,348,519.06 (after 938,680.94 pay). It changes with the story, so film after it. 'No adjustment is entered.', 'Small business relief Not elected'.
- `#/taxreturns/ct`: Sign-off chain reads 'Waiting for the preparer / reviewer / General manager' (not complete).

**Best features to film:**
- **VAT Box 1 from sales** (`#/taxreturns/vat`, fresh): Box 1 Abu Dhabi 4,354,200.00 / VAT 217,710.00; Dubai 1,140,200.00 / 57,010.00; Box 4 zero-rated 360,000.00; Box 5 exempt 1,830,000.00; period 1 July to 30 September 2026, due 28 October 2026
- **Completed VAT return** (`#/taxreturns/vat`, prep): After claims: Box 8 7,684,400.00 / 274,720.00; Box 9 5,000.00 / 250.00; Box 12 274,720.00; Box 13 250.00; Box 14 payable tax AED 274,470.00 (ties: 217,710.00 + 57,010.00 - 250.00)
- **Input tax decisions** (`#/taxreturns/vat`, fresh): Gulf Peak Technology Trading LLC GP-2026-0388 VAT 160.00; Al Noor Auto Garage LLC AN-77102 VAT 90.00; 'Claim in full' / 'Claim none'
- **Corporate tax workings** (`#/taxreturns/ct`, story): Fee income 10,287,200.00 less pay accounts (627,290.32, 304,832.27, 5,741.94, 816.41) = accounting profit 9,348,519.06; zero band 375,000.00; main band 8,973,519.06; tax AED 807,616.72; due 30 March 2028
- **Pay cost ties to the ledger** (`#/taxreturns/ct`, story): The four pay lines add to 938,680.94, the same as the trial balance and budgets actual

### Accountant workspace (`accountant`): no, prep
_Nothing filmable with filled data without a multi-step prep; skip for the reel._

**Screens that break the rule:**
- `#/accountant`: Fresh and story: only 'No accountant' (rule 1, 179 chars of text).
- `#/accountant`: After prep (Give access > Fill from letter > Give access): 'Window ends 26 December 2026', 'Shared items 0', 'Open comments 0', 'Nothing is shared yet' (rules 1, 2). Sharing a report needs an Item picked in the dialog; the demo Share button gave 'Choose an item' in my scripted try.

**Best features to film:**
- **Give access to an outside accountant (letter fill)** (`#/accountant`, prep): Active, window ends 26 December 2026, Extend and Revoke now buttons; counters still 0


## Hiring and Talent

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| learning | Learning (courses, paths, expiring trainings) with skills, training, succession and talent extras | `#/learning`, `#/learning/catalogue`, `#/learning/paths` ... | **yes** | fresh |
| postings | Job postings and career page | `#/careers`, `#/people/recruiting/postings`, `#/people/recruiting/pool-match` | **partly** | prep |
| engage | Engagement (surveys, recognition wall) | `#/engage/surveys`, `#/engage/builder`, `#/engage/wall` ... | **partly** | fresh |
| hirecost | Hiring costs (cost of hire, Emiratisation plan, candidate data retention) with the hiring budget | `#/hirecost`, `#/hirecost/emirati`, `#/hirecost/report` ... | **partly** | fresh |
| hirepol | Hiring setup and checks | `#/hirepol`, `#/hirepol/check` | **partly** | fresh |
| okr | Objectives and key results (OKR) | `#/okr/company`, `#/okr/me`, `#/okr/checkins` ... | **partly** | fresh |
| recruiting | Recruiting (pipeline, interviews, offers, reports) with background checks, assessments, referrals and agency | `#/people/recruiting`, `#/people/recruiting/board`, `#/people/recruiting/interviews` ... | **partly** | fresh |
| review360 | 360 feedback with appraisals and pay proposals | `#/review360`, `#/review360/cycle/r360-q4-2026`, `#/review360/requests` ... | **partly** | fresh |

### Learning (courses, paths, expiring trainings) with skills, training, succession and talent extras (`learning`): yes, fresh
_Figures tie across the learning screens. Prefer /learning, /learning/reports and /learning/expiring over /learning/mine. Fresh and story identical._

**Screens that break the rule:**
- `#/learning/mine`: Sub-section 'Sent in, waiting to be confirmed: Nothing here'. Rule 1 for that block only (tiles Overdue 0 and Waiting 0 are honest zeros).
- `#/learning`: Overdue ('Code of conduct due 15 October 2026') and lapsed ('Cyber awareness lapses 12 October 2026, Lapsed') items are dated before 27 Oct but are labelled Overdue / Lapsed, which is the true state, so I read them as acceptable; some may call a red wall unwelcome.
- `#/talent-succession/map`: 'Recent steps: No step has been taken yet.' Same on /talent-succession/pools. Rule 1 for that block only; the critical roles list above it is filled.
- `#/intel/skills`: As HR: '0 confirmed', 'Nothing here. No one has confirmed this skill', 'No gigs posted'. Rule 1. Needs 'Load sample data' (labelled fictional). Do not film.
- `#/people/talent/surveys vs #/engage/surveys`: September pulse survey '23 of 30 answered (77%)' vs engage 'Q3 engagement check-in ... 24 of 30 have answered'. Two survey systems; do not film both. Rule 4.

**Best features to film:**
- **Learning overview** (`#/learning`, fresh): 30 People, 177 Enrolments, 65% Completion rate, 6 Overdue, 2 Waiting to be confirmed, 14 Lapsing within 30 days; team table per person (Aisha Al Marri 7 enrolments, 5 in date, 2 lapsing in 90 days...).
- **Learning report by course and department** (`#/learning/reports`, fresh): By course enrolments add to 177 and in-date to 115 (115/177 = 65%): Anti-money-laundering refresher 22 / 21 / 95%, Customer data protection 30 / 29 / 97%, Cyber awareness 30 / 22 / 73%. By department also adds to 177 (Retail and branches 44, Operations 31...). 39 lapsing within 90 days.
- **Expiring trainings with reminders** (`#/learning/expiring`, fresh): 14 within 30 days, 26 within 60, 39 within 90; 'Mariam Al Suwaidi Cyber awareness lapses 26 October 2026, Lapsed 1 day ago'; Nimal Perera 'lapses 28 October 2026, 1 day left'; 'Send reminder' and 'Assign again' buttons.
- **Course catalogue** (`#/learning/catalogue`, fresh): 12 courses, 7 required, 5 optional; Bank induction 1 h 30 min; Anti-money-laundering refresher 12 months, 80 out of 100; Customer data protection 45 min; 'Enrol me' buttons.
- **Learning paths** (`#/learning/paths`, fresh): New joiner path 3 of 5 done, 30 people; Compliance essentials 2 of 4 done, 30 people; Becoming a team leader 0 of 3 done, 16 people.
- **Skills matrix** (`#/people/talent/skills`, fresh): People covered 30, People with a gap 8 (Kavya Iyer, Rashid Al Falasi, Aisha Al Marri, Arjun Menon, Rafiq Hossain, Lina Khoury, Youssef Adel, Emily Carter), Skills tracked 12; cells like '4 of 4 at or above the level needed', Emily Carter '2 of 3 below'.
- **Succession report** (`#/talent-succession/report`, fresh): 'As of 27 October 2026': Finance manager High risk Thin score 4; Branch manager Medium Thin 3; Head of corporate banking High Strong 12; Total ready now 1, 1-2 years 2, 3+ years 2, emergency 1, score 19.
- **Training courses and next sessions** (`#/people/talent/training`, fresh): 5 courses: Fire safety briefing '0 completed, 22 booked', 'Session 4 Nov 2026 at 10:00'; Leading a team '10 booked', 'Session 24 Nov 2026 at 09:30'; Customer data protection '29 completed'.

### Job postings and career page (`postings`): partly, prep
_Careers page works fresh; the posting walk needs two button clicks (prep). Note the candidate-count mismatch: vacancies says 4 and 4, the pipeline says 5 (Relationship manager) and 3 (Credit analyst)._

**Screens that break the rule:**
- `#/people/recruiting/postings`: Fresh state shows both rows as 'Draft ... Not posted yet.' (borderline rule 1 wording). After the prep it reads 'Posted ... Posted on 27 October 2026, reference DB-0001' and 'DB-0002', dated on the demo day, no problem.
- `#/people/recruiting/pool-match`: Alumni table lists Omar Haddad as a past Credit analyst alumnus although he is also a live applicant on the pipeline (applied 26 Oct 2026); and the alumni screen shows every consent as 'Withdrawn'. Rule 4, minor.

**Best features to film:**
- **Public career page (no sign-in)** (`#/careers`, fresh): 'Careers at Zarqan Demo Bank': Relationship manager, Corporate banking, Head office, Abu Dhabi, 'Closes 17 November 2026'; Credit analyst, Credit and risk, 'Closes 17 November 2026'; 'View position'. No pay shown.
- **Post a requisition to the Demo board** (`#/people/recruiting/postings`, prep): Click 'Post Relationship manager to the Demo board' and 'Post Credit analyst to the Demo board' (buttons named so). Rows turn 'Posted on 27 October 2026, reference DB-0001' / 'DB-0002' with a Close button.
- **Advertised jobs list** (`#/people/moves/vacancies`, fresh): '2 in the list': Relationship manager AED 27,000.00 to AED 29,000.00, 4 candidates; Credit analyst AED 15,000.00 to AED 17,000.00, 4 candidates.
- **Pool and alumni match with score** (`#/people/recruiting/pool-match`, fresh): Tariq Mansoor, Relationship manager, '100 of 100', 'Same job. Skills: client relationships, sales, credit. Same department'; Rania Khoury 45 of 100; Mona Elsayed and Sana Qureshi 15 of 100; 'Explain' and 'Invite to apply' buttons.

### Engagement (surveys, recognition wall) (`engage`): partly, fresh
_Wall and give-recognition are the filmable heroes. Avoid the Surveys list headline (0 of 30) or have an employee answer 'Q4 wellbeing and workload' first (prep) so it shows 1 of 30._

**Screens that break the rule:**
- `#/engage/surveys`: 'Q4 wellbeing and workload ... Open ... 0 of 30 have answered' (rule 2) and 'Retail new joiner check ... Draft ... Not sent yet' (rule 1 flavour). Only the closed 'Q3 engagement check-in ... 24 of 30 have answered' has a real result.
- `#/engage/mine`: Thin (221 characters): two rows, 'Q4 wellbeing and workload To answer' and 'Q3 engagement check-in Answered'.
- `#/people/talent/surveys`: 'September pulse survey ... 23 of 30 answered (77%)' vs engage 'Q3 engagement check-in ... 24 of 30'. Rule 4 across the two survey systems. 'December pulse survey Scheduled: Opens 30 Nov 2026' is correctly future.

**Best features to film:**
- **Recognition wall** (`#/engage/wall`, fresh): Ten thank-you posts with category chips (Teamwork, Customer care, Ownership, Safety, Learning), e.g. 'Arjun Menon thanked Jose Reyes ... Jose chased every unmatched line until the month's file was clean. 26 October 2026'; all dated 5 to 26 Oct 2026; 'No cash value' footer.
- **Give recognition form** (`#/engage/give`, fresh): 'Who are you thanking?' with 30 colleagues, 'What for' categories, '0 of 240 characters', 'Post my thanks'. After posting, the new thanks tops the wall dated 27 October 2026.
- **Survey results by team (closed survey)** (`#/engage/surveys`, fresh): Q3 engagement check-in, Closed, Whole company, 1 to 30 September 2026, Anonymous, 24 of 30 answered; 'only for a team with at least five answers'.
- **Engagement surveys with next date** (`#/people/talent/surveys`, fresh): September pulse survey Closed 23 of 30 answered (77%); December pulse survey Scheduled, 'Opens 30 Nov 2026, 30 people invited'.
- **Survey builder** (`#/engage/builder`, fresh): Title, audience (whole company / one department / one manager's team), Anonymous switch, 'Smallest group shown (not under 5)', Save draft / Publish.

### Hiring costs (cost of hire, Emiratisation plan, candidate data retention) with the hiring budget (`hirecost`): partly, fresh
_Cost-of-hire screens are empty or zero until someone types costs (no seed). Only the hiring budget and requests screens (people/hiring, folded here) are film-ready; use them for the 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00 headline. Story state does not change any of these._

**Screens that break the rule:**
- `#/hirecost`: Every row 'AED 0.00' (Teller, Relationship manager, Credit analyst, Systems engineer) and 'No hourly cost set: interview time cannot be costed yet.' Breaks rules 1 and 2. Nothing is seeded; HR must type every amount.
- `#/hirecost/report`: 'Nothing to show yet: no cost has been recorded.' and every department 'AED 0.00 ... Not computed' with 0% of budget. Rules 1 and 2. Ticking 'Show sample figures (not your records)' fills it (Corporate banking AED 22,500.00, Credit and risk AED 32,000.00, Retail AED 20,400.00; by month Aug 29,900.00, Sep 22,500.00, Oct 22,500.00; both add to 74,900.00) but the page is stamped 'Sample' and the amounts vanish from /hirecost, so it is a labelled fake, not real data.
- `#/hirecost/retention`: 'No retention period set: choose one', 'No decision recorded yet.' Rule 1.
- `#/hirecost/emirati`: All four posts 'Not marked'. Clicking 'Show the effect' gives 'Emiratis counted in skilled posts: 12 now, Not computed if filled' and 'Not computed: the target that binds this sector was not confirmed' (weak). Also 'Headcount: 30 now' while People shows 31 (rule 4, minor).
- `#/people/hiring/budget`: Per-row table has three headings (First year, Left, Spend) but only two money amounts per row (e.g. Relationship manager 506,400.00 and 16,800.00); the second column adds to 295,025.00 (0+16,800+4,025+4,200+270,000) which equals the 'Left' tile. Heading wording is unclear, figures do tie otherwise.

**Best features to film:**
- **Hiring budget with the four headline totals** (`#/people/hiring/budget`, fresh): '5 in the list'. First-year budget AED 1,395,284.67, Committed AED 340,659.67, Offered AED 759,600.00, Left AED 295,025.00. Rows add to 1,395,284.67: Teller 81,909.67, Relationship manager 506,400.00, Credit analyst 262,775.00 and 274,200.00, Systems engineer 270,000.00. Status chips Filled / In hiring / Budgeted, Signed off / Change waiting / Waiting.
- **Hiring requests list** (`#/people/hiring/requests`, fresh): '6 in the list'; Waiting on me 2, In review 2, Open positions 3, Closed 1; rows Payments officer HR-REQ-2026-0005 Operations Arjun Menon With HR start 4 Jan 2027; Systems engineer HR-REQ-2026-0004 On hold start 1 Feb 2027.
- **Cost per hire report with sample figures ticked (only if a labelled 'Sample' stamp is acceptable)** (`#/hirecost/report`, prep): Tick 'Show sample figures (not your records)': by department AED 22,500.00 / 32,000.00 / 0.00 / 20,400.00 against first-year budgets 506,400.00 / 536,975.00 / 270,000.00 / 81,909.67, shares 4.4%, 6.0%, 0%, 24.9%. Marked 'Sample'.

### Hiring setup and checks (`hirepol`): partly, fresh
_Settings screen only (radio choices, no figures): fine as a 2-second insert, not a hero scene. Skip /hirepol/check._

**Screens that break the rule:**
- `#/hirepol/check`: 'No hiring request waits for a check.' Empty state, rule 1. Page is 169 characters long.

**Best features to film:**
- **Hiring setup: who signs off a hiring request** (`#/hirepol`, fresh): Choose the chain: 'HR reviews, Finance checks the cost, then the General Manager signs off' / 'HR reviews, then the General Manager signs off' / 'HR reviews and signs off alone'; 'A request already raised keeps the chain it was raised under.'
- **Nationality on a post draft setting** (`#/hirepol`, fresh): 'Leave it out of the post draft' / 'Name it in the post draft'; 'The request always records it for HR.'
- **Hiring requests the setup governs (nearest data screen)** (`#/people/hiring/requests`, fresh): 6 requests, 'Waiting on me 2', Payments officer HR-REQ-2026-0005 With HR, Systems engineer HR-REQ-2026-0004 On hold.

### Objectives and key results (OKR) (`okr`): partly, fresh
_Rich and filled in fresh state. Film company, tree, review and report; avoid the dashboard headline tiles (59 / 15) next to company (31 / 6)._

**Screens that break the rule:**
- `#/okr/dashboard`: '5 Company objectives, 59 Key results open, 15 At risk' vs #/okr/company '14 Objectives, 31 Key results, 6 At risk' and #/okr/report '14 / 31 / 6'. Same quantities, different scope. Rule 4.
- `#/okr/dashboard`: Department table 'Operations ... At risk 4' vs #/okr/departments 'Operations ... 2 key results at risk'. Rule 4.
- `#/okr/company`: Tile '6 Check-ins due' vs #/okr/checkins '1 due' ('1 Mine to do'). Rule 4.
- `#/okr/report`: Tile '0 Reached' (rule 2, mild).
- `#/okr/review/q4-2026`: '0 of 13 already carried to Q1 2027' before the action (clears after 'Carry over 13 to Q1 2027').
- `#/okr/company`: KR 'Self-assessments received 85% now' vs appraisals screen '19 of 29 self reviews in' (about 66%). Rule 4 across modules.

**Best features to film:**
- **Company objectives and key results** (`#/okr/company`, fresh): 'Q4 2026, open'. 14 Objectives, 31 Key results; five company objectives, e.g. 'Serve every customer faster and better, On track, 80% expected 82%'; KR 'New customer deposits this year AED 215,000,000 now, from AED 0, target AED 250,000,000'; 'Net promoter score 52 now, from 41, target 55'.
- **Alignment tree** (`#/okr/tree`, fresh): 'As at 27 Oct': company objective to department to personal, e.g. 'Serve every customer faster and better Own 80%, aligned 40%' down to 'Get the branches ready for the year-end rush Own 36%'.
- **Check-ins due and at-risk list** (`#/okr/checkins`, fresh): 'Due means seven days or more since the last one (as at 2026-10-27)'; 1 Mine to do, 14 At risk in the team; 'Emirati share of staff 46.7% now, from 40%, target 50%'.
- **Quarterly review** (`#/okr/review/q4-2026`, fresh): What moved / What slipped (Unmatched bank lines 20 now, Pipeline clients 1 now, target 6) / Carry over list of 13 key results; button 'Carry over 13 to Q1 2027' then 'Sign off and close Q4 2026'.
- **OKR report table** (`#/okr/report`, fresh): Every key result in one table with Now, Target, Progress, State, e.g. 'Cost to income ratio 51% / 50% 83% On track'; 'Download PDF'.
- **My OKRs (HR manager)** (`#/okr/me`, fresh): 2 objectives, 4 key results, 1 at risk: 'Pay runs signed off before the cut-off 64% now, target 100%, At risk'; 'Finish the year's appraisal round 85%'.
- **Department objectives** (`#/okr/departments`, fresh): Nine departments with progress, e.g. Credit and risk 86%, Corporate banking 55%, Operations 62%.

### Recruiting (pipeline, interviews, offers, reports) with background checks, assessments, referrals and agency (`recruiting`): partly, fresh
_Strong visual module but the seed has three cross-screen disagreements (candidate counts, interview date, scorecard score) between the people/moves, recruiting and talent-assess screens. Film the recruiting/* screens only and avoid mixing with moves/* or talent-assess/*. Fresh and story are identical._

**Screens that break the rule:**
- `#/people/recruiting`: 'Scorecard due from Grace Wanjiru, due 26 October 2026' shown as waiting for you: due date is before 27 Oct 2026. Rule 3.
- `#/people/moves/board`: '8 candidates in process' and '13 in the list' vs recruiting home '10 Candidates in the pipeline' and reports 'Applied 17'. Omar Haddad and Priya Nair are on the pipeline but not on this list. Rule 4.
- `#/people/moves/vacancies`: Relationship manager 4 candidates, Credit analyst 4 candidates vs pipeline 5 and 3. Rule 4.
- `#/talent-assess/interviews`: Layla Barakat slot '2 November 2026 at 10:30', 'Average 3.9 of 5'; the interviews screen says '29 October 2026, 14:00' and the pipeline says 'Score 4.0 of 5 from 1 scorecard'. Reem Al Blooshi 'No scorecard yet' vs pipeline 'Score 4.0 of 5 from 1 scorecard'. Rule 4.
- `#/talent-assess/results`: Only 2 rows; Reem Al Blooshi 'Scorecard average Not yet / Assessment Not yet'. Thin, rule 1 flavour.
- `#/people/moves/referrals`: Tile 'Marked payable AED 0.00' until HR clicks 'Mark payable'. Rule 2 unless clicked first (prep). After one click: Marked payable AED 6,240.00.
- `#/talent-verify`: Tile 'Results in 0' and 'Closed 0'. Rule 2, minor. Counts otherwise tie (All 5 = 1+1+1+1+1).
- `#/people/recruiting/referrals`: Only one referral row (Omar Haddad, referred by Jose Reyes, Received 26 October 2026).
- `#/desk/agency`: Scan flagged a zero tile (ZERO1); not read in detail.

**Best features to film:**
- **Recruiting home: what is waiting** (`#/people/recruiting`, fresh): 'Hiring: 4 waiting for you'; 2 Open positions, 10 Candidates in the pipeline, 1 Interviews booked, 1 Offers to sign; Offer for Credit analyst: Anika Rao; New applicant Omar Haddad applied 26 October 2026; Relationship manager 1 seat grade 7 5 in the pipeline; Credit analyst 2 seats grade 5 3 in the pipeline. (Crop out the 26 Oct scorecard line.)
- **Pipeline board by stage** (`#/people/recruiting/board`, fresh): Applied 2, Screening 3, Interview 2, Offer 3, Hired 1, Closed 6 (sums to 17 reached Applied). Names: Tess Alvarez, Ibrahim Yusuf, Layla Barakat 'Score 4.0 of 5 from 1 scorecard', Anika Rao, Daniel Okafor, Kavya Iyer hired; 'Move to Screening' buttons.
- **Recruiting reports** (`#/people/recruiting/reports`, fresh): 38 days average time to hire (2 hires); 67% offers accepted; stage funnel 17 / 12 (71%) / 9 (75%) / 5 (56%) / 2 (40%); sources add to 17 candidates; Emiratisation 14 of 30, 46.7% vs the bank's 45% target.
- **Offers with letters and monthly pay** (`#/people/moves/offers`, fresh): 5 offers: Kavya Iyer Teller OL-2026-0001 AED 6,900.00 Accepted; Daniel Okafor AED 40,800.00 Sent; Faisal Chaudhry AED 22,500.00 Accepted; Mona Elsayed Declined; Anika Rao Draft.
- **Referral bonuses and agency fees** (`#/people/moves/referrals`, prep): Click 'Mark payable' on one row first. Outstanding AED 13,740.00 (= 6,240.00 + 2,500.00 + 5,000.00), Not yet payable AED 35,920.00 (= 25,920.00 + 5,000.00 + 5,000.00); agencies Gulf Crest Staffing, Falcon Search Partners; 'The 90 days are done'.
- **Background check cases** (`#/talent-verify`, fresh): 'Provider: Demo provider'; All 5, Open 1, Waiting for documents 1, With provider 1, Cleared 1, Flagged 1; Daniel Okafor Cleared, Reem Al Blooshi Flagged.
- **Open positions and candidates (HR moves screens)** (`#/people/moves/requisitions`, fresh): 4 positions: Teller Al Ain branch '0 of 1 open' Filled, Relationship manager 1 of 1 open, Credit analyst 1 of 2 open, Systems engineer 1 of 1 open On hold.

### 360 feedback with appraisals and pay proposals (`review360`): partly, fresh
_360 screens and the appraisal overview are film-ready fresh. Pay proposal screens show a zero budget and a total above the pool; film only the per-person rows or the by-rating report._

**Screens that break the rule:**
- `#/talent-payprop/proposals`: 'Budget AED 0.00 / AED 22,330.00', 'A starting figure, not yet entered by the General manager.' and every row 'Not prepared'. Rule 2.
- `#/talent-payprop/report`: Total difference 'AED 23,672.50' (2,950.00 + 12,130.00 + 8,592.50) is larger than the 'Pool AED 22,330.00' on the same page. Rule 4 (over pool without a note).
- `#/review360/requests`: Thin (130 characters): one row 'About Jose Reyes ... To do'.
- `#/people/growth/appraisals`: Self-review '19 of 29' while the roster has 31 staff and the OKR key result says 85%. Rule 4, mild.
- `#/review360`: Only one cycle, 3 people; fine but small.

**Best features to film:**
- **360 cycle overview** (`#/review360/cycle/r360-q4-2026`, fresh): '360 feedback, Q4 2026', Collecting, People 3: Jose Reyes 4 of 6 answers in, Rafiq Hossain 3 of 4, Arjun Menon 5 of 6 Released (total 12 of 16, matching the home tile '12 of 16 answers in').
- **One person's 360 result with anonymity rule** (`#/review360/subject/r360-q4-2026/emp-017`, fresh): Jose Reyes: Overall 4.2 of 5 from 3 raters; Communication 4.3, Teamwork 4.7, Ownership 3.7, Quality of work 4, Supporting others 4.3; peers' comments 'Always shares updates.'; Others group 'Not shown on its own: fewer than 3 raters'. (Reach it by clicking the name on the cycle page.)
- **Appraisal cycle overview** (`#/people/growth/appraisals`, fresh): Annual review 2026: Self reviews in 19 of 29, Manager reviews in 9 of 29, Late 0; stages Self review (Now, 13 Nov 2026), Manager review 4 Dec 2026, Calibration 11 Dec 2026, GM sign-off 16 Dec 2026, Results shared 18 Dec 2026; 'Nobody is late. Next: 10 self reviews due 13 Nov 2026, in 17 days.'
- **Pay proposal report by rating** (`#/talent-payprop/report`, fresh): Rating 1 0 people, 2 2 people (AED 64,500.00), 3 8 (AED 147,500.00), 4 13 (AED 303,250.00), 5 7 (AED 122,750.00); total 30 people, AED 638,000.00 basic, +AED 23,672.50. Ratings add to 30 and basics to 638,000.00.
- **Pay proposals per person** (`#/talent-payprop/proposals`, fresh): Khalid Al Nuaimi Rating 4 current basic AED 66,250.00, 4.00%, proposed AED 68,900.00, +AED 2,650.00; Sara Haddad Rating 5, 7.00%, +AED 682.50. (Crop the budget line 'AED 0.00 / AED 22,330.00'.)


## Insights and Reports

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| schedule | Scheduled reports | `#/schedule/list`, `#/schedule/log` | **yes** | fresh |
| assist | Assistant | `#/assist/ask`, `#/assist/rules`, `#/assist/scan` | **partly** | fresh |
| insights | Website and social media insights | `#/insights/import`, `#/insights/website`, `#/insights/social` ... | **partly** | prep |
| intel | People and workforce intelligence | `#/intel/whatif`, `#/intel/merge`, `#/intel/merge-shared` ... | **partly** | fresh |
| reports | Reports | `#/reports`, `#/reports/summary`, `#/reports/departments` ... | **partly** | fresh |

### Scheduled reports (`schedule`): yes, fresh
_Only two screens, both clean; counts per schedule tie to the log (3+1+2+3 = 10 runs)._

**Screens that break the rule:**
- `#/schedule/log`: Includes one 'Failed ... The report could not be built at that time. Nothing was queued.' row (25 October 2026 07:00, Documents about to expire). Honest history, not a rule break; skip it on camera if you want only green rows. 'Headcount for the managers' is Paused with 'Next run Paused'.

**Best features to film:**
- **Scheduled reports list** (`#/schedule/list`, fresh): Next runs count from 27 October 2026 09:00: Monday pay summary every Monday 08:00, next 2 November 2026 08:00, PDF, Khalid Al Nuaimi and Fatima Al Ketbi, 3 queued 0 failed; Month-start cost by department, 1 November 2026 07:30, CSV; Documents about to expire daily 07:00, next 28 October 2026 07:00, 2 queued 1 failed; Headcount for the managers paused.
- **Report run log** (`#/schedule/log`, fresh): 'Runs in the log 10'; last run 27 October 2026 07:00 Documents about to expire, 127 rows, 7.3 KB, queued to the in-app inbox; Monday pay summary 26 Oct 08:00, 6 rows, 2.1 KB; all dates up to the demo day. Row counts tie (documents report 127 rows, summary 6 rows, department report 9 rows).
- **Run now (demo) / Pause / Resume / Delete on each schedule** (`#/schedule/list`, fresh): Buttons beside each row; Run now adds a line to the log (not pressed in this audit).
- **Schedule this report entry point** (`#/reports/summary`, fresh): 'Schedule this report' button on Payroll summary, Cost by department, Salary file register, Payroll trend and others opens the schedule form.

### Assistant (`assist`): partly, fresh
_Use the three safe questions (headcount, net pay, variance). Scan needs a manager or employee seat._

**Screens that break the rule:**
- `#/assist/ask`: Question 'Which company papers are expiring?' answers 'Papers in the company that end within 30 days: 12' and the records include 'Maria Santos, Passport ended 6 October' (a past item in a within-30-days count). Disagrees with HR dashboard (6) and Owner brief (2). Rule 3/4. Avoid that chip.
- `#/assist/scan`: Manager/employee page only (HR seat is walled out). Empty form 'Receipt text ... Try a sample'; the sample buttons and result were not exercised in this audit (could not confirm the draft claim shows figures).
- `#/assist/ask`: Before a question is chosen the page is just the intro and chips (784 characters); the answer appears only after a click.

**Best features to film:**
- **Ask: company headcount** (`#/assist/ask`, fresh): Click 'What is our headcount?': 'People employed today: 30.' with Rule company.headcount and records used. Ties to the headcount report.
- **Ask: net pay of this month's run** (`#/assist/ask`, fresh): Click "What is the total net pay for this month's run?": 'Net pay, whole run: AED 933,730.94' with Rule company.net-pay. Ties to the headline net.
- **Ask: variance report** (`#/assist/ask`, fresh): Click 'Show me the variance report for September': 'The report finder matched Variance, Sep 2026' and opens the report.
- **Assistant rules catalogue** (`#/assist/rules`, fresh): 'Assistant on for this company: On'; every rule with 'You can ask this', what it reads, who can ask, example questions (own.leave-balance, own.payslip-months ...). 5.3k characters of real content.
- **Scan a receipt (manager or employee seat)** (`#/assist/scan`, fresh): Paste text or try a sample (Taxi fare, Restaurant bill with VAT, Receipt in Arabic, Receipt with no total); fills a draft claim. Result not verified.

### Website and social media insights (`insights`): partly, prep
_Prep: #/insights/import then both 'Use demo data' buttons. Dashboards are good-looking and tie, but the demo data ends 22 Nov 2026, after the 27 Oct demo day; fixing the demo window to end on or before 25 Oct 2026 would make this module a clean yes._

**Screens that break the rule:**
- `#/insights/website, #/insights/social and all five #/insights/analysis/* pages in the fresh state`: Empty until demo data is loaded (scan flags EMPTYTEXT, 300 to 700 characters of text): rule 1. Needs prep: open #/insights/import, press 'Use demo data for Website' then 'Use demo data for Social media'.
- `every data page after prep (website, social, acquisition, campaigns, funnel, content, compare, privacy)`: Demo data runs 2026-09-28 to 2026-11-22, i.e. 26 days AFTER the demo day (27 Oct 2026). Screens say '336 rows, 2026-09-28 to 2026-11-22', weekly charts end at '16 Nov', Compare shows 'Period A: 2026-11-16 / 2026-11-22' as last week, Privacy shows '28 September 2026 - 22 November 2026'. Rule 3 (dates after the demo day shown as already done).
- `#/insights/analysis/acquisition`: Change, Change % and Previous period columns read 'Not enough earlier data' on every source row (and the headline Change): rule 1 style empty cells.
- `#/insights/analysis/campaigns`: search-ads-careers and careers-newsletter rows show Posts 0, Reach 0, Engagements 0, 'Not computed', 'AED 0.00' boosted spend: zero/empty cells.
- `#/insights/saved, #/insights/alerts, #/insights/schedules, #/insights/access`: Saved views: 'No views are saved yet' and 'Nobody has shared a view yet'; Alerts: 'No alert rules yet' and 'No rule is crossing'; Schedules: 'Nothing is due', 'No schedule has been changed'; Seat permissions: 'Nobody has changed anything yet'. Rule 1 until the presenter adds a rule or saves a view.
- `#/insights/import`: After prep 'Import 0 rows' button and '- rows' in the Saved imports table (27 October 2026, Fatima Al Ketbi, Demo source, - rows): rule 2 flavour; film before pressing the demo buttons only for the form, not the log.

**Best features to film:**
- **Website insights dashboard** (`#/insights/website`, prep): Visits 17,823 (+18.9% on previous 28 days), Unique visitors 13,901, Applications 409 (+5.5%); Search is biggest source 33.9% (6,043); top page /careers/hr-officer 4,123 visits, 269 applications. Source table ties: 6,043+4,628+3,569+1,792+1,266+525 = 17,823 and applications 96+156+95+28+20+14 = 409. Weekly chart ends 16 Nov (date problem).
- **Social media insights** (`#/insights/social`, prep): Followers 9,799 (+16%), Reach 497,607, Engagements 21,467, Engagement rate 4.3%, Boosted spend AED 3,750.00, most active platform Instagram, most engaged X, best post 'Join our team' (2026-09-28) 237 engagements, best time Around 09:00.
- **Hiring funnel** (`#/insights/analysis/funnel`, prep): Website funnel: Visits 17,823 > Careers section 9,224 (51.8%) > Job page 6,615 (71.7%) > Applications 409 (6.2%). Social funnel: Reach 497,607 > Engagements 21,467 (4.3%) > Follower gain 1,353.
- **Visitor sources** (`#/insights/analysis/acquisition`, prep): Search 6,043 visits 33.9% 96 applications 1.6%; Direct 4,628 26% 156 applications 3.4%; Social 3,569 20% 95; overall conversion 2.3%. Change columns say 'Not enough earlier data'.
- **Campaign insights (website and social side by side)** (`#/insights/analysis/campaigns`, prep): culture-week: 2,478 visits, 72 applications 2.9%, 64 posts, reach 217,137, 8,853 engagements 4.1%, AED 3,750.00 spend; linkedin-hiring 1,091 visits, 23 applications, reach 101,015 4.3%. Skip the rows with 0 and 'Not computed'.
- **Compare two periods** (`#/insights/analysis/compare`, prep): Visits 2,653 vs 2,422 (+231, 9.5%), Applications 50 vs 60 (-10, -16.7%), Reach 71,666 vs 63,514 (+12.8%), Posts 15 vs 11. Periods are 2026-11-16..22 and 2026-11-09..15 (after the demo day).
- **Pages and posts ranking** (`#/insights/analysis/content`, prep): /careers/hr-officer 4,123 visits 23.1% 269 applications 6.5%; posts 'A day in the office' TikTok 4,409 reach, 'Join our team' X 237 engagements 5.8%, 'Our Emiratisation journey' LinkedIn 3,997 reach.

### People and workforce intelligence (`intel`): partly, fresh
_Fresh state, HR seat for most. 37 routes grouped in families: people moves (whatif, exit, survey, alumni, knowledge, merge), pay and compliance checks (fraud, passport, binder, step-up, equity, emiratisation, concerns), sign-off governance (latency, routing, law, governance-settings), culture and insight (retention, pulse, decisions, ramp, one-on-one, role-creep, bus-factor, skills, contractors, clash), reporting (room, esg), operations (housing, ppe, roll-call) and settings pages. Roughly half are filmable; the empty ones need the presenter to create data first._

**Screens that break the rule:**
- `#/intel/passport`: Whole page is 'Not switched on ... This is not switched on for your company.' (96 characters). Rule 1.
- `#/intel/housing and #/intel/ppe`: 'Housing and bed-space is not on for your company' / 'PPE and uniform is not on for your company ... It is off for the bank profile.' Rule 1.
- `#/intel/merge and #/intel/merge-shared`: Structure sandbox: 'Your drafts No drafts yet.'; GM view: 'Nothing has been shared with you.' Rule 1.
- `#/intel/step-up`: 'None open', '0 Open 0 Closed', 'Requests Nothing here No requests yet'. Rule 1/2 until a request is raised.
- `#/intel/binder`: 'Closed' form: nothing shown until a case is opened with a reason. Rule 1 (form only).
- `#/intel/roll-call`: 'None open ... Nothing here No roll-call has been started'. Rule 1.
- `#/intel/clash`: 'Holiday dates entered none', 'Ramadan dates not set', 'Pick a date to check it.' Rule 1.
- `#/intel/one-on-one (manager)`: 'Date to be set' for both people, 'With your manager Nothing here No date set', 'Nothing on the agenda yet', 'Actions agreed None yet'. Rule 1.
- `#/intel/skills (HR seat)`: HR sees the personal page '0 confirmed' with all skills 'Suggested'; manager seat is better but still '0 confirmed'.
- `#/intel/knowledge (employee seat)`: '0 entries ... Nothing here Nothing is kept yet'. Rule 1 (HR and manager seats show 3 entries and are fine).
- `#/intel/law`: 'research note S4, read 29 November 2026' on every source (also S5, S17, S19): a date after the demo day shown as already read. Rule 3. Each source also says 'Not checked by hand in this session', 0 Drafts, 0 Waiting for sign-off.
- `#/intel/routing`: 'Khalid Al Nuaimi is on leave. No one can stand in yet.' (visa letter) while the GM signs off October pay on the demo day in the standard story. Rule 4. Also 'Rerouted 0'.
- `#/intel/data room (#/intel/room)`: '0 links in use', '0 Opens logged', 'Links' section empty: zeros that read as empty. Documents (7) and the liability AED 1,793,441.10 are fine.
- `#/intel/survey`: '26 Answers so far 0 Consents given 0 Surveys waiting' and Operations and technology / Support functions 'Not shown Fewer than 5': zeros beside 26 answers. Rule 2/4.
- `#/intel/latency`: Table is mostly 'Fewer than 5' and 'Not shown' cells (every 'All kinds' cell 'Not shown'); headline 'Median 17.1 h' only appears in the last cell. Thin.
- `#/intel/pulse (manager and employee seats)`: Only 'Operations and technology Fewer than 5 answers: not shown' under 17 answers; HR seat shows Head office 6 answers and Retail 8 answers and is fine.
- `#/intel/role-creep (manager)`: 'No prompts ... 0 Prompts to look at ... Nothing here'. HR seat shows 1 prompt (Arjun Menon) and is fine, though the cited tasks include 'sign-off the salary file release, due 2026-10-24', a past-dated task.
- `#/intel/emiratisation`: Several 'Not found / Lawyer to verify / unconfirmed' tags and 'The target is met, so there is nothing to propose' beside 'Gap after 1' and 'Share after 48.4%' with nothing selected. Mixed message, rule 4.
- `#/intel/whatif`: Default person Sara Haddad shows gratuity AED 109,106.51 (last working date 26 Nov 2026) while the gratuity provision for her at 27 Oct is AED 108,305.14; different dates but same person, so explain it. '2 Items missing' tags.
- `#/intel/alumni`: Header '2 Withdrawn or never asked' while all four list rows show 'Withdrawn' action; counts look inconsistent. Rule 4, low.
- `#/intel/settings, #/intel/governance-settings, #/intel/culture-settings, #/intel/ops-settings`: Switch pages: 4 of 4 on, 6 of 7 on, 10 of 10 on, 8 of 10 on. Configuration, nothing to film as a feature. #/intel/report is a blank report form.

**Best features to film:**
- **Payroll checks (fraud signals)** (`#/intel/fraud`, fresh): '5 to check', ranked: Nimal Perera and Youssef Adel share an account ending 0020 (Check first); Aisha Al Marri bank account changed 26 October, 4 days before pay day (window 14); Majid Al Ketbi no activity 21 August, 67 days ago (limit 45); Kavya Iyer joined 5 October, 22 days ago, no papers; Omar Farouk and Majid Al Ketbi same phone ending 0111. Dates tie to 27 Oct.
- **Pay equity** (`#/intel/equity`, fresh): 29 people analysed, 4 comparisons shown, 3 worth a look, 1 hidden (small group); Women against men +0.2 raw / +0.5 unexplained; UAE nationals +3.7 / +2.8 points; under 3 years -4.3 / -4.6 points, cost to close AED 6,458.85 a month with 'Save as proposal'.
- **Workforce report for ESG** (`#/intel/esg`, fresh): 30 people counted; 46.7% UAE nationals (14); pay parity 93.5% (Grades 1 to 4 97.4%, Grades 5 to 7 88.8%, Grades 8 to 10 not shown); 16 women, 14 men, 11 nationalities; commuting 30.688 tonnes CO2e a year. Label 'Not assured'.
- **Labour-law what-if** (`#/intel/whatif`, fresh): Pick a person; shows Notice period 30 days, last working date 26 Nov 2026, final dues by 10 Dec 2026, End-of-service gratuity AED 109,106.51, Unused leave pay AED 8,775.00, Computed total AED 117,881.51 (Sara Haddad default), deduction cap AED 7,325.00, 'Referred to the court' route; rules checklist with Missing/Required tags.
- **Bus-factor** (`#/intel/bus-factor`, fresh): '7 One person or none, 5 Two people, 12 Waiting for a plan'; 'Signs as General manager: held by Khalid Al Nuaimi, shadow for Sara Haddad, due 2026-11-26'; System roles each held by one person; Book the plan / Decline buttons.
- **Retention prompts (HR) and team conversations (manager)** (`#/intel/retention`, fresh): HR: '28 to look at'; Mariam Al Suwaidi rating fell 5 to 3, Hamdan Al Dhaheri pay in the lowest quarter. Manager seat: '4 to look at' for Jose Reyes (unplanned leave 2 to 7 days, overtime 12 to 26 hours a month, rating 5 to 3, 79 months in grade) and Rafiq Hossain.
- **Regulated exits** (`#/intel/exit`, fresh): '2 steps open', 1 ending in hand: James Whitfield, Material risk taker, Resignation, last day 15 Oct 2026, 0 of 2 done, '6 open items'; 10 regulated people; plan-an-ending what-if.
- **Data room, decision log, contractor signals, new-hire progress** (`#/intel/room`, fresh): Data room: 7 documents, end-of-service liability AED 1,793,441.10 as at 27 Oct 2026 (ties to reports). Decision log: 7 decisions, 4 reviewed, 1 overdue (review 15 Oct 2026). Contractor signals: Daniel Okoye 5 of 5 signals, six invoices of AED 18,000.00. New-hire progress: Kavya Iyer started 2026-10-05, day 22.

### Reports (`reports`): partly, fresh
_Fresh state is clean for the pay reports; run the standard story first only if you want the signed-off look, but then avoid trend, forecast and board-pack wording. Avoid employer-cost, pension, DEWS and the document-count screens._

**Screens that break the rule:**
- `#/reports/trend (after the story)`: Chart caption says 'Oct, signed off' but the table row still says 'Oct 2026 Waiting for sign-off 31 people' and the note says 'October is the run waiting for sign-off': headline contradicts itself, rule 4. Fresh state is consistent.
- `#/reports/forecast (after the story)`: 'Oct 2026 Actual, waiting for sign-off' after the GM has signed off. Rule 4. Fresh state is consistent.
- `#/reports/board-pack (GM, after the story)`: 'Needs a decision ... October pay run Signed off' next to the table note 'October is the run waiting for sign-off'. Rule 4.
- `#/reports/documents`: Opens with four rows marked Expired (Maria Santos Passport 6 October 2026 -21 days; Rafiq Hossain Medical insurance 15 Oct; vehicle registration 15 Oct; Nimal Perera Labour card 18 Oct). They are labelled Expired, so not a hard rule 3 break, but they sit at the top. Subtitle says 'Residence visas and Emirates IDs' while rows include vehicles, trade licence, group medical policy; Arjun Menon Residence visa 31 January 2027 and Karim Saade Residence visa 26 March 2027 each appear twice.
- `#/reports/documents vs #/reports/dashboard-hr vs #/reports/owner-brief vs #/assist/ask`: Same question, different figures: documents report lists 4 expired; HR dashboard says 'Papers expiring in 30 days 6 ... 3 already expired'; Owner brief says 'Documents ending in 30 days 2' and 'Documents past expiry 0 ... Nothing to do'; Assistant answers 'Papers in the company that end within 30 days: 12'. Rule 4.
- `#/reports/employer-cost`: Headline 'Gross plus employer cost AED 938,680.94' equals gross; rows say 'Not computed / Gross only / Nothing computed' for everyone. Rule 1 and 4. Do not film.
- `#/reports/pension-contributions`: Only text: 'Compute pension is off, so no pension is worked out and no figure is shown.' Rule 1 (161 characters).
- `#/reports/dews-statement`: Only text: 'DIFC employer is off, so no DEWS contribution is worked out and no figure is shown.' Rule 1 (162 characters).
- `#/reports/owner-brief`: Plan dates list 'Cut-off for changes 22 October (planned date)', a date before the demo day shown as planned. Also see documents counts above.
- `#/reports/sign-offs and #/reports/dashboard-hr after the story`: Sign-off report says 'Waiting for a decision 3' while HR/Executive dashboard and Owner brief say 'Waiting for a decision 2' after sign-off (fresh state: 4 and 4 tie).
- `#/reports/statutory`: 'Preview: 31 rows' and 'The staff list has no job title: department and grade are shown in its place' under 'What is missing'; headcount reports say 30. Minor rule 4.
- `#/reports/overtime`: Monthly table is mostly 'None / - / AED 0.00' rows (Jan, Feb, Apr, Aug). Use the chart and headline AED 1,230.47 only.
- `#/reports/pay elements (#/reports/elements)`: Last row 'Traffic fine recovery Deduction Not computed' across all columns.
- `#/reports/templates, #/reports/builder, #/reports/feed, #/reports/ask, #/reports/analysis`: Flagged EMPTYTEXT/OVERDUE by the scan but only on explanatory wording ('No filters: every row is used', 'Nothing is written for you'); not breaks. Builder, feed and templates are configuration screens with no figures to film.

**Best features to film:**
- **Payroll summary, October against September** (`#/reports/summary`, fresh): Gross AED 938,680.94 vs 953,400.00 (-14,719.06); Deductions 4,950.00; Net 933,730.94 vs 953,400.00 (true minus -19,669.06); People paid 31 vs 30; In the salary file AED 908,430.94, People in the salary file 30 (after the story the file line becomes 933,730.94 and 31).
- **Variance bridge, Sep to Oct gross** (`#/reports/variance`, fresh): Sep gross 953,400.00; Leaver (part month) James Whitfield -22,141.93; New joiner Kavya Iyer +5,787.10; Unpaid leave Maria Santos -1,180.64; Back pay Omar Farouk +1,000.00; Salary raise Omar Farouk +1,000.00; Overtime Jose Reyes, Vikram Rao +816.41; Oct gross 938,680.94. Adds up exactly; net change -19,669.06.
- **Executive dashboard (General manager)** (`#/reports/dashboard-exec`, fresh): Net pay 933,730.94 (-19,669.06 against Sep), Gross 938,680.94, People paid 31, '2 stop pay, 6 to check' with Priya Nair 25,300.00 and Juma Al Zaabi IBAN typo; cost per head Executive office 55,950.00, Corporate banking 40,741.61. After the story it shows 'nothing stops pay, 6 to check' and Held out AED 0.00.
- **Owner brief, week of 27 Oct 2026** (`#/reports/owner-brief`, fresh): Net 933,730.94, -19,669.06 vs September, 1 joined (Kavya Iyer), James Whitfield last day 15 Oct 2026, held out 25,300.00, final settlement AED 191,702.27, 'Waits for Khalid Al Nuaimi to sign off'; after the story 'Signed off' and held out 0.00. Avoid the documents lines.
- **Payroll journal for finance** (`#/reports/journal`, fresh): Debits 938,680.94 = credits: net to the salary file 908,430.94 + held out 25,300.00 + loan instalment 4,950.00; per department lines (Corporate banking basic 135,540.32). After the story net to the file 933,730.94, nothing held.
- **Salary file register** (`#/reports/files`, fresh): One file, October 2026, 30 people, AED 908,430.94, 1 held out, 'Draft, waiting for sign-off'; after the story 31 people, AED 933,730.94, 0 held out, 'Ready to upload'.
- **Cost and budget plus payroll forecast** (`#/reports/cost-budget`, fresh): Actual January to October AED 9,509,429.79 (rows add up) against budget to October 9,519,000.00 = 9,570.21 under; year end estimate 11,379,979.79, 42,820.21 under plan; forecast Nov 929,650.00 (leaver out -20,758.07, Faisal Chaudhry from 16 Nov 2026 +11,250.00).
- **Gratuity liability by department** (`#/reports/gratuity-liability`, fresh): As of 27 Oct 2026: 14 people counted, 16 not counted, total AED 1,793,441.10 (nine department rows add to it: Finance 446,742.81, Information technology 431,222.19, Corporate banking 359,401.37 ...). Same figure on #/reports/gratuity-provision, #/intel/room and #/reports/board-pack.


## other

| Module | Name | Main routes | Scene-ready | State |
|---|---|---|---|---|
| asks | Asks (letters, requests, templates) | `#/me/ask`, `#/me/hr-requests`, `#/setup/who-signs` ... | **yes** | fresh |
| contracts (RC2 branch) | Contracts | `#/contracts`, `#/contracts/register`, `#/contracts/obligations` ... | **yes** | fresh |
| helpdesk (RC2 branch) | Customer service and helpdesk | `#/helpdesk`, `#/helpdesk/tickets`, `#/helpdesk/tickets/tk-s15` ... | **yes** | fresh |
| item | Item page (one page for any clickable item) | `#/item/pay-issue/<id>`, `#/people/emp-017` | **yes** | fresh |
| meetings | Meetings | `#/meetings` | **yes** | fresh |
| messages | Messages (chat on Home) | `#/messages`, `#/home/messages` | **partly** | prep |
| nav | Navigation (rail, index sheet, areas) | `#/home` | **yes** | fresh |
| security-review | Security review (requirement mapping) | `#/security-review` | **yes** | fresh |
| shell | App shell (frame, rail, person menu) | `#/home` | **yes** | fresh |
| calsync | Calendar sync | `#/calsync`, `#/calsync/mine` | **partly** | prep |
| config-versions | Configuration versions | `#/config-versions` | **partly** | fresh |
| connectors | Named connectors (named accounting-system connectors) | `#/setup/connectors`, `#/setup/connectors/<first connector>` | **partly** | prep |
| dataimport | Data import (people and opening balances) | `#/dimport`, `#/setup/data/import` | **partly** | fresh |
| desk | Desk (about 30 small one-purpose helper pages: access, agency, asof, bonus, building, cashflow, concierge, courier, cover, ct-flags, dates, dup-work, equity, focus, fuel, hiroi, ip-leak, landing, midday, paste, policy-gap, quota, remit, residence, safety, space, table, trees, vendors, week) | `#/desk/vendors`, `#/desk/equity`, `#/desk/residence` ... | **partly** | fresh |
| fleet | Fleet: company cars and traffic fines | `#/fleet/vehicles`, `#/fleet/fines`, `#/fleet/reminders` ... | **partly** | fresh |
| home | Home, notices, tasks | `#/home`, `#/home/notices`, `#/home/tasks` ... | **partly** | fresh |
| intranet | Company intranet (news, pages, directory) | `#/intranet`, `#/intranet/pages`, `#/intranet/directory` ... | **partly** | fresh |
| it | IT requests, stock and equipment | `#/it/requests`, `#/it/stock`, `#/it/assets` ... | **partly** | fresh |
| me | My space (self-service) | `#/me/payslips`, `#/me/documents`, `#/me/kpis` ... | **partly** | fresh |
| monitor | Error monitoring (IT seat) | `#/monitor`, `#/monitor/uptime`, `#/monitor/rules` | **partly** | fresh |
| ops | Operations (attendance today, team today, schedules, shifts) | `#/time-off/today`, `#/time-off/team-today`, `#/time-off/tasks` ... | **partly** | fresh |
| pro | PRO (outside paperwork firm): cases and setup | `#/people/papers/pro`, `#/setup/pro`, `#/pro/<token> (the PRO's own link page)` | **partly** | prep |
| residency | Data residency | `#/residency` | **partly** | prep |
| second-step | Second step (code before sensitive actions) | `#/second-step` | **partly** | fresh |
| setup | Setup (rules, structure, access, privacy, connections, migration) | `#/setup/rules/calendar`, `#/setup/rule-change`, `#/setup/migration/parallel` ... | **partly** | fresh |
| tasks | Tasks (to-do model on Home, My tasks, Team tasks) | `#/home/tasks`, `#/time-off/tasks`, `#/me/tasks` | **partly** | fresh |
| tempstaff | Temp staffing: agencies, temps, hours, invoice check | `#/tempstaff`, `#/tempstaff/workers`, `#/tempstaff/schedule` ... | **partly** | prep |
| workflow | Workflow builder | `#/workflow` | **partly** | prep |
| audit | Audit trail (state slice only) | `#/reports/audit` | **no** | fresh |
| labour | Labour: crews, papers and trades | `#/labour/crews`, `#/labour/papers`, `#/labour/trades` ... | **no** | prep |
| messaging-channel | Messaging channel (phone notices) | `#/messaging`, `#/messaging/setup`, `#/messaging/log` | **no** | fresh |
| photo-privacy | Photo privacy | `#/photo-privacy` | **no** | fresh |
| session | Session (idle time-out, long-session notice) |  | **no** | fresh |
| wiring | Cross-module wiring (CRM-sales, purchase-stock adapters) |  | **no** | fresh |

### Asks (letters, requests, templates) (`asks`): yes, fresh
_Employee-facing: use Employee seat for #/me/requests ('Annual leave 29 Sep Declined' is past but is history)._

**Best features to film:**
- **Request something** (`#/me/ask`, fresh): HR: 'Letters' Salary certificate 'Goes to Grace Wanjiru, then Khalid Al Nuaimi · about 2 working days', Proof of employment, Bank letter, Access or a role change 'about 3 working days', 'All settled'
- **My requests and letters** (`#/me/hr-requests`, fresh): Manager: '6 in the list' with statuses Booked, Done: signed off, Record updated, Solved, Issued, Given
- **Who signs what** (`#/setup/who-signs`, fresh): '15 in the list', each with owner and 'Ready in 1 working day / 2 working days'
- **Request templates** (`#/setup/request-templates`, fresh): '14 in the list', all Published: 7 letters, access, 6 IT and equipment; 'Signed by HR manager, then General manager'
- **Sign-off levels** (`#/setup/structure/sign-off`, fresh): '5 in the list': Expense claims up to AED 1,000.00 line manager, over AED 1,000.00 Khalid Al Nuaimi; Pay run Khalid Al Nuaimi (Fatima Al Ketbi prepares)

### Contracts (`contracts`): yes, fresh
_Fresh state, no story needed. Shell on port 4325 (contracts-pos). Overdue and Expired items are labelled as such, not shown as due. Ties to demo: staff owners (Fatima Al Ketbi, Khalid Al Nuaimi, Arjun Menon, Juma Al Zaabi), CON-0001 counterparty Marsa Fresh Foods LLC is a CRM customer. Value on a contract posts nothing._

**Screens that break the rule:**
- `#/contracts/contract/con-s1`: Minor, rule 3: Reminders block lists 'Reminder on 21 October 2026' and 'Reminder on 19 October 2026' (before 27 Oct) as reminders, not as sent; avoid this block.
- `#/contracts/contract/con-s1/links`: Rule 1: 'Nothing linked.' for CRM deals and purchase orders; '/documents' says 'No document kept with this contract.' Do not film the Documents or Links tabs. Also #/contracts/contract/con-s6 'No reminder is scheduled for this contract.'

**Best features to film:**
- **Expiry tiles with working** (`#/contracts`, fresh): Ending in 30 days 1, 60 days 2, 90 days 3 (nested counts, tie to the calendar), Expired 1, Awaiting sign-off 1, Overdue obligations 2.
- **Renewal calendar** (`#/contracts`, fresh): November 2026 CON-0001 Corporate account servicing ends 18 November 2026 (Expiring); Dec 2026 CON-0004 Network maintenance 20 Dec; Jan 2027 CON-0003 Branch lease, Al Reem Island 15 Jan and CON-0002 Office cleaning services 31 Jan; June 2027 CON-0007.
- **Contract register with values** (`#/contracts/register`, fresh): 10 contracts: CON-0001 Marsa Fresh Foods LLC AED 180,000.00 (Expiring), CON-0003 Reem Tower Holdings LLC AED 360,000.00, CON-0004 Blue Falcon Systems AED 72,000.00, CON-0002 AED 48,000.00; filters by kind, status, owner.
- **Obligations with owners and due days** (`#/contracts/obligations`, fresh): 7 obligations: 2 Overdue (10 and 20 October 2026), 4 Open (4 Nov, 10 Nov, 30 Nov, 1 Dec), 1 Done (5 Oct); 'Mark done' button.
- **Sign-off steps waiting for the General manager** (`#/contracts/contract/con-s6/steps`, fresh): CON-0006 Saffron Bay Restaurants LLC: Review 1 Fatima Al Ketbi 'Signed off on 22 October 2026', Final sign-off Khalid Al Nuaimi 'Waiting for this person now'.
- **Contract details with term, notice and renewal** (`#/contracts/contract/con-s1`, fresh): Starts 19 November 2025, ends 18 November 2026, notice 14 days, notice date 4 November 2026, AED 180,000.00, Renew form 'The new term ends on 18 November 2027'.
- **Template and clause library** (`#/contracts/library`, fresh): 5 templates (Customer agreement 10 clauses, Supplier 11, Employee-related 6, Lease 10, Service 11) and 12 clauses with 'Used in N templates'.

### Customer service and helpdesk (`helpdesk`): yes, fresh
_Best of the three: all main screens filled on fresh state, figures tie across overview, queues, backlog, SLA and workload. Only My requests is empty. Bank-flavoured wording matches the demo bank. Reports index (#/helpdesk/reports) is a plain list of five cards, film the report pages instead._

**Screens that break the rule:**
- `#/helpdesk/my`: Rule 1: as employee (and GM) 'You have not asked for anything yet.' Only screen that is empty; fills if an employee uses 'Ask for help' first (prep, not run).
- `#/helpdesk`: Minor rule 2: 'Mine 0' tile for the General manager (no owned tickets). Everything else ties.
- `#/helpdesk/tickets/tk-s15`: Rule 3 watch: dates before the demo day (Due 23 October 2026, escalations 23 and 26 October) are shown as 'Past the limit', i.e. as breached not as upcoming, so they pass; do not film the 'Move on 1 day' clock buttons if you want it stable.
- `(whole module)`: Wording is bank flavoured and fits the Zarqan Demo Bank ('Digital banking support', 'Complaint: fee charged twice on our account', 'Branch card printer fault, Al Ain'); customers are named like 'Mariam Demo', 'Tariq Demo', 'Dana Demo'. Demo tie: the nine agents (Rashid Al Falasi, Omar Farouk, Aisha Al Marri, James Whitfield, Latifa Al Hammadi, Arjun Menon, Jose Reyes, Rafiq Hossain, Shamma Al Zaabi) all exist in People (31 staff). Desk clock reads 'Demo time: 27 October 2026, 09:00' (demo day respected).

**Best features to film:**
- **Service desk overview** (`#/helpdesk`, fresh): Open tickets 11, Not given to anyone 3, Close to the limit 2, Past the limit 2, Waiting for the customer 2, Resolved waiting to close 2, Average satisfaction 3.7 out of 5 (3 of 4 answered); queue table Customer service 5 (1 past, oldest 95 h), Digital banking support 2, IT help 3, HR help 1 (open sums to 11).
- **Ticket list with filters and SLA badges** (`#/helpdesk/tickets`, fresh): '17 tickets shown', HD-0015 'Complaint: fee charged twice on our account' Urgent Past the limit Omar Farouk 3 d; HD-0002 'Online banking is down for our finance team' Urgent Past the limit James Whitfield 1 h; HD-0003 Card declined abroad Close to the limit; statuses New/Open/Waiting/Resolved/Closed, queue and priority filters.
- **One ticket with SLA clocks, thread and escalation** (`#/helpdesk/tickets/tk-s15`, fresh): First response 'Met late, Due 23 October 2026, 11:00, 5 h 30 min of 1 h used'; Resolution 'Past the limit, 17 h of 4 h used'; thread with 'Automatic escalation: past its service limit, priority raised one step', internal note, 'Escalated to Rashid Al Falasi'; reply box with canned replies and 'Send and mark resolved'.
- **Add a ticket with rule preview** (`#/helpdesk/intake`, fresh): Tabs Enter by hand / Web form / E-mail in; 'What the rules will do: Queue: Customer service (the default). Priority: Normal (the default). Given to Rashid Al Falasi (round robin).'
- **Help articles with helpfulness** (`#/helpdesk/articles`, fresh): '6 articles shown': Reset your online banking password '42 of 48 found it helpful', Report a lost or stolen card 31 of 34, Download an account statement 27 of 32, Connect to the office VPN 18 of 20, Ask for an employment letter 22 of 23, Set up work e-mail on your phone 14 of 18; audience filter Customers/Staff.
- **Service-limit report** (`#/helpdesk/reports/sla`, fresh): First response met 79% (11 of 14), Resolution met 86% (6 of 7); by queue Customer service 71% (5 of 7), IT help 100% (3 of 3); Urgent 0% (0 of 2). Rows add up to the All line.
- **Backlog and workload reports** (`#/helpdesk/reports/backlog`, fresh): Backlog 'All 11' = 5+2+3+1, ages 10 in 0-1 days and 1 in 2-3 days, created/resolved last 14 days chart; Workload page: Not given to anyone 3, Omar Farouk 2, Aisha Al Marri 2, others 1, total 11.
- **Site visit booking** (`#/helpdesk/visits`, fresh): Al Ain branch, back office, 28 October 2026 to 29 October 2026, Ticket HD-0004, Nobody booked yet, 'Instant card printer. Branch is open until 17:00.', buttons Book / Mark done / Decline (future dates, correct).

### Item page (one page for any clickable item) (`item`): yes, fresh
_shell/feeder: reached by clicking a Fix row on Home; verdict from the item page itself (reached from Home, fresh)._

**Best features to film:**
- **Bank details missing item** (`#/item/pay-issue/SIF_HELD_NO_IBAN:ps-2026-10-emp-023`, fresh): 'Priya Nair has no bank account number on file, so the October pay of AED 25,300.00 is held out of the salary file.' Cut-off 22 October 2026, 'Sign off by 28 October 2026', 'Enter the bank account' box
- **Who owns it / what next** (`#/item/pay-issue/...`, fresh): 'This one is yours.', HR manager Fatima Al Ketbi acts, General manager kept informed, buttons Assign, Ask, Escalate, Message, Add a note

### Meetings (`meetings`): yes, fresh
_Small but clean._

**Best features to film:**
- **Today's and upcoming meetings** (`#/meetings`, fresh): Today: 'Weekly team stand-up 27 October 2026, 09:00 to 09:30 ... 4 of 4 accepted', 'One-to-one: Arjun and Jose 14:00 to 14:30 1 of 1 accepted'; Upcoming: 'Payroll cut-off review 28 October 2026, 10:00 to 10:45, 1 of 2 accepted, You organise this'
- **Meetings on Home and calendar** (`#/home`, fresh): Manager Home 'Today's meetings' Join; #/me/calendar lists the same meetings and 'Payday 30 October'
- **Calendar focus link** (`#/desk/focus`, fresh): '4 Meetings in the next 14 days', '135 Focus minutes cut', 'AED 1,045.00 Estimated meeting cost' (512.50 + 532.50)

### Messages (chat on Home) (`messages`): partly, prep
_The right pane starts as 'Pick a conversation'; click the October pay run thread first. '13 open tasks' ties to Tasks 'Open 13' (HR)._

**Best features to film:**
- **Conversation list** (`#/messages`, fresh): 'Announcements', 'Pinned', October pay run 09:30 'I am on the second one this morning. Then it goes to the GM.', Jose Reyes 09:15; 'Requests 22 request threads', 'Tasks 13 open tasks'
- **Open the October pay run thread** (`#/messages`, prep): Click the thread: 'Grace Wanjiru: Two bank details are still open on the run. Priya has a request in about a new bank.', Karim Saade 'Bank file checklist.xlsx Sheet, 38 KB', 'Seen by 1 of 2'

### Navigation (rail, index sheet, areas) (`nav`): yes, fresh
_shell/feeder: no screen of its own (rail, index sheet, area registry). Verdict from Home._

**Best features to film:**
- **Left rail and area index across the app** (`#/home`, fresh): Every module's areas appear in the rail; use Home as the visible base

### Security review (requirement mapping) (`security-review`): yes, fresh
_Text heavy on the full list; the summary tile is the film shot._

**Best features to film:**
- **Status summary** (`#/security-review`, fresh): 'Rows by status 13': Built and tested 13, Built the deployment sets the value 3, Deployment only 4, Not built 3, Planned not claimed 2 (adds to 25)
- **Full mapping table** (`#/security-review`, fresh): '25 in the list' with requirement area, what the product does, evidence paths and status, e.g. Identity and access: password at least 12 characters, scrypt, five wrong tries lock 15 minutes - Built and tested
- **Honest disclaimer** (`#/security-review`, fresh): 'This is an in-house review and a mapping. It is not a certification and no authority or bank has accepted it.'

### App shell (frame, rail, person menu) (`shell`): yes, fresh
_shell/feeder: no screen of its own; verdict taken from Home (nearest filmable screen), which passes in fresh and story._

**Best features to film:**
- **Home as the frame of every scene** (`#/home`, fresh): HR manager: 'Tuesday, 27 October · Zarqan Demo Bank', 'AED 933,730.94', 'In the salary file AED 908,430.94', 'Held out AED 25,300.00'
- **Home after the story** (`#/home`, story): GM: 'Sign-off recorded Khalid Al Nuaimi 27 October 2026 at 09:42', '31 ready', 'Held out None', 'Step 4 of 5'
- **Switch person (Signed in as menu)** (`#/home`, fresh): Employee Home: 'Your October pay arrives on 30 Oct.', 'Your net pay AED 12,450.00'

### Calendar sync (`calsync`): partly, prep
_Prep: 3 clicks as HR. Past leave rows (2025) show in 'Leave going out'._

**Screens that break the rule:**
- `#/calsync`: Fresh: 'No version saved yet: calendar sync is off.' (rule 1).
- `#/calsync/mine`: Fresh: 'Your calendar is not connected, or sync has not run yet. / No booked leave in the calendar yet. / No busy time has come in yet.' (rule 1). After prep it lists 'Out of office 2025-08-11 to 2025-08-15' and '2025-10-06 to 2025-10-07', both past (rule 3), ISO date format.

**Best features to film:**
- **Calendar sync settings and connect** (`#/calsync`, prep): Prep: Save settings, 'Connect the Demo calendar' (Everyone in the company), 'Sync now'. Shows 'Version 1, saved on 2026-10-27.', Google and Outlook 'Not connected'
- **My calendar busy time coming in** (`#/calsync/mine`, prep): After sync: 'Busy 2026-10-30 to 2026-10-30', 'Busy 2026-11-06 to 2026-11-06' (future)

### Configuration versions (`config-versions`): partly, fresh
_Single screen. Fix needed: move version 5 to a date on or before 27 Oct 2026._

**Screens that break the rule:**
- `#/config-versions`: Version '5 (Current) / 2 November 2026 / Fatima Al Ketbi / Warnings switched on' is dated AFTER the demo day 27 Oct 2026 yet is shown as the current, done version (rule 3).

**Best features to film:**
- **Hash-chained settings history** (`#/config-versions`, fresh): '5 in the list', 'The chain of 5 versions is sound.', versions 4 (12 October 2026 Head office wording), 3 (15 September Documents read switched on), 2 (24 August Idle time-out set to 8 minutes), 1 (3 August First setup)
- **Read-only audit of settings** (`#/config-versions`, fresh): Each row has a hash, e.g. 2ef54d6d95, 6296a6e303, 3d7fbb8d50

### Named connectors (named accounting-system connectors) (`connectors`): partly, prep
_Prep: open the first connector, click Demo run (adds a run log row dated 27 October 2026 by Fatima Al Ketbi)._

**Screens that break the rule:**
- `#/setup/connectors`: Fresh: all 8 rows 'Not run yet' and 'No run' (rule 1).
- `#/setup/connectors/<first connector>`: After 'Demo run': 'No journal is posted in these dates, so a fictional sample of two journals is used.' with Journals 2, Records 5, Debits AED 16,500.50 = Credits AED 16,500.50: balanced but not tied to the books' headline figures. After the story the file may use real journals (not checked).

**Best features to film:**
- **Connector demo run** (`#/setup/connectors/<first connector>`, prep): Click 'Demo run': 'Made <connector>-journals-2026-10-01-to-2026-10-31.csv: 5 records. It reads back with debits equal to credits.' Debits AED 16,500.50, Credits AED 16,500.50
- **Supplier file check with faults** (`#/setup/connectors/<first connector>`, prep): 'Use a sample with faults' then 'Check the file': '3 problems found. Nothing is imported.' Row 3 not-an-email, Row 4 'The code is used twice' SUP-001, Row 5 name empty
- **Account mapping to the client's chart** (`#/setup/connectors/<first connector>`, fresh): 16 accounts (1090 ... 5220) with 'Taken from Starter', Save row buttons

### Data import (people and opening balances) (`dataimport`): partly, fresh
_Film #/setup/data/import (it is in the setup module). #/dimport itself is empty._

**Screens that break the rule:**
- `#/dimport`: 'Batches standing 0 / Batches rolled back 0 / People held by imports 0 / People with opening balances 0 / No batch has been committed yet.' (rules 1, 2). 'Import the ready rows' did not change it when I clicked it on #/setup/data/import.

**Best features to film:**
- **Dry-run of a 12-row people file** (`#/setup/data/import`, fresh): '12 rows read: 4 ready, 3 to review, 5 to fix. Checked 27 Oct 2026.' Khalid Al Nuaimi Ready; Omar Farouk Review Basic salary; James Whitfield Review Leaving date; Rafiq Hossain Fix before import Employee number; Juma Al Zaabi Fix IBAN
- **Sample file download** (`#/setup/data/location`, fresh): 'Import sample: The 12-row file the import screen checks.' 'People with access: 12 users'

### Desk (about 30 small one-purpose helper pages: access, agency, asof, bonus, building, cashflow, concierge, courier, cover, ct-flags, dates, dup-work, equity, focus, fuel, hiroi, ip-leak, landing, midday, paste, policy-gap, quota, remit, residence, safety, space, table, trees, vendors, week) (`desk`): partly, fresh
_Also fine fresh: access (7 systems open, James Whitfield left 15 Oct, 'Late: access still open'; Mark all 7 closed gives 'All closed'), asof (30 people, AED 614,000.00 basic, 457,125.00 EOS), courier (3 paper letters due 30 Oct, 2 Nov, 5 Nov), dup-work (11 items, 2 pairs), concierge/table/trees/paste/dates (interactive, empty until typed). Not film: quota, bonus, remit, safety, ip-leak, landing, midday, policy-gap, cover without prep._

**Screens that break the rule:**
- `#/desk/ip-leak`: '16 steps open', '16 Steps past due', James Whitfield 'Past due 8 October 2026' ... 'Past due 18 October 2026' on every step (rule 3).
- `#/desk/landing`: HR: Kavya Iyer 'Next: Housing and schooling help ... due 15 October 2026', '2 late' (rule 3). Employee view: 'No new starters ... nothing for you here' (rule 1).
- `#/desk/midday`: 'mohre.gov.ae, read on 30 November 2026' is after the demo day (rule 3); '0 Days with a step recorded' until HR records one.
- `#/desk/policy-gap`: 6 of 9 comparisons read 'Not compared yet: no records to read' (rule 1).
- `#/desk/cover`: Open tasks proposed for cover are dated 'Reconcile yesterday's settlements 26 October 2026', 'Release outgoing payments before cut-off 27 October 2026' (rule 3); '0 Cover booked'.
- `#/desk/quota`: Fresh: 'Target not entered', 'Not entered', 'No target has been entered for this period', '0 AED 0.00 Quotes won' (rules 1 and 2). Needs prep: click 'Use the sample figures'.
- `#/desk/bonus`: '0 Drafts / 0 Waiting for sign-off / 0 Signed off', 'No drafts yet' (rules 1, 2). Needs prep: save a draft.
- `#/desk/remit`: 'None saved', 'My instructions Nothing here', '0 People using it' (rules 1, 2). Needs prep: save an instruction as Employee.
- `#/desk/safety`: '0 of 4 You have confirmed', 'Confirmed: 0 of 30' on all four (rule 2). Needs prep: tap 'I have read this'.
- `#/desk/agency`: 'AED 0.00 Fee on hold' (rule 2) until 'Hold the fee' is clicked (then AED 4,992.00).
- `#/desk/hiroi`: 6 of 9 departments show 'Not given' for revenue per head until 'Use the sample figures' (only 3 filled).
- `#/desk/focus, #/desk/week`: Focus: 'My focus blocks / Nothing here'. Week: 'Saved minutes / Nothing here', '0 Done' (rule 1).
- `#/desk/cashflow`: 'Alert margin AED 0.00 / Not set yet', 'Expected receipts AED 0.00' for 30 Nov and 30 Dec (rule 2, mild; the file amount ties: 4,782,375.00 − 908,430.94 = 3,873,944.06, and after the story 933,730.94 gives 3,848,644.06).
- `#/desk/space`: '26.5 Average desks needed a day' but the weekday table (30,30,30,30,13) averages 26.6 (rule 4, small).

**Best features to film:**
- **Outsourced vendors, shortfall and proposed deduction** (`#/desk/vendors`, fresh): '2 Vendors, 1 Below the agreed share, 112 Hours short, AED 3,528.00 Proposed to finance'; Brightline 884 of 912 hours 96.9 in 100 (28 short); Sentinel Security 828 of 912, 90.8 in 100 (84 short). 28 + 84 = 112 ties.
- **Share plans (equity)** (`#/desk/equity`, fresh): '5 Holders, 1,550 units granted, 810 units vested, AED 97,200.00 vested value' at AED 120.00 a unit; Khalid Al Nuaimi 600/412/AED 49,440.00; pool AED 240,000.00 shares add up
- **Days outside the UAE** (`#/desk/residence`, fresh): '4 People to look at, 1 at or over the limit, 9 trips'; Youssef Adel 188 days 'Over the limit by 8'; Moza Al Kaabi 154 days, 26 left, 'On a trip now' (79 days so far); Maria Santos 125
- **Fuel card fills** (`#/desk/fuel`, fresh): '12 Fills this month, 2 To look at, 6 of 6 Cars that agree with the statement'; Zephyr Compact 22 Oct AED 70.00 no driver on record; Nimbus Aura 7 Oct AED 220.00 second fill within two days
- **Payroll cash-flow forecast** (`#/desk/cashflow`, story): 'Cover looks sufficient', payroll file AED 933,730.94 against cash AED 4,782,375.00 (balance 4,750,000.00 + receipts 32,375.00), cover after AED 3,848,644.06; three pay dates 30 Oct, 30 Nov, 30 Dec all 'Covered'
- **Building and energy** (`#/desk/building`, fresh): '4 Zones, 19 Days read, 10188 Energy used (kWh)' (4556+2968+1430+1234), 'B3 Project floor used under 30% of its seats on Wednesdays, Thursdays, Fridays'
- **Corporate tax flags** (`#/desk/ct-flags`, fresh): '8 Expense lines read, 6 Lines to look at, AED 3,017.16 Portion to look at': Fines AED 1,650.50, Entertainment 616.66, Gifts 750.00 (adds up)
- **Agency placements with fee hold** (`#/desk/agency`, prep): Click 'Hold the fee' on Rana Haddad: 'AED 4,992.00 Fee on hold', 'Held.'; Kavya Iyer '68 days left' to 3 January 2027, fee AED 4,320.00

### Fleet: company cars and traffic fines (`fleet`): partly, fresh
_HR/GM list screens are fresh-good; report and GM fines need the one-minute pay-by-company + sign-off prep (not the standard story). No bank-flavoured wording; company cars are in Executive office / Operations cost centres._

**Screens that break the rule:**
- `#/fleet/fines`: As General manager (fresh and again after the standard story): 'To sign off' default shows '0 of 10 / No results / Nothing here / No fines to show.' Breaks rule 1. GM sees a row only after HR clicks 'Pay by company' on a fine (prep) and before signing it.
- `#/fleet/report`: Fresh and after the standard story, the whole 'Fines paid' column is AED 0.00 on every car and every driver (and the last car, Abu Dhabi 3 09175, is all 0.00). Breaks rule 2. Fills only after prep: HR 'Pay by company' on fine-001, GM 'Sign off' (then Abu Dhabi 12 61794 shows Fines paid AED 600.00, total 3,690.00).
- `#/fleet/report`: Row Abu Dhabi 12 61794 does not add up: Fuel 1,440.00 + Service and repair 1,450.00 + Tolls and parking 20.00 = 2,910.00 but Total shows 3,090.00 (180.00 unexplained; the other 6 rows add up). (A seventh cost line, probably Other, is not a column.) Breaks rule 4. Also Fuel by car sums to 8,005.00 but by driver to 7,855.00 (150.00 has no driver). Breaks rule 4.
- `#/fleet/reminders`: Three of ten reminders are dated before 27 Oct 2026 and sit at the top as reminders: 'Service: Abu Dhabi 9 15927 ... 18 August 2026 Past', 'Registration (Mulkiya): Abu Dhabi 9 15927 ... 15 October 2026 Past', 'Service: Abu Dhabi 12 61794 ... 20 October 2026 Past'. Labelled Past, but rule 3 (past-dated items against the demo day). Film from the 2 days / 9 days rows down.
- `#/fleet/vehicles`: Abu Dhabi 9 15927 (In the workshop) shows 'Registration ends 15 October 2026' (before the demo day); its record says 'next [service] by 18 August 2026'. Rule 3. Also Jose Reyes' car (12 61794) record on #/fleet/mine: 'next by 20 October 2026'. Rule 3.
- `#/fleet/fines`: Fine 'Not keeping a safe distance' dated 1 June 2026, 22:10, 'No driver on record', status New: deliberate story (HR picks a driver) but it is a 5-month-old item shown as open. Minor rule 3.

**Best features to film:**
- **Company cars list** (`#/fleet/vehicles`, fresh): '8 in the list'; chips On the road 7, Not held 1, In the workshop 1, Disposed 1, All 8; rows e.g. Abu Dhabi 12 48213, 2023 White Nimbus Aura, Khalid Al Nuaimi, In service, registration and insurance both 2 October 2027, 27 850 km; Abu Dhabi 7 30571, 2022 Grey Vista Terra, Rashid Al Falasi, 45 260 km. Film HR or GM (both fresh-good). Skip the workshop row.
- **Traffic fines, found driver and notified** (`#/fleet/fines`, fresh): HR, '8 of 10' To act on: Exceeding the speed limit, Abu Dhabi 12 61794, 12 October 2026 14:20, Jose Reyes, AED 600.00, 4 points, Driver notified; 7 30571 Rashid Al Falasi AED 700.00; 5 22046 Nimal Perera AED 300.00 and AED 400.00; 9 15927 Rafiq Hossain AED 800.00. Fines sum to AED 4,300.00 and equal the 'Fines open' column of the report.
- **Fine record: who drove, told in the app** (`#/item/fine/fine-001`, fresh): 'Abu Dhabi Police notice ADP-26-0041837 ... on 12 October 2026, 14:20'; 'Found by the system: Jose Reyes held Abu Dhabi 12 61794 from 2 June 2026, 09:15 until now'; Driver told 'In the app on 14 October 2026'; Amount AED 600.00; due 13 December 2026; early-payment window ends 5 November 2026; buttons Pay by company / Propose recovery / Dispute.
- **Pay by company then General manager sign-off** (`#/item/fine/fine-001`, prep): Prep (about 20 seconds, no story needed): HR clicks 'Pay by company' on fine-001; General manager sees 'Fleet: 1', 'To sign off 1' row AED 600.00 'Waiting for sign-off'; after Sign off the page says 'Paid by company' and 'Payment by the company signed off by Khalid Al Nuaimi on 27 October 2026. Finance pays it; nothing is paid by this page.'
- **Cost per car and per driver** (`#/fleet/report`, prep): After the pay-and-sign-off prep: Abu Dhabi 12 61794 Fines paid AED 600.00, Fines open AED 400.00; Jose Reyes Fines paid 600.00. Rows that add up: Abu Dhabi 12 48213 1,185.00+1,280.00+16.00 = 2,481.00 (same as 'Cost so far AED 2,481.00' on its car page); 7 30571 total 3,032.00. Avoid the 61794 row (180.00 gap) or accept it. Also the 'Manual steps before 24, after 5' block.
- **Early-payment windows and papers coming due** (`#/fleet/reminders`, fresh): '10 of 10': Early-payment window fine ADP-26-0042059 29 October 2026 (2 days); Insurance Abu Dhabi 5 22046 Orbit Cargo van 5 November 2026 (9 days); Registration Abu Dhabi 12 61794 17 November 2026 (21 days); Driving licence Nimal Perera 6 December 2026 (40 days). Crop away the top three Past rows.
- **My car and fines (driver view)** (`#/fleet/mine`, fresh): Manager Arjun Menon: 2024 Black Vista Terra, Abu Dhabi 12 70388, leased from Gulf Fleet Leasing until 31 July 2028, 19 980 km on 25 October 2026, fine 'Exceeding the speed limit, 14 September 2026' AED 500.00, tolls AED 4.00 and AED 16.00. Employee Jose Reyes sees his AED 600.00 fine and tolls 12.00/4.00/4.00 (ties to 20.00 on the report).

### Home, notices, tasks (`home`): partly, fresh
_Best opening scene of the reel. Tasks as HR in fresh state shows one overdue row, so film Tasks as GM after the story._

**Screens that break the rule:**
- `#/home/tasks`: HR manager fresh: 'Residence visa and Emirates ID application: Kavya Iyer ... Was due 19 Oct 2026, 8 days ago / Overdue' (rule 3). The same list as GM after the story has 9 open tasks, none overdue, so film it as GM.
- `#/home`: Minor tie: 'Net pay to 31 people ... 29 at work today' while #/time-off/today says '28 of 30 in' (rule 4, not on camera if you stay on Home).

**Best features to film:**
- **Pay-day Home, whole run** (`#/home`, fresh): '4 waiting for you', '2 bank details are missing', AED 933,730.94, 29 ready / 2 need bank details, salary file AED 908,430.94 + held AED 25,300.00 = 933,730.94, 'pays on 30 Oct in 3 days'
- **Net pay trend and why it moved** (`#/home`, fresh): Jun 950,483.33; Jul 951,568.49; Aug 951,941.67; Sep 953,400.00; Oct 933,730.94; '−AED 19,669.06 net against September'; James Whitfield Left −22,141.93; Kavya Iyer +5,787.10; Ayesha Siddiqui −4,950.00
- **Home after sign-off** (`#/home`, story): GM: 'Sign-off recorded Khalid Al Nuaimi 27 October 2026 at 09:42', 'Open the salary file', '31 ready', AED 933,730.94 in the file, 'Held out None'
- **Pay day fix list** (`#/home`, fresh): 'What stops pay comes first': Priya Nair Bank details missing; Juma Al Zaabi Bank account number has a typo; Jose Reyes Overtime above the daily limit; Ayesha Siddiqui Loan deduction capped
- **Notices** (`#/home/notices`, fresh): '6 in the list': October salary date and cut-off (15 Oct, pinned), Annual review 2026 is open (1 Oct), Fire drill 4 Nov 10:00 (22 Oct), UAE National Day expected 2 and 3 Dec
- **Tasks as GM** (`#/home/tasks`, story): '9 in the list': hiring request AML analyst, budget change Relationship manager, 7 self-assessments due 4 Dec 2026, 'in 38 days'

### Company intranet (news, pages, directory) (`intranet`): partly, fresh
_Only the directory is filmable fresh; news needs a 20-second prep._

**Screens that break the rule:**
- `#/intranet`: 'Nothing here / No news is addressed to you now.' (rule 1)
- `#/intranet/pages`: 'Nothing here / No page is addressed to you yet.' (rule 1)
- `#/intranet/manage`: 'No news written yet.' (rule 1)

**Best features to film:**
- **People directory** (`#/intranet/directory`, fresh): '30 people' with name, job title, department, location, work e-mail and phone, e.g. Aisha Al Marri Relationship manager, Corporate banking, aisha.al.marri@zarqan-demo.test, +971 4 000 0013; 'No pay and no personal details.'
- **Write and publish news** (`#/intranet/manage/new`, prep): Prep as HR: type Title and Text, 'Save draft', 'Publish'; then #/intranet shows 'Fire drill on Thursday / New Published 27 October 2026'

### IT requests, stock and equipment (`it`): partly, fresh
_Four of four main screens are fresh-good except the report's turnaround/zero rows. Role: IT manager (also HR/GM). No story needed._

**Screens that break the rule:**
- `#/it/report`: Turnaround column reads '0.0 days' for New equipment (2 delivered), Access, Printer and Other, and 'none yet' for Replace faulty equipment (0 0 0 0). Rule 2 (0.0 days against delivered requests) and rule 1 (zero row). By status: Waiting for sign-off 0, Ready to collect 0, Returned with a comment 0, Withdrawn 0. Counts tie (by type: 8 requests, Open 2, Delivered 5, Declined 1; by status Delivered 5, Declined 1, Ready to order 1, Ordered 1).
- `#/it/report`: 'Committed to equipment: AED 1,770.00' could not be tied to any other screen (stock reserved value is much larger); unverified, rule 4 risk.
- `#/it/stock`: All 14 rows say Status 'Enough'; the intro promises 'Items at or below their reorder level are flagged' but nothing is flagged, so the low-stock note cannot be filmed. Not a rule break.
- `#/it/requests`: Only the 2 'To fulfil' rows show by default ('2 of 8'); the 6 Done rows need the Done/All chip. Not a rule break.

**Best features to film:**
- **IT home with open fulfil tasks** (`#/`, fresh): As IT manager: 'One connection is failing', Connections 1 of 2 failing, API keys 2 read only, Data import 4 of 12; To do: 'Fulfil: Software or licence for Priya Nair', 'Fulfil: New equipment for Rafiq Hossain'.
- **Requests queue** (`#/it/requests`, fresh): 'For IT: 2'; To fulfil 2, Done 6, All 8. Rows: Software or licence: PDF editor licence, Priya Nair, 'Ordered, expected 4 November 2026', Owner Vikram Rao, Technician Layla Mansour, Class A, needed by 30 October 2026; New equipment: Aria USB headset, Rafiq Hossain, Ready to order, Dev Malhotra, needed by 30 October 2026.
- **A request with its 5-step status** (`#/it/requests/ask-38`, fresh): New equipment, Aria USB headset for Rafiq Hossain, Payments officer, ZB-0018; since 22 October 2026; Class A, low cost; 'The stock is held for it already'; steps Waiting for sign-off, Ready to order, Ordered, Ready to collect, Delivered; Deliver to Head office, Abu Dhabi. (A supplier-invoice upload panel sits on top of the page: crop it.)
- **Stock on the shelf** (`#/it/stock`, fresh): '14 of 14': Nimbus 14 standard laptop in stock 8, reserved 2, available 6, reorder level 4, AED 4,200.00; Nimbus 16 performance laptop 3, AED 6,800.00; Keyra wireless set 14, AED 180.00; Aria USB headset 9, reserved 2, AED 260.00.
- **Equipment records with asset tags** (`#/it/assets`, fresh): '53 of 53', Due for replacement 20 (count of 'Old, replace' rows = 20): ZB-LAP-1000 Nimbus 16 performance laptop, ZS-LAP-16-100000, Khalid Al Nuaimi, since 1 January 2019, Old, replace; ZB-LAP-1024 Nimbus 14 standard laptop, Kavya Iyer, 5 October 2026, Held; ZB-MON-2001 Vista 27-inch monitor, Vikram Rao, 25 September 2026.
- **Requests report by type and status** (`#/it/report`, fresh): '8 requests'; New equipment 4 (Open 1, Delivered 2, Declined 1), Software 1 open, Access 1 delivered; By status Delivered 5, Ready to order 1, Ordered 1, Declined 1; 'Before: 9 manual steps. After: 4.' Film the By type block only, not the Turnaround column.

### My space (self-service) (`me`): partly, fresh
_Film as Employee (Jose Reyes) or Manager (Arjun Menon). Avoid leave, expenses, incident, clock and attendance as Manager._

**Screens that break the rule:**
- `#/me/leave`: Manager and employee: 'Booked and waiting / No requests yet' while #/me/requests lists 'Annual leave 15 Oct – 16 Oct Booked' and 'Annual leave 8 Sep – 12 Sep Booked' (rules 1 and 4).
- `#/me/expenses`: 'Empty / Nothing here yet / No claims yet.' (rule 1)
- `#/me/report-incident`: 'Empty / First use / Nothing here yet' (rule 1)
- `#/me/attendance + #/me/clock`: Manager (Arjun Menon): attendance grid shows '27 ✓ Present' and timecard '27 October Present 08:05 to 17:05', but Clock says 'You have not logged attendance today.' (rule 4). Employee view is consistent ('27 No record').
- `#/me/documents`: Manager (Arjun Menon): 10 documents, three residence visas and four Emirates IDs for one person, which does not read as one person's file (rule 4).
- `#/me/appraisal, #/me/profile`: Manager: pages are 157 and 48 characters, essentially a header only (thin).

**Best features to film:**
- **My payslips, ten months** (`#/me/payslips`, fresh): Employee Jose Reyes: October 2026 'Payday 30 Oct' AED 12,450.00, Sep 12,200.00, Aug 12,241.67 ... Jan 12,200.00; Manager Arjun Menon October AED 43,600.00
- **My KPIs with at-risk goal** (`#/me/kpis`, fresh): Manager: 'Payments sent before the daily cut-off 61% against a target of 99% At risk'; 'Reconciliation breaks cleared in 2 days 86% against a target of 95% On track'; '13 in the list'
- **Team probation and appraisal** (`#/me/team-reviews`, fresh): Manager: '4 in the list', Jose Reyes and Rafiq Hossain 'Waiting for your rating, Suggested 4', Shamma Al Zaabi and Nimal Perera 'Not started', due 4 Dec 2026
- **Documents to sign** (`#/me/sign`, fresh): Manager: '2 to sign': Policy acknowledgement Leave and absence policy; Health and safety policy; signed history (Warning letter 12 August, Loan agreement 20 May)
- **My documents with expiries** (`#/me/documents`, fresh): Employee Jose Reyes: Residence visa and Labour card '8 November, in 12 days / Check', 'Send your residence visa papers to HR. Due 1 Nov 2026, in 5 days.', Emirates ID 6 May 2027, Passport 15 August 2027
- **My requests and letters** (`#/me/hr-requests`, fresh): Manager: '6 in the list': Annual home-leave ticket Booked, Printer problem Done: signed off, Mobile number Record updated, Proof of employment Issued
- **Request something (letters catalogue)** (`#/me/ask`, fresh): HR: Salary certificate 'about 2 working days', Proof of employment, Bank letter, Visa or embassy letter, Access or a role change 'about 3 working days'
- **Employee Home to payslip tie** (`#/home`, fresh): Employee Home 'Your net pay AED 12,450.00' equals payslip, parallel run and rule-change figures

### Error monitoring (IT seat) (`monitor`): partly, fresh
_Only for the IT seat. GM sees 'This page is for HR'._

**Screens that break the rule:**
- `#/monitor/uptime`: 'Last check 27 October 2026 22:00' is later than the demo clock (09:00) (rule 3, mild).
- `#/monitor/rules`: 'Rule set version 0' and one rule; thin (346 characters).

**Best features to film:**
- **Grouped errors** (`#/monitor`, fresh): 3 errors: 'Cannot read properties of undefined (reading 'lines')' 4 times 22–27 Oct on /pay/:id (gm, hr); 'Timeout waiting for the list of lenders' 3; 'Failed to load a data chunk' 1; 'Alerts fired' 3
- **Uptime** (`#/monitor/uptime`, fresh): '94.4% of 36 checks were up'; 'From 26 October 2026 14:00, 2 checks down, up again 26 October 2026 18:00'

### Operations (attendance today, team today, schedules, shifts) (`ops`): partly, fresh
_Film Attendance today and Schedules; skip Tasks, Team today and Shifts._

**Screens that break the rule:**
- `#/time-off/tasks`: 'Overdue 8': 'Sign off the October pay run / Khalid Al Nuaimi / Overdue / 1 day overdue, 26 October' and seven more (rule 3); also contradicts Home 'Sign-off is due 28 Oct'.
- `#/time-off/team-today`: 'Overdue tasks 8', 'Sign off the October pay run Overdue'; chip 'Due today 30' but the department rows add to 38 due today (3+10+5+6+4+2+3+2+3) (rules 3, 4).
- `#/time-off/shifts`: Shows week '2 November to 8 November' as 'Published', '0 coverage gaps', 'AED 0.00 extra pay if published as it is' (rules 2, 3: future week already 'Published', zero total).
- `#/time-off/today`: 'Unexplained absence today (0)' and 'On leave 0, Remote 0' are zeros (minor); 28 of 30 in vs Home '29 at work today' (rule 4).

**Best features to film:**
- **Attendance today** (`#/time-off/today`, fresh): '27 October. 28 of 30 in': Present 26, Late 2, Absent 1, Not in yet 1; Late Omar Farouk 08:34 (34 min), Youssef Adel 08:21; Absent Nimal Perera; Missing punch 'A badge no one owns'; Overtime Rafiq Hossain 60 minutes
- **Attendance by team** (`#/time-off/today`, fresh): Retail and branches 8, Operations 5, Corporate banking 4, Credit and risk 3 ... each with punch time and In/Late
- **Weekly schedules** (`#/time-off/schedules`, fresh): '26 October – 1 November', 'Published', '30 on shift' Mon–Fri, '0 on shift' Sat and Sun, Day 08:00–17:00, Late 11:00–20:00, per department
- **My schedule** (`#/me/schedule`, fresh): Fatima Al Ketbi: this week 26 Oct–1 Nov, '27 October, today', next week 2–8 November, Published
- **My shifts** (`#/me/shifts`, fresh): Roster 2–8 November, Day 08:00 to 17:00, Jose Reyes Late 11:00 to 20:00 on Thu 5 Nov
- **Meetings today** (`#/meetings`, fresh): See meetings module

### PRO (outside paperwork firm): cases and setup (`pro`): partly, prep
_Prep is HR clicking Share with PRO then Send to PRO (about 10 seconds), not the standard story. Figures tie (450.00 + 200.00 = 650.00; expired 6 Oct + 21 days = 27 Oct). Typing and delivery fee left blank in the walk._

**Screens that break the rule:**
- `#/people/papers/pro`: Fresh AND after the standard story: 'PRO cases / Empty / First use / Nothing here yet / Nothing is with the PRO. Open Documents expiring and choose Share with PRO.' Breaks rule 1. One click of prep fixes it.
- `#/pro/<token>`: The PRO's page before the PRO answers shows 'No comments yet.', 'Nothing attached yet.' and 'Total AED 0.00' (rule 1/2). Fine once the comment and quotation are entered in the walk below.

**Best features to film:**
- **Assigned PRO in Setup** (`#/setup/pro`, fresh): 'Assigned PRO: Gulf Gate Document Services', contact Hamdan Karim, cases@gulfgate-docs.example, +971 2 555 0142, handles Residence visa, Labour card, Emirates ID, Passport, Medical insurance, Establishment card; firm picker also lists Al Noor Business Setup and Meridian Cover Brokers.
- **Documents expiring (the feeder to the PRO)** (`#/people/papers/expiring`, fresh): '24 in the list'; chips Expired 4, 30 days 8, 60 days 6, 90 days 6 (sum 24); Maria Santos Passport 6 October, Expired 21 days ago; Rafiq Hossain Medical insurance 15 October, Expired 12 days ago; Jose Reyes Residence visa 8 November, 12 days left; Zarqan Demo Bank Trade licence 30 November, 34 days left; every row has 'Share with PRO'.
- **Share with PRO sheet** (`#/people/papers/expiring`, prep): Prep: click 'Share with PRO' on the first row. Sheet: case PRO-2026-0001, Passport renewal support, Maria Santos, passport ends 6 October (expired 21 days ago), required documents (2 on file, 2 Missing), reminders 31 October, 2 November, 4 November, an email preview to Hamdan Karim with the case link; 'Needed by 3 November'. After Send the row reads 'With PRO: Gulf Gate Document Services, since 27 October'.
- **PRO cases list** (`#/people/papers/pro`, prep): After the share: '1 in the list'; Maria Santos · Passport renewal support · PRO-2026-0001, Gulf Gate Document Services, needed by 3 November, status Shared (later 'Quotation signed off').
- **The PRO's own page and quotation** (`#/pro/<token> (button 'Open as the PRO (demo)')`, prep): Slim page, 'This link opens only this case.', progress Shared > Seen by PRO > Quotation received > Quotation signed off > In progress > Documents returned > Closed; PRO adds comment 'Started the application.', requests an authorisation letter, sends quotation: Government fees 450.00 + Service fee 200 = 'Quotation, AED 650.00', promised 10 days, 'Waiting for the bank'.
- **HR reviews and signs off the quotation** (`#/item/pro/<case> (button 'Back to the bank (demo)')`, prep): Case header 'Passport renewal support, Maria Santos, PRO-2026-0001', status 'Quotation received', then 'Sign off quotation' turns it 'Quotation signed off'; Requests tab has a drafted reply and 'Send letter'.

### Data residency (`residency`): partly, prep
_Prep: a select, a note and one click as HR._

**Screens that break the rule:**
- `#/residency`: Fresh: 'Setting Not stated / Where it runs Nothing written. / Recorded by Not recorded yet. / History No changes yet.' (rule 1)

**Best features to film:**
- **Record where data is kept** (`#/residency`, prep): Choose 'Hosted in the UAE by the company's chosen provider', type a note, 'Record the setting': 'Recorded by Fatima Al Ketbi, 27 October 2026', History 'Fatima Al Ketbi recorded: ...'
- **Hosting notes** (`#/residency`, fresh): 'The demonstration host is not for client data.' two run modes, Postgres 16

### Second step (code before sensitive actions) (`second-step`): partly, fresh
_Turn it on (toggle) before the story to show the step during sign-off; not tried._

**Screens that break the rule:**
- `#/second-step`: 'Ask for a second step / Off', 'Challenge log / No code has been asked for yet.', 'Changes / Nothing has been changed yet.' (rule 1)

**Best features to film:**
- **Which actions ask for a code** (`#/second-step`, fresh): Pay run sign-off (the pay-run sign-off actions); Bank detail change; Salary change; Sending a payment or a pay file; Month-end sign-off; Changing the sign-off chain
- **Window and limits** (`#/second-step`, fresh): Minutes a passed code stays fresh (1 to 480), wrong codes before a lock (2 to 10), lock minutes (1 to 120); 'The demo clock reads 09:00.' Move on 5 / 15 minutes

### Setup (rules, structure, access, privacy, connections, migration) (`setup`): partly, fresh
_About 55 screens, about half filmable. Pick the eight above; avoid erp/gl, structure/documents, the four 'Not connected' pages, auditor._

**Screens that break the rule:**
- `#/setup/erp/gl`: Header 'Accounting / All mapped' and 'Every account that journals touch has a client account.' but all 16 rows read 'Not mapped'; after the story the header says '6 not mapped ... Journals touch 6 accounts; 6 have no client account' against 16 listed rows (rules 1 and 4).
- `#/setup/structure/documents`: 'Reminders on 10 August 2026 and 9 October 2026. Both are already due.' and '22 October 2026. Both are already due.' (rule 3).
- `#/setup/erp/erp`: 'ERP connection / Not connected' 188 characters, only two links (rule 1).
- `#/setup/structure/jobs, #/setup/structure/kpis`: Header and one sentence only, 127 and 104 characters (thin).
- `#/setup/more/calendar, email-in, whatsapp, erp/teams`: Every switch 'Off', 'Not connected', 'Changes / Nothing here / No changes yet.' (rule 1).
- `#/setup/auditor`: 'Auditor access / No auditor' (rule 1).
- `#/setup/access/review`: Last sign-in 'Rashid Al Falasi 27 Oct 2026, 10:55' and 'Fatima Al Ketbi 27 Oct 2026, 09:50' are later than the demo clock 09:00 (rule 3, minor).
- `#/setup/rules/wps`: Fresh '30 of 31 ... Held out 1 person' differs from Home '2 need bank details' (one is a typo case); after the story '31 of 31, No one' (consistent). Fresh figure is a hold-out count, not a break.

**Best features to film:**
- **Rule change preview** (`#/setup/rule-change`, fresh): 'Overtime uplift: day 25% to 30%, night 50% to 60%' ... 'The run's net pay moves by +AED 47.76'; Vikram Rao 54,816.41 to 54,854.17 (+37.76), Jose Reyes 12,450.00 to 12,460.00 (+10.00); Whole run 933,730.94 to 933,778.70 (+47.76); 31 people, 2 change, 29 same. Ties.
- **Parallel run against the old system** (`#/setup/migration/parallel`, fresh): '12 people in the file: 6 match exactly, 6 differ'; ours AED 375,630.94 vs old AED 396,031.68 (both add up); James Whitfield 20,758.07 vs 42,900.00 −22,141.93; Omar Farouk +2,000.00; Vikram Rao +94.40
- **Pay calendar for October** (`#/setup/rules/calendar`, fresh): Cut-off 22 Oct, Sign off by 28 Oct, Salary file sent 29 Oct, Payday 30 Oct, salary due by the rule 1 Nov
- **Data import dry run** (`#/setup/data/import`, fresh): '12 rows read: 4 ready, 3 to review, 5 to fix. Checked 27 Oct 2026.' with per-person results (Omar Farouk Basic salary, James Whitfield Leaving date, Priya Nair IBAN, Juma Al Zaabi IBAN)
- **Users and roles** (`#/setup/access/users`, fresh): '12 people hold a role beyond Employee. 18 other people sign in with the Employee role only.', second step on for 9 of 12; Roles page: Employee 30, Line manager 5, HR manager 1
- **Who signs what** (`#/setup/who-signs`, fresh): '15 in the list': Salary certificate: HR manager (Fatima Al Ketbi), then General manager (Khalid Al Nuaimi), 2 working days
- **Data requests with due dates** (`#/setup/privacy/requests`, fresh): '3 in the list': Maria Santos Access 5 November 'Due in 9 days', James Whitfield Erasure 17 November 'in 21 days', Moza Al Kaabi Correction 20 November 'in 24 days'
- **Pay rules: deductions and end of service** (`#/setup/rules/deductions`, fresh): Deductions together 50%, overpayment 20%, court debt 25%, violation 5%; EOS 21 days a year first five years, 30 after

### Tasks (to-do model on Home, My tasks, Team tasks) (`tasks`): partly, fresh
_Film My tasks or GM tasks after the story._

**Screens that break the rule:**
- `#/time-off/tasks`: 'Overdue 8': 'Sign off the October pay run ... 1 day overdue, 26 October' (rule 3).
- `#/home/tasks`: HR: 'Was due 19 Oct 2026, 8 days ago / Overdue' (rule 3).

**Best features to film:**
- **My tasks (HR)** (`#/me/tasks`, fresh): '5 in the list': Review joiner checklists 'Due today 27 October', Plan the appraisal timeline 28 Oct, Renew the expiring visas 31 Oct, Answer the probation reviews 6 Nov, given by Khalid Al Nuaimi
- **My tasks (Employee)** (`#/me/tasks`, fresh): Jose Reyes '3 in the list': Reconcile yesterday's settlements due today, Release outgoing payments before cut-off 28 Oct, Clear the payment exception queue 1 Nov
- **GM tasks after sign-off** (`#/home/tasks`, story): '9 in the list', 'Open 9, This week 2, Later 7', none overdue
- **All staff tasks, counts tie** (`#/time-off/tasks`, fresh): '120 in the list', Open 113 + Done 7 = 120, Due today 38

### Temp staffing: agencies, temps, hours, invoice check (`tempstaff`): partly, prep
_Entirely typed-in demo (no seed); names above are mine ('Demo Temp One'), pick nicer ones. About 12 form steps (see e2e/tempstaff.spec.ts). IT manager sees no pay. Plausible only as a short 'prep' scene; filmed figures tie._

**Screens that break the rule:**
- `#/tempstaff`: Fresh and after the story: 'No agency is registered yet.' (rule 1). Workers: 'No temp is added yet.' Timesheets: 'No timesheet for this week yet.' Invoices: 'No agency is registered yet.' Everything is empty until the presenter types in an agency (no seed data).
- `#/tempstaff/schedule`: Even after prep, the default week (26 October 2026 to 1 November) shows 'Temps: 0 ... Nobody is scheduled.' for all 7 days (rule 1). Film the previous week (19 October), which shows 'Temps: 1' on 19 October and 'Nobody is scheduled.' on 20 to 25 October.
- `#/tempstaff/invoices`: Before the agency's total is entered: 'Agency invoice total Not recorded / Difference Not recorded' (rule 1).
- `#/tempstaff/sheets`: After prep a footer line still reads 'Nobody is scheduled this week at your site.' (current week).

**Best features to film:**
- **Register an agency and record the licence check** (`#/tempstaff`, prep): Prep (typed): agency 'Zarqan Demo Staffing', licence 'LIC-DEMO-0001'; after Record a check the card reads 'Zarqan Demo Staffing · AGY-0001 / Can be scheduled', checked 27 October 2026 by Fatima Al Ketbi, check again by 27 October 2027, Status Active.
- **Add a temp at an agreed rate** (`#/tempstaff/workers`, prep): 'Demo Temp One · TMP-0001', Active, Agency Zarqan Demo Staffing, Trade Painter, Hourly rate agreed AED 12.50; banner 'Temps are not employees: they never enter payroll, the payslips or the head count.'
- **Week schedule by site** (`#/tempstaff/schedule`, prep): Press Previous week: 'Week of 19 October 2026', 19 October 'Temps: 1', Head office: Demo Temp One · Painter; day and site pickers (Head office, Khalidiya branch, Al Ain branch).
- **Timesheet sign-off** (`#/tempstaff/sheets`, prep): Previous week, 08:00 to 16:30 with 30 minute break: 'Demo Temp One · TS-0001 / Signed off / 8:00 h / Head office' with 'Take back the sign-off'.
- **Invoice check: hours x rate against the agency total** (`#/tempstaff/invoices`, prep): '19 October 2026 - 25 October 2026', Hours signed off 8:00 h, Expected invoice AED 100.00 (8 x 12.50), enter agency total 105.00 and INV-0001: Difference +AED 5.00; 'Mark ready for payables' needs a reason; 'Nothing is posted'.

### Workflow builder (`workflow`): partly, prep
_One request type only; needs 4 to 6 clicks as HR._

**Screens that break the rule:**
- `#/workflow`: Fresh: 'Expense claim / Fixed chain (no route built) / Steps: 0' and 'Every other type follows its fixed chain.' (rules 1, 2)

**Best features to film:**
- **Build a custom sign-off route for Expense claim** (`#/workflow`, prep): Per the e2e: open the route, 'Add a step', choose Who signs off, Applies when, Amount (AED); not run by me

### Audit trail (state slice only) (`audit`): no, fresh
_shell/feeder: slice and actions only, no screen of its own in this module; the audit trail screen (reports.audit) belongs to the reports module audited elsewhere._

### Labour: crews, papers and trades (`labour`): no, prep
_Not filmable on the Zarqan bank demo: the module is off and has no seed for it. Only the separate contractor tenant (?tenant=mirsal) is filled, and that is a different company._

**Screens that break the rule:**
- `#/labour/crews`: In the Zarqan Demo Bank demo all four routes show 'Labour: crews, papers and trades is not on for your company / HR switches modules on in Setup.' (module is sector 'sme' only). Rule 1.
- `#/labour/crews`: Even switched on (?on=labour): 'Empty / First use / Nothing here yet / No crew has been entered yet.'; trades '0 Trades, 0 People with a trade, 0 Held by one person only, 0 Nobody entered'; report is an empty table header. The crew seed exists only for the contractor tenant. Rules 1 and 2.
- `#/labour/papers`: On the contractor tenant (?tenant=mirsal, a different company, not Zarqan Demo Bank): 'Medical insurance 15 October 2026 Ended 12 days ago, Not booked' is a past-dated item shown as a to-do (labelled Ended). Rule 3, mild.

**Best features to film:**
- **Site crews (contractor tenant only)** (`#/labour/crews`, prep): Open with '?tenant=mirsal': '3 in the list', Crews 3, People 9, Papers ended or ending 3; Yard fabrication (lead Hana Al Rashdi, 3), Al Dhaid civil works (Rashed Al Naqbi, 3), Plant and lifting (Mahesh Iyengar, 3, '3 papers ended or ending, 3 not booked').
- **Trades cover** (`#/labour/trades`, prep): '?tenant=mirsal': 8 trades, 7 people with a trade, 5 held by one person only, 2 nobody entered (Electrician, Plumber); Steel fixer Hana Al Rashdi and Farah Yousuf 'More than one'; Carpenter Mouza Al Teneiji 'One person only'.
- **Crews report** (`#/labour/report`, prep): '?tenant=mirsal', As of 2026-10-27: Plant and lifting 3 people, 1 paper ended, 2 ending, 3 not booked; ties to the crews page (3 papers). Papers list '29 in the list': Ended 1, Ending soon 2, In date 26 (sum 29).

### Messaging channel (phone notices) (`messaging-channel`): no, fresh
_Everything starts off. A scene needs the employee to turn notices on and ask for a payslip (not tried)._

**Screens that break the rule:**
- `#/messaging`: 'Status / Off. You have not turned it on.' and 'Turn notices on first to ask the bot.' (rule 1)
- `#/messaging/log`: 'No message has been sent.' and 'Nobody has started.' (rule 1)
- `#/messaging/setup`: 'Messaging app (not connected)' and 'Demo channel: nothing is sent to anyone'.

**Best features to film:**
- **Notice types and demo channel** (`#/messaging/setup`, fresh): 'Payslip ready', 'Salaries sent for payment', 'Leave booked', 'Leave declined'; 'Messages never carry an amount'

### Photo privacy (`photo-privacy`): no, fresh
_Feeder for upload screens (profile photo, expense receipts); the own screen is a tester._

**Screens that break the rule:**
- `#/photo-privacy`: Fresh: 'Nothing here / No picture tried yet.' and '0 tried, 0 with a location removed' (rules 1, 2). Uploading a plain PNG gives 'Location found: no ... 1 tried, 0 with a location removed', still zeros.

**Best features to film:**
- **Explainer text** (`#/photo-privacy`, fresh): 'This protection is always on. It is not a setting.' Needs a JPEG that carries a location to show 'removed'; not tried

### Session (idle time-out, long-session notice) (`session`): no, fresh
_shell/feeder: dialogs only (idle warning after 8 minutes, session reminder); nothing to film without waiting. Setting visible on #/config-versions ('Idle time-out set to 8 minutes')._

### Cross-module wiring (CRM-sales, purchase-stock adapters) (`wiring`): no, fresh
_shell/feeder: adapters only, no UI. It feeds the CRM, Sales, Purchase and Stock screens, which other agents audit; no verdict of its own possible._
