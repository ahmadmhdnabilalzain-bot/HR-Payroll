STATUS: NOT DONE: the Latin detector still flags 30 strings on the Home seats (list below, with owners); Log arrival is left to the clock branch as briefed

# WALKFIX-9b: Arabic on Home, Checks and sign-in

Branch: claude/walkfix-9b-arabic (from claude/walkfix-9-arabic, 38309b5).

## Step 1: Home boards (done)

| File | Change |
|---|---|
| home/board/HomeBoard.tsx | reads useLocale; titles via t(K.boardCompanyTitle), t(K.boardTeamTitle) |
| home/board/words.ts | English `B` constant removed; K.nudge, K.nudged, K.hrFixingRow, K.teamAway, K.teamNoRecord |
| home/IssueRow.tsx | nudge, nudged, hrFixingRow via t(K.*); fill import removed |
| i18n/en|ar/home.ts | boardNudge, boardNudged, boardTeamAway, boardTeamNoRecord |
| home/inbox/team-today.ts | statusLine(): status line keyed for rows the clock does not decide (English text unchanged) |
| packages/demo-data/src/wp10.ts | TeamTodayRow gets clockTime (HH:MM or null); seed statusText kept |

Board words and tiles already read K.* through tr(); the board stayed English
only where the components used B.* constants and the seed's English status line.

## Step 2: "All" label and the Arabic chip templates (done)

| File | Change |
|---|---|
| home/extra/words.ts | `all` removed from X.cover, X.claim, X.kpi, X.grow; exported ALL_LABEL = "home.extraAll" |
| home/extra/Cover.tsx, MyExpenses.tsx, MyKpis.tsx, TeamReviews.tsx | filter "All" label is t(ALL_LABEL); useLocale added. The segment id stays "all" |
| i18n/en/home.ts | extraAll: "All" |
| i18n/ar/home.ts | extraAll: "الكل"; fixAll "الكل {count}" (was "الكل ({count})", the English form is "All {count}"); decAll "كل الأولويات: {count}" (was "كل الأولويات ({count})") |

Arabic only: the other words in X remain English (out of scope for this step).

## Step 3: HR chart month label (done)

| File | Change |
|---|---|
| home/NetTrend.tsx | already reads formatMonth / formatMonthName (chart labels, lines 89-147); no private list left. Checked, no edit |
| demo/data/pay.ts:41-46 | private MONTHS list removed; monthName uses formatMonthName(keyOf(m), "en") from i18n/format; a month outside 1-12 gives "" as before |

Note: the pay view records (demo/data/pay.ts) are built once, so their month
text stays the English name. Those strings are listed under "Left" below.

## Step 4: request labels and statuses (done)

Already keyed in the first part, with Arabic entries checked: change of
details (swRequests.kindChange), waiting (colWaiting), record updated
(wordRecordUpdated), air ticket (swIntelPay.depAirTicket), IT request
(swRecon.revItRequest), question to HR (swRequests.kindQuestion).

| File | Change |
|---|---|
| me/requests-model.ts:52-63 | "Letter" and "Expense claim" kinds via tr(); letter title and status via tr(LETTER_KIND_KEY / LETTER_STATUS_KEY) |
| people/requests/words.ts | LETTER_KIND_KEY and LETTER_STATUS_KEY added (same wording as the papers words) |
| i18n/en|ar/swRequests.ts | kindLetter, kindExpense, letterSalaryCert ... letterDeclined (16 keys) |

The papers screens still use LETTER_KIND and LETTER_STATUS in
people/papers/words.ts (English). See "Left".

## Step 5: checks before pay, detail sentences (done)

| File | Change |
|---|---|
| packages/demo-data/src/wpe-payroll-extras.ts:730-756 | ContractMismatch gets `reason` and `values` (formatted amounts); `text` kept |
| packages/demo-data/src/index types: demo/data/payroll-extras-types.ts | ContractMismatch re-exported |
| pay/gate/checks.ts | MISMATCH_KEY; detailParts (one keyed sentence per finding); not-full uses absence.checkNotFullNone / checkNotFullSome with {n} {m}; `detail` (plain text) field removed; labelKey on not-full, contracts, holds |
| pay/gate/Checks.tsx | detail rendered from detailParts or detailKey; notFull passes counts, not a translated sentence |
| i18n/en|ar/swPay.ts | gateLabelNotFull, gateLabelContracts, gateLabelHolds, gateDetailBasicDiffers, gateDetailBasicBand, gateDetailAllowances |

English output is unchanged (the English keys carry the same sentences).

## Step 6: K2 demo content (partly done)

Done, through the existing mechanism (labels-en.ts / labels-ar.ts, label()
in the app adapter):

| File | Change |
|---|---|
| packages/demo-data/src/roster-data.ts:52,57,80 | fullNameAr: James Whitfield "جيمس ويتفيلد", Jose Reyes "خوسيه رييس", Vikram Rao "فيكرام راو" (transliterations, NEEDS NATIVE REVIEW) |
| packages/demo-data/src/issues.ts | DemoIssue.titleKey (optional); Make carries titleKey; 10 static titles keyed: sick day in probation (and unpaid), overtime above the daily limit, loan deduction capped, payroll check, bank code not listed, bank account typo, bank details missing, final settlement, pension |
| apps/web/src/demo/data/adapter.ts (toIssue) | title = label(titleKey) when keyed, else both(title) |
| packages/demo-data/src/labels-en.ts, labels-ar.ts | issue.* keys (10), with Arabic |

Not done (K2 still English on Home, Checks or sign-in): meeting names;
request and ticket titles and ticket threads; change-field names
(CHANGE_FIELDS in wpe-requests.ts); the visa task (dynamic text in
wp10.ts); notice-001 title and text (HomeNotice has no bilingual shape;
notice text is built with dates); shift label "Head office" (ShiftTemplate
label, read as a string in clock/ClockCard.tsx); HR reason codes in
demo/data/pay.ts; document issue titles (built from the document kind);
the salary-file check title (SalaryFile()); and the issue reasons,
persona job lines, plan notes and other seeded sentences the detector finds
(see Step 7).

## Step 7: the Latin-word detector (red by design)

tests/unit/arabic-shell.test.tsx gains a describe block "no English words on
an Arabic page": Home for the employee, manager, HR, finance (employee with
finance_officer grant) and GM seats, Checks before pay (#/pay-run/gate) and
the sign-in page. Each draws in Arabic and must show no run of three or more
Latin letters in its visible text (text nodes joined with a space at each
element, so side-by-side boxes do not glue). Permitted tokens, each named in
the test with its reason: AED (currency code), IBAN (bank account standard),
WPS (Wage Protection System), MubinFlow (product name), e-mail addresses,
record codes letters-dash-digits (PR-0001, MT-0001). No other token was added.

The detector fails today. Latin words still on the Arabic pages (242 distinct,
seed content, from the run at this commit):

Persons' names without Arabic forms (not in the brief's three): Priya Nair,
Juma Zaabi, Arjun Menon, Rafiq Hossain, Jose Reyes, Nimal Perera, Emily Carter,
Maria Santos, Kavya Iyer, Grace Wanjiru, Omar Farouk, Lina Khoury, Youssef
Adel, Hamdan Dhaheri, Khalid Nuaimi, Sara Haddad, Hessa Mheiri, James
Whitfield, Fatima Ketbi, Ayesha Siddiqui, Shamma Zaabi, and others. The
controller decides whether these get Arabic forms: no token exists for names.

Seeded English sentences and labels (not in the list of step 6): issue
reasons, ticket threads, leave and request text, notice bodies, pension and
gratuity notes, the "Department cost" lines, pay-run and review wording.

The 242 words, sorted:
AML Abu Adel Air Annual Archive Arjun Ayesha Bank Branch Carter Changes
Compliance Corporate Crew Dec Department Dhabi Dhaheri Documents Done Due
Emergency Emily Emirates Every Executive Experience Farouk Fatima Finish
General Grace Haddad Hamdan Head Held Hessa Hossain Human Information Iyer
James Joined Jose Juma Kavya Ketbi Khalid Khoury Labour Left Lina Loan Log
Manager Managers Maria Medical Menon Mheiri Mobile Nair Nationals Net New
Nimal Nov November Nuaimi Oct October Officer Omar One Open Operations
Overtime Passport Payday Payments Pension People Perera Priya Rafiq Recent
Relationship Residence Review Reyes Santos Sara Send September Shamma
Siddiqui Sign Taxi The Trade UAE Vehicle Waiting Wanjiru Was Weekly What
Whitfield Youssef Zaabi above account add after ago analyst and annual
application arrival assessment bank banking belong biometrics budget card
certificate change clerk client code confirmed contact cost cut daily date
day days decision deduction details digit division does due equipment
expiring federal file for fund has held here hiring home hour hours include
insurance issued last leave licence limit line list manager may minute
minutes mistyped month nationals not note number off office officer once
one open out overtime ownership paid papers parking pay payment payslip
pension people planned probably problem rather recognition registration
renewal request residence resources return review routing run salary self
sent set sick signed soon stand still team technology than thanked thanks
the their this ticket unpaid usable visa visits wall whole without worked
working would yet you your

Note: the brief's permitted list does not cover these. "UAE" appears in
seeded sentences and is not on the list; it needs a decision too.

Tests: the existing seven-plus-ten screen tests in this file are unchanged
and pass (17 of 24 tests). The seven new detector tests fail, as designed.
tests/unit/payroll-extras.test.ts (part 1) is still weaker than the original
(see the earlier report); not changed here.

## Checks (step 1)

| Check | Exit |
|---|---|
| pnpm install --frozen-lockfile | 0 |
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 ("line length ok (max 80)") |
| apps/web vitest: home-board, home-inbox, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n (7 files, 75 tests) | 0 |
| apps/web vitest: tenant-words-follow (4 tests) | 0 |
| packages/demo-data vitest: wp10 (15 tests) | 0 |

## Checks (step 2)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: home-board, home-inbox, home-links, setup-home, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n, tenant-words-follow, desk-render (11 files, 111 tests) | 0 |

## Checks (step 3)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: home-trend-drivers, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n, and the pay view tests that import demo/data/pay (explain-figures, arabic-docs-g2, pay-effects-golden, exitdocs-page, pay-wp6, ledger, payslips-list) (13 files, 165 tests) | 0 |

## Checks (step 4)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: reflect-where, arabic-audit, arabic-parity, arabic-shell, i18n (5 files, 56 tests) | 0 |

## Checks (step 5)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: payroll-extras, hrflags, hrflags-render, pay-effects-render, payfx-cutoff-review, flow-render, figures, explain-figures, arabic-audit, arabic-parity, arabic-shell, i18n (12 files, 149 tests) | 0 |
| packages/demo-data vitest: wpe-payroll-extras (16 tests) | 0 |

Note on tests: tests/unit/payroll-extras.test.ts (from part 1) still asserts
the parameter, not the rendered sentence. Not changed here; see "Left".

## Checks (step 6 and 7)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| packages/demo-data vitest: issues, roster, labels tests (8 files, 91 tests) | 0 |
| packages/demo-data vitest: 22 files touching issuesOf / roster / fullNameAr | 0 (294 tests) |
| apps/web vitest: home-board, home-inbox, arabic-audit, arabic-parity, arabic-surfaces, i18n, hrflags, figures, payroll-extras, tenant-words-follow (10 files, 104 tests) | 0 |
| apps/web vitest: tests/unit/arabic-shell.test.tsx | 1 (7 new detector tests fail; 17 existing pass) |

## E2E (own port 4190, built from this commit)

| Spec | Project | Exit |
|---|---|---|
| e2e/arabic-rtl.spec.ts | desktop | 0 (17 passed) |
| e2e/arabic-rtl.spec.ts | phone | 0 (17 passed) |
| e2e/phone-no-sideways.spec.ts | phone | 0 (24 passed) |

Run with `node scripts/e2e-shard.mjs serve` (E2E_PORT=4190, E2E_BASE_URL set
to it), then `npx playwright test ... --trace off --workers=1`.
The golden files and e2e/golden were not touched or run.

## Arabic default-page lines that change (this branch)

- Home, manager: team status lines ("At work since {time}", "On leave",
  "Away, unpaid day", "No record today") now keyed; Arabic shows Arabic.
- Home, GM: "Nudge HR" button and nudge toast, and the HR-fixing line:
  keyed (Arabic entries added).
- Home, HR and GM: "All {count}" chip (Arabic "الكل {count}") and
  "All {count} priorities" (Arabic "كل الأولويات: {count}").
- Home, Fix list: ten issue titles now Arabic (issue.* keys).
- Filter lists (Cover, My expenses, My KPIs, Team reviews): "All" label
  Arabic ("الكل").
- My requests: "Letter", "Expense claim", letter kinds and statuses Arabic.
- Checks before pay: "People not paid in full", "Pay matches each contract",
  "Salary holds" labels; contract and not-full detail sentences Arabic.
- People named Jose Reyes, James Whitfield and Vikram Rao: Arabic names.
- Not changed: English texts (the English golden walk reads the same words).

## Left (to finish step 6 and pass step 7)

1. K2 from the brief still English: meeting names; request and ticket
   titles and threads; change-field names (CHANGE_FIELDS); visa task;
   notice-001 title and text; shift label "Head office"; HR reason codes
   (demo/data/pay.ts); document and salary-file issue titles.
2. Persons' names without Arabic forms (about 45 staff). Decision needed.
3. Seeded sentences the detector finds (issue reasons, ticket threads, notice
   bodies, pension and gratuity notes). Decision needed on how far to key the
   seed text.
4. tests/unit/payroll-extras.test.ts asserts the parameter, not the rendered
   sentence (weaker than before; from part one).
5. "UAE" in seeded sentences: not on the permitted list; decision needed.
6. Clock words (clock/useClock.tsx, clock/Bars.tsx) not touched, as briefed.

## Final checks

| Check | Result |
|---|---|
| pnpm install --frozen-lockfile | 0 (step 1) |
| pnpm -r typecheck | 0 (every step) |
| rm -rf apps/web/e2e-progress | 0 (every step) |
| pnpm lines | 0 (every step) |
| arabic-shell: detector | 1 (red by design, see step 7) |
| e2e arabic-rtl desktop, phone; phone-no-sideways phone | 0, 0, 0 |


## Round 2 (controller decision, same branch)

Detector rule now as briefed: the seeded set is built at test time from the
demo data (source.at({}) walked, with the view's read functions called
with no arguments). A visible text node passes when it equals a seeded
string; otherwise the named tokens (AED, IBAN, WPS, MubinFlow, e-mail,
letters-dash-digits) are removed and any Latin run of three or more letters
fails. No hand-written word list was added. Self-tests cover both branches.
tests/unit/arabic-shell.test.tsx: 19 pass, 6 fail (Home for five seats and
Checks before pay). Sign-in passes. Typecheck and pnpm lines exit 0.

What still fails, and why (not fixed in this round):
- Composite nodes mixing an Arabic template with an English name or seeded
  label, e.g. "Fatima Al Ketbi, Corporate banking", "Arjun Menon thanked Jose
  Reyes for ownership", "طريقة الحساب: Department cost", "Payday for October
  is planned for 30 Oct 2026". A whole-node rule cannot pass these while the
  names have no Arabic forms and the dates are English. Decision needed:
  Arabic forms for staff names (about 45), and Arabic date formatting in the
  seeded sentences.
- Interface English (K1) found by the detector and not yet keyed: "Department
  cost", "Net pay, whole run", "Held out of the salary file", "People paid
  this month", "Documents expiring soon", "Waiting for a decision" (in the
  formula line), "Loan deduction", "Left", "Done: signed off", "Waiting for
  you", "Recent recognition". Their sources are in several modules (desk/,
  gratacc/, compoff/, crm/, sales/, meetings/, home/). "Log arrival" is the
  clock word: not touched, as briefed.
- Named K2 items NOT yet keyed: meeting names (meetings/model.ts SEED, "Weekly
  team stand-up", "One-to-one: Arjun and Jose"); request and ticket titles and
  change-field names (packages/demo-data/src/wpe-requests.ts CHANGE_FIELDS and
  TICKETS); the visa task (wp10.ts); notice-001 title and text (wp10.ts, the
  HomeNotice shape has no bilingual form); the shift label (clock.ts
  clockShift label); HR reason codes (apps/web demo/data/pay.ts).
  Done in round 1: the ten static issue titles (issue.* keys).

Status stays NOT DONE until those K1 and named K2 items are keyed and the
name and date decision is made.

## Round 3, part 1: composites (done in code; detector still red)

tests/unit/arabic-shell.test.tsx latinLeft now, per visible text node: removes
every seeded display string (one combined pattern, longest first, whole runs
only), then the named tokens, then the app's formatted dates and times
(d MMM yyyy, MMM d, MMM yyyy, hh:mm), then digits and punctuation; any Latin
run of three or more letters left fails. Self-tests: seeded name embedded in
Arabic passes; "Priyanka" and "Review the request" fail.

Result: Checks before pay passes; sign-in passes; five Home seats fail.
Residual after part 1 (from a debug run, since removed):
- Hard-coded English interface (K1), still to key: "Left", "Loan deduction",
  "Recent recognition", "Waiting for you", "Done: signed off", "Open the
  wall", "thanks in the last 30 days", "Joined, sick day unpaid", template
  fragments "Sign off a budget change for", "Sign off the hiring request for",
  "Review the hiring request for", "Send your residence visa papers to HR",
  "Review X's self-assessment", "Finish your self-assessment by ... Managers
  review by", "Bank details: ... without a usable bank account", the Arabic
  "طريقة الحساب:" formula line with English labels ("Department cost", "Net pay,
  whole run", "Held out of the salary file", "People paid this month",
  "Documents expiring soon", "Waiting for a decision").
- "Log arrival": the clock word on Home. Brief says leave clock/useClock.tsx
  alone (another branch translates it). The Home seats stay red until it is
  merged; the controller must decide.
- Seeded sentences not in the walked set (notice bodies, meeting titles,
  "Weekly team stand-up", "One-to-one: ...", "October salary date and cut-off").
Part 2 and part 3 follow.

## Round 3, part 2: word-file layer (done)

tests/unit/arabic-interface-words.test.ts (new): collects the keys the Home
sources (src/home), Checks before pay (src/pay/gate) and sign-in
(src/shell/SignIn.tsx) name as literals, and fails when any Arabic value for
them has a Latin run of three or more letters after {placeholders} and the
named tokens are removed. Passes: 2 of 2. The keys come from the Arabic
catalogue's own namespaces, so no word list is hand-written.

## Round 3, part 3: named K2 items (partly done)

Done (labels-en/labels-ar mechanism, labelKey/titleKey through demoLabel):
- Meeting names: "Weekly team stand-up" (meeting.standup) and "One-to-one:
  Arjun and Jose" (meeting.oneOne). apps/web/src/meetings/model.ts (SEED
  titleKey, meetingTitle), feed.ts, List.tsx, MeetingPage.tsx. The Arabic
  one-to-one title keeps the seeded first names Arjun and Jose (they have no
  Arabic form in the brief); for native review.
- Issue titles on Home and Checks: the ten static titles (round 1). The
  document titles and the salary-file check title are still English (below).
- fullNameAr for Jose Reyes, James Whitfield, Vikram Rao (round 1).

Not done (named in the brief, not yet keyed):
- Request and ticket titles and change-field names on Home: CHANGE_FIELDS
  (packages/demo-data/src/wpe-requests.ts) and the ticket subjects
  (TICKETS). Needs a key per title and the consumer to call demoLabel.
- Visa task: "Send your {kind} papers to HR" (wp10.ts, mkTask title, kind from
  DOC_TEXT). Template needs a placeholder key.
- Notice-001 title and text (wp10.ts n("notice-001")): HomeNotice has no
  bilingual or key shape; text is built with dates.
- Shift label: tenant word hqWord() + " day" (time.ts shifts(), read in
  clock/ClockCard.tsx). The head-office word is tenant-configurable, so a
  fixed key would not follow it. Needs a decision.
- HR reason codes (apps/web demo/data/pay.ts reword, and the pay reasons).
- Document issue titles and the salary-file check title (issues.ts, built
  from document kind and SalaryFile()).

Also still open from part 1: K1 hard-coded English on Home (listed there),
and the clock word "Log arrival" (brief: leave clock/useClock.tsx alone).

Status: NOT DONE. The detector (arabic-shell) still fails on the Home seats,
for the K1 strings and the clock word listed in part 1. The remaining named
K2 items above are not keyed.

## Checks (round 3)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: arabic-interface-words (2 tests) | 0 |
| apps/web vitest: arabic-shell (25 tests; 5 Home seats fail as above) | 1 |
| apps/web vitest: meeting-work, meeting-ics, meeting-page-words, meeting-assistant, meeting-availability, meeting-state, i18n (91 tests) | 0 |


## Round 4 (controller decisions)

1. "Log arrival" (clock/useClock.tsx WORDS, and en/swMisc.ts) is left to its
   owner. The clock branch is not merged or waited for. It is flagged on the
   employee and manager Home.
2. Shift labels are keyed in both languages through the labels mechanism:
   time.ts shifts() carry labelKey (shift.hqDay, shift.branchDay,
   shift.itWindow, shift.late, shift.night); clock.ts clockShift returns
   labelKey; ClockCard shows demoLabel(labelKey, lang). The head-office
   wording is fixed as "Head office day": if the tenant's hq word changes,
   the key does not follow it (note for the owner of workforce.ts hqWord).
   Checks: demo-data clock and time tests pass (86 tests); web clock tests
   pass (229 with i18n and word tests).
3. The detector stays strict. Nothing added to NOT_TRANSLATED; no word list.
   meetings: TodayMeetings.tsx and MonthMeetings.tsx now show meetingTitle
   (the two seeded meeting names came through as English before this
   round).

## Round 4 checks

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| pnpm lines | 0 (after one reflow in TodayMeetings.tsx) |
| demo-data vitest: clock/shift/time tests (9 files, 86 tests) | 0 |
| apps/web vitest: clock tests, i18n, arabic-interface-words (14 files, 229 tests) | 0 |
| apps/web vitest: meeting tests (82 tests) | 0 |
| apps/web vitest: arabic-shell + arabic-interface-words (27 tests) | 1: 22 pass; 5 Home seats fail (list below) |

## Strings the detector still flags (30), with owners

Owner names are the source file where the English was found by literal search.
"seed" means the English is built in demo data (packages/demo-data) and is not
in the controller's list; "template" means the English is a template fragment
whose source file was not found by literal search and needs its owner to locate it.

Clock (left by decision):
- "Log arrival": clock/useClock.tsx WORDS (clock branch owner).

Seeded sentences (K2, not in the named list; owner: demo-data seed):
- "Arjun Menon thanked Jose Reyes for ownership" (recognition, seed; "thanked", "for ownership" fragments)
- "Bank details: 2 people without a usable bank account." (issue reason; i18n/en/flags.ts and people/papers/model.ts hold similar wording)
- "Finish your self-assessment by 13 Nov 2026. Managers review by 4 Dec 2026." (packages/demo-data/src/wp10.ts notice-002 body)
- "Payday for October is planned for 30 Oct 2026. Changes sent after 22 Oct 2026 go to the November pay run." (packages/demo-data/src/wp10.ts notice-001 text; the named item not yet keyed)
- "October salary date and cut-off" (wp10.ts notice-001 title; the named item not yet keyed)
- "Joined, sick day unpaid", "Review Jose Reyes's self-assessment", "Review Sara Haddad's self-assessment", "Review the hiring request for Payments officer", "Sign off the hiring request for AML analyst", "Sign off a budget change for Relationship manager", "Send your residence visa papers to HR" (template; the visa task and request/ticket titles named in the brief are not yet keyed)

Interface English (K1), owner in apps/web:
- "Done: signed off" (apps/web/src/asks/model.ts)
- "Left" (apps/web/src/gratacc/words.ts; desk/access/item.ts; desk/residence/item.ts)
- "Loan deduction" (template; source not located)
- "Open the wall", "Recent recognition", "thanks in the last 30 days" (apps/web/src/engage/tile.ts)
- "Waiting for you" (apps/web/src/compoff/words.ts; shell/groupTabs.ts; nav/areas/home-me.ts)
- "Department cost", "People paid this month" (apps/web/src/demo/data/run-figures.ts)
- "Net pay, whole run" (apps/web/src/assist/words.ts; demo/data/run-explain.ts)
- "Held out of the salary file" (apps/web/src/demo/data/people-types.ts)
- "Documents expiring soon" (apps/web/src/home/PeopleStrip.tsx)
- "Waiting for a decision" (apps/web/src/labour/state.ts; gexport/work.ts; docread/count.ts; these are the wording of the Waiting for a decision figure)
- Arabic lines with English inside: "ملاحظة إلى Arjun" (i18n/ar/timeoff.ts, ar/swMisc.ts), "التوقيع بانتظار البيانات البنكية لـ Priya Nair ..." (i18n/ar/home.ts; names and the Arabic sentence), "طريقة الحساب: <English label>" (formula line; i18n/ar/payrun.ts, crm/words-core.ts, ar/welcome.ts)

Owners of the K2 items the brief named and that are still English:
- request and ticket titles and change-field names: packages/demo-data/src/wpe-requests.ts (CHANGE_FIELDS, TICKETS)
- visa task: packages/demo-data/src/wp10.ts (mkTask)
- notice-001 title and text, notice-002 body: packages/demo-data/src/wp10.ts
- HR reason codes: apps/web demo/data/pay.ts

Status: NOT DONE. The detector stays red on the Home seats for the 30 strings above.
