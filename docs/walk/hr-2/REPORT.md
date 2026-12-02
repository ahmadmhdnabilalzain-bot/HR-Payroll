STATUS: COMPLETE

# HR usability walk, second pass: MubinFlow, branch claude/v2-walkfix-b (checkout 3dc4eb5)

## Scope and method

- **Seat:** HR. Signed in as Fatima Al Ketbi, HR manager (the seat key `hr`, as the e2e helpers sign in). The GM seat (Khalid Al Nuaimi) was used only for the signature step of task 9; the employee seat (Jose Reyes) for the last check of task 9.
- **Served:** `pnpm install --frozen-lockfile`, then `node scripts/e2e-shard.mjs serve` at http://localhost:4173 (built, then served). Walk scripts (Playwright, Node) were kept outside the repository. No product code was changed. No sub-agents were used.
- **Each task** ran in a fresh browser session starting at Home, desktop 1440 x 900 and phone 390 x 844. English for all ten tasks; Arabic for tasks 1, 3 and 5 on both sizes, as the brief asks.
- **Taps:** each click or tap counts once; a field fill, a dropdown choice, a date and a search query each count as one. Where the phone reaches a page by a different route, the route is noted.
- **Route notes (honest):** task 9's phone run opens the salary certificate from the letters list after issuing the experience letter (no address jump). Task 10 on the phone reaches Leave policies through the command search (the More sheet's Setup list was open but I did not find Time rules in it). Task 6 on the phone reaches Record leave through More.
- **Employee check in task 9:** the demo has no seat for Hessa Al Mheiri or James Whitfield. I checked the one employee seat (Jose Reyes); his Letters page is the request list, and it does not show either certificate. I could not see what Hessa or James themselves see. This is not verified.
- **Measured on every screen (83 screens):** sideways scroll, controls under 44 x 44 px (phone), text under 12 px, cut-off text, English text on Arabic screens. The automated cut-off flag is noisy: it flags the signed-in name and some number blocks; the findings below are from looking at the screenshots.
- **Screenshots:** JPEG, quality 70, 1x, in `docs/walk/hr-2/shots/`, named `<task>-<size>-<lang>-<step>.jpg`. 96 files, all under 150 KB.
- **Demo data written** (each in its own browser session; the app keeps entries in the tab only): joiner Noor Al Mansoori sent for sign-off; Hessa Al Mheiri's resignation sent to the GM; sick leave for Maria Santos, 7 to 8 December, sent to Mariam Al Suwaidi; annual leave set to 31 days in Setup; Lina Khoury's home address change applied; a renewal started for Maria Santos's passport; the experience letter for James Whitfield issued; Hessa Al Mheiri's salary certificate signed by the GM and issued by HR.

## Second pass: the earlier 23 findings, one by one

| Earlier # | Finding (short) | Status | Evidence |
|---|---|---|---|
| 1 | Setup change not recorded | FIXED | Toast: "Annual leave set to 31 days ... Saved as version 6. See the change". The link opens `#/config-versions/6` (who, when, hash, "What changed"). The versions list reads "6 in the list". The audit trail's first row: "Fatima Al Ketbi changed a rule: Annual l...". Shots `10-desktop-en-saved.jpg`, `10-desktop-en-see-change.jpg`, `10-desktop-en-audit.jpg`, `10-desktop-en-versions.jpg`. New detail in N3 and N4 below. |
| 2 | Letters: no HR issue, contradictory status | FIXED | One status on the list and the letter page: "For signature, Waiting for Khalid Al Nuaimi" -> "Signed, Waiting for Fatima Al Ketbi" -> "Issued, SIGNED OFF". HR issues directly: "Issue to James Whitfield" (draft row) and "Issue to Hessa Al Mheiri" (after the GM signs). A draft downloads as "Draft, not issued" and "Draft. To be signed by Khalid Al Nuaimi, General manager" (checked in the PDF text). Shots `9-desktop-en-letters.jpg`, `9-desktop-en-salary-hr.jpg`, `9-desktop-en-letter-gm.jpg`, `9-desktop-en-letter-issued.jpg`. Employee view not verified (see scope). Minor wording in N5 and N6. |
| 3 | No exit action on the person's record or in Leavers | FIXED | The person record's "More actions" menu (the "..." button) lists "End employment"; People has a "Record a leaver" button, which opens End employment with "Record a resignation" (`7-desktop-en-form-open.jpg`). The menu itself was checked in a probe and is not in the shots folder. |
| 4 | No end-of-service figure; no date for it | PARTLY | James Whitfield's Final settlement reads "Gratuity and leave pay so far AED 191,702.27 ... End-of-service gratuity AED 173,928.08 ... Calculated, to be paid by 29 Oct 2026". Hessa, just sent, shows "Waiting for Khalid Al Nuaimi" with no figure and no date for when one will exist. The Leavers view has no statement for her either. Shot `7-desktop-en-settlement.jpg`. |
| 5 | Sick leave send is ambiguous; no-working-days message unexplained | FIXED | Toast "Sent to Mariam Al Suwaidi for a decision"; row "Waiting for Mariam Al Suwaidi". For 2 to 3 December: "That range has no working days. Public holiday: UAE National Day." Shots `6-desktop-en-sent.jpg`, `6-desktop-en-no-working-days.jpg`. |
| 6 | Documents expiring: buttons do not line up with rows; "Dependa…" cut | STILL THERE | The Open / Start renewal / Share with PRO buttons sit above and beside each name row, not level with it. The tab strip cuts off "Missing docum…". Shot `5-desktop-en-expiring.jpg`. |
| 7 | Document counts differ between Home and the list | STILL THERE | Home KPI: "Documents expiring, 30 days 9", "12 within 60 days". Home digest: "18 in the next 60 days". The list (`#/people/papers/expiring`): Expired 4, 30 days 8, 60 days 6, 90 days 6. So 30 days is 9 on Home and 8 on the list; 60 days is 12 on the KPI and 18 on the digest and list (4 + 8 + 6). Shots `1-desktop-en-home.jpg`, `5-desktop-en-expiring.jpg`. |
| 8 | "All 13 priorities" on Home does not list the 13 | STILL THERE | Tapping it scrolls to the "Today's digest" chips (18 Expiring documents, 3 Letters to sign, 5 Staff requests, 7 Checks and dates ...). The 13 items are not listed. Shot `1-desktop-en-all13.jpg`. |
| 9 | Pre-pay checks sit inside Finance | STILL THERE, and worse (N1) | "Check" in the pay run opens "Finance check of the pay run", whose tab strip holds about 25 Finance tabs; "Checks before pay" is one of them (three taps on desktop). Shots `8-desktop-en-check.jpg`, `8-desktop-en-checks-before-pay.jpg`. |
| 10 | Arabic screens show English where HR needs the words | PARTLY | The Arabic checks page is now translated, except three check names and one sentence: "Pay matches each contract", "People not paid in full", "Salary holds"; "November 2026" in the Arabic sentence. The Arabic Home still has English: "Net pay, whole run", "Joined, sick day unpaid", "Loan deduction", "Bank details missing", "Bank account number has a typo", "Overtime above the daily limit", "Loan deduction capped", "Crew overtime for 3 people, 3 November", "Documents expiring, 30 days", "Jose Reyes: ..." (the sentence after the colon is Arabic). Shots `1-desktop-ar-home.jpg`, `8-desktop-ar-checks-before-pay.jpg`. |
| 11 | Phone: sticky "Log arrival" over the work | PARTLY | On the phone's checks page the bar is gone (shot `8-phone-en-checks-before-pay.jpg`). On Home the full-width "Log arrival" bar still sits above the tab bar over the lower part of the page (shot `1-phone-en-home.jpg`). |
| 12 | Phone: Setup only through a cut-off tab; "Leave" vs "Leave policies" | PARTLY | The More sheet's Setup opens as a sheet with "Setup, 93 pages, 3 waiting" and a "Filter Setup" box, so the cut-off tab is no longer the only way. I did not find "Time rules" in the list; the command search reached Leave policies. Not verified that the sheet's name matches the hub. |
| 13 | Date order reads month first | STILL THERE | The joiner's start date for 4 January 2027 shows as `01/04/2027` in the native field, with the browser locale set to en-GB. Shot `2-desktop-en-form-filled.jpg`. |
| 14 | Person search: preview on desktop, extra tap | NOT REPRODUCED | Choosing "Emily Carter" on desktop opened her record in one step (`#/people/emp-031`). The preview pane still shows beside the results. Shot `3-desktop-en-search.jpg`. |
| 15 | Phone: Pay goes through an index | STILL THERE (inferred) | The bottom Pay tab links to `#/s/pay` (the index); "Pay run" is a further step. I did not open the index page itself. |
| 16 | Phone: cut-off text on Home and decisions | FIXED for the Staff requests line | "Emily Carter: Air ticket for annual leave, waiting 8 days" now wraps onto two lines on the phone Home (checked in a probe; the Staff requests card is below the fold of `1-phone-en-home.jpg`). The "Payday for October ... Cha…" line was not rechecked. |
| 17 | Joiner pay field: band not shown | PARTLY | The hint still says "It must sit in the band for the grade" without the band. The band (AED 15,000 to 17,000 for grade 5) appears only after a wrong amount: "Basic pay for grade 5 runs AED 15,000.00 to AED 17,000.00. Enter an amount in that range." (seen on a first attempt; that shot was overwritten by the successful run). |
| 18 | Toast after saving a joiner covers the row beneath | NOT RECHECKED | Not reproduced in this pass. |
| 19 | Demo-only switch control in the People header | STILL THERE (minor) | A "Demo: switch to Khalid Al Nuaimi, General manager" button still sits on the letter page (`9-desktop-en-salary-hr.jpg`). The People header was not rechecked. |
| 20 | "Focus" button on checks page has no clear meaning | STILL THERE | Shot `8-desktop-en-check.jpg` (top right). |
| 21 | Toolbar wraps "Full screen"; tab strips cut | STILL THERE (tab strips) | The tab strips on Documents expiring and Letters are cut at the right edge ("Missing docum…", "P…"; `5-desktop-en-expiring.jpg`, `9-desktop-en-letters.jpg`). The document viewer's toolbar was not rechecked. |
| 22 | Arabic sign-in list mixes languages | NOT RECHECKED | Outside the tasks walked. |
| 23 | Phone Arabic filter chips 24 px high | NOT RECHECKED | Outside this pass's measured set for Arabic chips; the phone measurement shows small controls on the Arabic expiring page (see measurements). |

The earlier report's task 9 (issue a letter) could not be finished before; it is finished now (see the table).

## New findings in this pass

### P1 (blocks the task or misleads)

- **N1. The pay run says "already checked" while checks stop pay.** Pay run, Check (`#/pay-run/check`): "Checked by Finance, Karim Saade, 27 October 2026 at 09:38", "The run is already checked.", "6 checks are not reviewed yet." Checks before pay (`#/pay-run/gate`): "Stop: 2 without a usable payment account", "1 of 6 checks stop pay", and the Checks list reads "Bank details for everyone paid: Stop". Both pages are reached from the same pay-run step. Expected: one status across both pages, and the Finance step not shown as done while a stop is open. Desktop and phone, English. Shots `8-desktop-en-check.jpg`, `8-desktop-en-checks-before-pay.jpg`, `8-phone-en-checks-before-pay.jpg`.
- **N2. Decision on Home says it is HR's, but the page says nothing waits on HR and offers no sign-off.** Home, "Waiting for a decision" (4), "Taxi and parking, client visits". Its page reads "Waiting for Khalid Al Nuaimi ... Line manager is handling this ... nothing is waiting on you" and then "How to fix it: 1. Read who asked ... 2. Sign off or decline below." The controls are only: Open the record, Remind Khalid Al Nuaimi, Assign, Ask, Remind, Escalate, Message, Add a note. There is no sign-off or decline control. Desktop, English. Shot `1-desktop-en-decisions.jpg`. (The Arabic item "Crew overtime for 3 people" reads "This item is yours" for HR and says "Sign off or decline below." Shot `1-desktop-ar-decisions.jpg`.)

### P2 (slows daily use or gives a figure that differs)

- **N3. The Setup field is pre-filled with words it will not accept.** Setup, Leave policies, Annual leave (Edit): the field reads "30 days a year, paid". Save gives "Enter a number of days, for example 30 days." The person must clear it and type 31. Desktop and phone, English. Shots `10-desktop-en-edit-annual.jpg`, `10-desktop-en-saved.jpg`.
- **N4. Pay badge differs within one session.** The sidebar's Pay badge reads 3 on the first Home load and 7 after Setup and a return to Home (no pay action between). Shots `1-desktop-en-home.jpg` (Pay 3) and `10-desktop-en-setup.jpg` (Pay 7).
- **N5. Signed letters still say "Download draft PDF".** After the GM signs (Signed, Waiting for Fatima Al Ketbi), the button reads "Download draft PDF" and the page says "Waiting for ..."; after HR issues, the button becomes "Download PDF". Shot `9-desktop-en-letter-gm.jpg`.
- **N6. Two words for the same final state.** The list shows "Issued"; the letter's tag reads "SIGNED OFF" beside "Issued". Shot `9-desktop-en-letter-issued.jpg`.
- **N7. A lower-case word starts a sentence in the leave form.** "Prepared by Fatima Al Ketbi. their manager decides." (Record leave for someone). Shot `6-desktop-en-form-filled.jpg`.

### P3 (polish)

- **N8.** Version 6's "What changed" shows the raw setting key: `Setting setup added: {"policy:annualDays":31}.` (`10-desktop-en-see-change.jpg`). Expected: "Annual leave: 30 to 31 days".
- **N9.** The Arabic checks page still has English check names (see row 10).
- **N10.** The phone Setup sheet's tab strip starts with a clipped tab at the left edge. Seen in a probe screenshot; not kept in the shots folder.

## Task table (taps from Home; finished = yes unless stated)

| # | Task | Desktop EN | Phone EN | Desktop AR | Phone AR | Finished |
|---|---|---|---|---|---|---|
| 1 | Find what waits for HR's decision; open the first one | 1 (Open on the first decision row) | 1 | 1 | 1 | yes |
| 2 | Add a joiner (Noor Al Mansoori) and send for sign-off | 13 (People, Add employee x2, 9 fields, Send) | 13 | – | – | yes: "Waiting for sign-off, 0 of 7 signed" |
| 3 | Find a person (Emily Carter) and open the record | 3 (search, type, choose) | 3 | 3 | 3 | yes |
| 4 | Apply a profile change (Lina Khoury, home address) | 5 | 5 | – | – | yes: "Record updated" |
| 5 | Find documents expiring; start a renewal | 3 | 2 | 2 | 2 | yes |
| 6 | Record sick leave for Maria Santos, 7 to 8 December, to her manager | 9 | 10 | – | – | yes: "Waiting for Mariam Al Suwaidi" |
| 7 | Record a resignation (Hessa Al Mheiri) and find the settlement | 7 | 7 | – | – | yes: "Waiting for Khalid Al Nuaimi" |
| 8 | Pay run: go to Checks before pay | 3 | 3 (4 via the Pay index) | 3 | 3 | yes |
| 9 | Issue letters: James Whitfield (draft to issued); Hessa's salary certificate (GM signs, HR issues) | 3 (James); 8 for the GM and HR chain, plus two seat switches | 3 + 8 | – | – | yes for HR's issue on both; employee view not verified |
| 10 | Setup: annual leave to 31 days; follow the version link | 5, then See the change (1) | 6 (search, type, result, Edit, fill, Save), then See the change | – | – | yes |

Arabic: "Finished" means the task ran to its last step on both sizes, with Arabic labels for the taps.

## Measurements

- **Screens measured:** 83 (latest run of each). **Sideways scroll:** none on any screen.
- **Text under 12 px:** none.
- **Controls under 44 x 44 px (phone):** 16 of 40 phone screens. The worst are the row actions on the expiring-documents page (29 small controls on the phone, EN and AR) and the sick-leave and letters lists. Desktop screens have small icon buttons (up to 86 on the Home page), which the brief measures but does not ask to fix on desktop.
- **Cut-off text:** confirmed on screenshots: the Home and decisions phone cards (row 16), the tab strips (rows 6, 21, and the phone checks tab strip), the Arabic Home card text. Other flags were the signed-in name and number blocks, which are not clipped.
- **English on Arabic screens:** on the Arabic Home, the checks page, the decisions page, the expiring page and the record page (see row 10 and N9).

## Surprisingly good

- The Setup change now tells the person the version number, links to it, and the audit trail lists it first (fix 1), and the letter flow runs from draft to issued in one button (fix 2).
