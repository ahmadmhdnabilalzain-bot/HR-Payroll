STATUS: COMPLETE

# IT usability walk: MubinFlow, claude/v2-walkfix-b (checkout 3dc4eb5)

First pass. The brief asks for no second pass, so no earlier finding is checked here.

## Scope and method

- **Seat:** IT manager. Signed in as Vikram Rao, IT manager, who holds the IT administrator role (the seat the brief names). Sign-in uses the demo "Sign in as" button, as the e2e helpers do.
- **Served:** `node scripts/e2e-shard.mjs serve` at http://localhost:4173 (built from this checkout). Walk scripts are kept outside the repository, in the session scratchpad. Nothing under `src/` or `e2e/` was changed.
- **Sizes:** desktop 1440 x 900 and phone 390 x 844. Language: English for all ten tasks; Arabic for tasks 1, 3 and 5 at both sizes.
- **Fresh session per run:** each task starts at the sign-in page and then Home, with `prefs` set in localStorage (`lang`, `theme`).
- **Taps:** every click counted once from Home. A search (the command bar on desktop, "Search people and actions" on phone) counts as two taps: open and pick. A typed address is not a tap; it is counted in the "address" column, and it was used only where the task is about a page IT should not reach, or to sweep pages for money figures.
- **Demo data written during the walk**, each in its own browser session and never saved: Hessa Al Mheiri's "Finance, read only" role was given (task 2); the audit trail's "Edit one entry" was used in a separate session (task 7 check); "Check the chain" was run.
- **Measured on every screen (61 screens saved):** sideways scroll; controls under 44 x 44 px on the phone; text under 12 px; cut-off text (overflow hidden or ellipsis with scrollWidth above clientWidth); English text on Arabic screens (heuristic). Shots are JPEG, quality 70, 1x, in `docs/walk/it/shots/`, named `<task>-<size>-<lang>-<step>.jpg`. Largest 98.5 KB.
- **Looked at myself:** `2-desktop-en-history.jpg`, `3-desktop-en-review.jpg`, `9-desktop-en-refusal-pay-run.jpg`, `9-desktop-en-it-dashboard.jpg` (text only), `1-desktop-en-home.jpg` through the step text. The other findings are from page text, the measurement lists and step logs, and are marked as such.
- **Not covered:** other seats; the General manager and employee sides; keyboard and screen-reader use; colour contrast; Arabic beyond tasks 1, 3 and 5; the webhook "Send again" action (it would send a real delivery).

## Task table

Taps from Home. "Address" is a typed address, not a tap. "Done" means the task reached its goal as IT could do it.

| # | Desktop EN taps / address / done | Phone EN taps / address / done | Desktop AR | Phone AR |
|---|---|---|---|---|
| 1 | 2 / 0 / yes | 2 / 0 / yes | 1 / 0 / yes* | 1 / 0 / yes* |
| 2 | 6 / 0 / yes, but gave the role with no sign-off recorded (P1-1) | 6 / 0 / same as desktop | – | – |
| 3 | 2 / 0 / no: IT can review, cannot sign off (P2-4) | 2 / 0 / no, same | 1 / 0 / no* | 1 / 0 / no* |
| 4 | 2 / 1 / no: not in the menus; no switch for IT (P2-5) | 2 / 1 / no, same | – | – |
| 5 | 2 / 0 / partly: rules read, nothing to change (P2-7) | 2 / 0 / partly | 2 / 0 / partly | 2 / 0 / partly |
| 6 | 3 / 0 / no: no add-key control; keys masked (P1-3) | 3 / 0 / no, same | – | – |
| 7 | 3 / 0 / yes: chain checked, 58 entries fit; no Setup change today (P2-8) | 2 / 0 / yes | – | – |
| 8 | 4 / 0 / yes: errors, uptime and alert rules read (P2-9) | 4 / 0 / yes | – | – |
| 9 | 4 / 12 / yes: every pay route refuses; pay detail still visible (P1-2) | 4 / 12 / yes, same | – | – |
| 10 | 1 / 21 / yes: label flips to "Show amounts"; no money figure found | 2 / 21 / yes: toggle is in the account menu; no money figure found | – | – |

\* In Arabic my script matched English labels, so the Arabic run stopped at the step where the label does not match ("All tasks" for task 1, "Keep access" for task 3). The screens were walked and measured up to that step; the rest of the Arabic path was not walked.

## Ranked findings

P1 blocks the task or misleads. P2 slows daily use. P3 polish. Addresses are the app's hash routes. Sizes are desktop 1440 x 900 or phone 390 x 844, language EN unless stated.

### P1

**P1-1. "Give the role" works on a request with no line manager or HR sign-off recorded.** Task 2. Page `#/people/requests/access/ar-001` (Hessa Al Mheiri, "Finance, read only"), desktop and phone, EN. The page's own text on `#/people/requests/access` says "A request made here is signed by the line manager, HR, then IT." The History tab shows only "Asked for by Hessa Al Mheiri, 26 October". The status is "Waiting". Her line manager is Khalid Al Nuaimi (General manager). IT's "Give the role" button is enabled, and one click sets the status to "Given" with Closed and Reopen. Expected: the button is off until the earlier signers have signed, or History shows who signed and who must sign next. Shots: `2-desktop-en-history.jpg` (seen), `2-desktop-en-after-give.jpg`, `2-phone-en-history.jpg`, `2-phone-en-after-give.jpg`. The Access requests list also has no column that says who the request is waiting for.

**P1-2. Pay-process detail is visible to IT, while the pay pages refuse it.** Task 9 and 10. The refusals themselves are correct (below). But the pages IT can open still show pay events:
- `#/reports/audit`, filter "Pay" (34 entries). Readable to IT: "Pay run for Oct 2026 sent to Khalid Al Nuaimi for sign-off" (27 Oct, 09:42, Fatima Al Ketbi); "Salary file … created with 61 records and 2 findings to review" (27 Oct, 09:30); "Pay run for Oct 2026 calculated for 31 people"; "Final settlement drafted for James Whitfield: AED ••••••, outside the pay run" (16 Oct); "Rashid Al Falasi submitted an expense claim of AED ••••••" (claimant name, masked amount); "Khalid Al Nuaimi signed off the pay run for Sep 2026: net AED ••••••, 30 people". Amounts are masked even with Hide amounts off, but names, counts, dates and signers are readable.
- `#/people/emp-014` (James Whitfield, leaver), Overview, "Open items": "Final settlement needs notice pay. James Whitfield's gratuity and unused leave pay are worked out. Notice pay and any deductions still need to be added by hand." This is pay-process status on a person record, which IT can open.
- Expected: either the pay entries and the leaver's open items are hidden from IT, or the page says so. Shots: `7-desktop-en-audit.jpg`, `9-desktop-en-hook-pay.jpg`. The leaver text is from page text.

**P1-3. The refusal page tells IT to switch person.** Task 9. Every pay route (`#/pay-run/review`, `/check`, `/gate`, `/settlements`, `/bank-status`, `/salary-file`, `#/reports/pay`) shows the title "This page is for HR" and the text "It is for someone else. Use Demo: switch person in the menu at the top, or go back to your Home." In a real company that line points an IT user at another person's sign-in to get to pay. The refusal is right; the wording is not. The app's tab strip still shows "Audit trail", the page the user came from. Shot: `9-desktop-en-refusal-pay-run.jpg` (seen).

**P1-4. No add-key action exists anywhere IT can reach (task 6).** `#/setup/connections/keys` has Revoke only; the lede says "Each one is read only and is always shown masked." The Roles page says the IT administrator "Runs access and connections." The audit shows API keys were created earlier, but I found no create control for IT. So the "add a key, see it shown once" check cannot be done. Shot: `6-desktop-en-keys.jpg`. (This is what I could find; it may be a gap in the walk, not the product.)

### P2

**P2-4. Access review: sign-off is disabled for IT with no reason beside it.** Task 3. `#/setup/access/review`, desktop. "Sign off the review" is greyed out for IT. The lede says "(the General manager signs off)", but nothing next to the button says so. The sub-navigation is clipped at "Second step". Shot: `3-desktop-en-review.jpg` (seen).

**P2-5. Feature switches are not reachable or usable for IT.** Task 4. `#/talent-extras` shows four optional talent features, all "On", each with "Open". There is no switch control for IT (the page says only HR and the General manager can change them). The page is not in the All pages palette (Setup tab, searched for "talent": nothing), so IT reaches it only by typing the address. Shots: `4-desktop-en-switches.jpg`, `4-phone-en-switches.jpg`.

**P2-6. "Pay" in All pages holds customer-service pages.** Task 9. The All pages palette's Pay tab lists "Customer service: Service desk, Tickets, Add a ticket, Site visits, Service reports". No pay page is there (good), but the tab name tells IT to look for pay. Shot: `9-desktop-en-pay-tab-link.jpg`.

**P2-7. Sign-in rules: IT can read them, nothing can be set.** Task 5. `#/setup/access/sign-in` shows: second sign-in step required for admin roles since 2 Feb 2026, on for 9 of 12 users; users without it: Hamdan Al Dhaheri, Arjun Menon, Emily Carter; "Single sign-on: not set up". There are no controls for IT on this page. I found no allowed-networks rule anywhere in the product, and no mobile-code setting beyond the second step. Shot: `5-desktop-en-sign-in.jpg`. Task 5 is therefore partly done and the missing rule is a finding in itself.

**P2-8. The audit "Setup" filter does not match its own labels, and it shows no change from today.** Task 7. `#/reports/audit`, filter "Setup 10". The filtered rows show Area "Access" (for example "Role changed: Juma Al Zaabi … 30 Sep 2026"). The newest Setup-filtered entry is 30 Sep 2026. Today (27 Oct) the trail's entries are Pay (for example "Pay run sent for sign-off", 09:42) and Time off. A change made today is therefore visible only under Pay, not under Setup. Shot: `7-desktop-en-audit-setup.jpg`.

**P2-9. The audit trail's "Edit one entry" control is visible to IT on the live trail.** Task 7. Clicking it marks "Entry 11 edited in this copy. Not checked", with "Restore the entry". Then "Check the chain" reports "Chain broken at entry 11: its fingerprint no longer matches". Good that the check catches it; but a seat that reads the trail should not see a control that looks like it edits the trail, and the words "in this copy" are the only sign it is a demo. The page also says the chain check "does not prevent" a change. Shot: `7-desktop-en-chain-checked.jpg`.

**P2-10. Error monitoring shows raw internal messages and a page that does not exist.** Task 8. `#/monitor`, desktop and phone, EN. Rows: "Cannot read properties of undefined (reading 'lines')" at `/pay/:id`, seats "gm, hr", 4 times since 22 Oct; "Timeout waiting for the list of lenders" at `/setup/banks`, 3 times; "Failed to load a data chunk" at `/reports`. The first is a raw JavaScript error for a pay page, shown to IT. `/setup/banks` opens as "This page does not exist" for IT. The page also has "Send a demo error", a demo control in a live list. Shots: `8-desktop-en-errors.jpg`, `8-phone-en-errors.jpg`.

**P2-11. A failing webhook has been failing for three weeks with no alert visible.** Task 6 and 8. `#/setup/connections/hooks/hook-002` ("New starter, to the IT service desk"): last delivery 5 Oct 2026, "service unavailable" three times, not delivered. The row says Failing and the Home card says "Check". The alert rules page (`#/monitor/rules`) lists a new-error rule ("Tells it · On") and an "Add a repeat rule" option; I found no rule for failed webhook deliveries. "Send again" is available to IT. Shot: `6-desktop-en-hook.jpg`.

**P2-12. Uptime and alert rules are readable, but the alert rules page cannot tell IT what happens.** Task 8. `#/monitor/uptime`: 94.4% of 36 checks up; down from 26 Oct 14:00 to 18:00. `#/monitor/rules`: "A new error … Tells it · On"; "Add a repeat rule: 3 in 10 minutes". The text reads "An alert lands in the inbox of the seat the rule names", but nothing says which seat a rule names for IT. Shots: `8-desktop-en-uptime.jpg`, `8-desktop-en-alert-rules.jpg`.

**P2-13. English text on Arabic screens.** Tasks 1, 3, 5, Arabic. Measured with the heuristic, then read:
- Home (`1-desktop-ar-home.jpg`): card titles "Connections", "Last access review", "API keys", "Data import", "Audit chain" and their sub-lines ("12 users checked, 1 role narrowed", "rows ready", "3 to review, 5 to fix", "Not checked yet") are English; so are the task titles ("Fulfil: Software or licence for Priya Nair", "Complete your self-assessment") and notices ("October salary date and cut-off", "Annual review 2026 is open"), with the Arabic pill "مثبّت" beside them.
- Access review (`3-desktop-ar-review.jpg`): the lede mixes Arabic and English in one sentence: "راجع دور كل شخص ثم وقّع (يوقّع المدير العام). Last access review 30 Sep 2026, signed off by Khalid Al Nuaimi: 12 users checked, 1 role narrowed."
- Sign-in (`5-desktop-ar-sign-in.jpg`): "Second sign-in step: required for admin roles since 2 Feb 2026; on for 9 of 12 users." and "Single sign-on: not set up." are English.
The Arabic sign-in list and the "English" switch label are correct as they are.

**P2-14. The account menu is busy with demo controls and a duplicated role.** All seats, phone and desktop. The menu shows "Demo: switch person" and "Demo: switch to a seat", both with a full list of people. On the phone the menu also reads "IT manager · IT manager". On the phone the same menu opens from the avatar; I looked at it in a probe screenshot that is not saved in `shots/`.

### P3

**P3-15.** `#/people/emp-018/salary` and `#/people/emp-014/settlement` do not refuse: they open the person's normal record without a pay tab. Nothing is shown; the address is accepted silently. Task 9.

**P3-16.** The phone has one control under 44 x 44 px with no label on the access requests list, the access review and the audit trail (`2-phone-en-list.jpg`, `3-phone-en-review.jpg`, `7-phone-en-audit.jpg`). It needs an accessible name.

**P3-17.** The key row shows "Read only: see pay runs, see reports" for the Payroll export key. IT sees that a key can read pay runs (no figures). Task 6.

## Measurement lists

Screens measured: 61 saved (desktop and phone, EN and AR).

- **Sideways scroll:** 0 px on every screen. No page scrolls sideways.
- **Controls under 44 x 44 px (phone):** 0 on most screens; 1 unlabelled control on the access requests list (task 2), on the access review (task 3) and on the audit trail (task 7) (see P3-16). Desktop is not measured for this.
- **Text under 12 px:** none detected on any screen.
- **Cut-off text:** the measurement's cut-off counts include page chrome (the top banner and the search placeholder); those are not cut off. Cut-off that I saw on screen: the access review sub-navigation ends at "Second ste" (desktop, `3-desktop-en-review.jpg`). The Arabic cut-off on the phone filter chips was not seen again.
- **English on Arabic screens:** listed under P2-13.
- **Screenshots over 150 KB:** none.

## Surprisingly good

The chain check works: "Chain checked: all 58 entries fit", and after one edit it names the broken entry, "Chain broken at entry 11". Also, the refusals on pay pages are consistent across all seven routes I tried, and no money figure was readable on any page IT can open, with Hide amounts on or off (`10-desktop-en-hidden-home.jpg`, `10-phone-en-hidden-home.jpg`).
