# Idea coverage: LEDGER 24g to 24k and 24n

Date 2026-11-29. Base 8a0461b4. Read, not walked: every status below is
from reading the code, the specs, the ledger and the legal register. Each
is a "demo scene" (LEDGER 24c); none is backed or verified. Nothing here
says the product, or a client's use of it, is compliant or lawful.

## How to read it

Status words (the four asked for, plus the reason a row is not built):

- BUILT: a demo scene exists. The Where column names the module, the
  nav area or the ledger line.
- BATCH: built in batch 1 or batch 2, in `apps/web/src/desk/` (section
  `desk`). Its flag is per tenant (see "Flags" in the build note at the
  end).
- NOT BUILT: ruled "build" or "limited" but not found in the code.
  The reason follows: `shared` (needs an edit to a shared screen, theme
  or shell, which a module may not make), `finance` (needs the ledger,
  owned by another agent), `connector` (needs an outside account),
  `later` (safe, ruled build, left for the next batch).
- N/A: ruled out by 24q (still excluded for every client), by a list's
  "Not as written", or by 24o. Not a sector question.
- LEGAL: blocked by an open legal gate. No register row covers it (or
  the row is "not found"), so under 24s it needs an advisor decision and
  an OFF flag first. Neither batch adds a register row.

IDs are the ones the daily-work map uses (docs/design/2026-11-29-daily-
work-map.md section 12: G for 24g, H 24h, I 24i, J 24j, K 24k). The
map's own verdicts use 24l's "parked" and "na"; 24q replaced those, so
they are NOT copied here. Ledger 24g names ideas 8, 18 and 19 by number
only; no title is invented for them.

## 24g: intelligence features (numbered 1 to 20 by the owner)

|ID|Idea|Status|Where or why|
|---|---|---|---|
|G01|What-if, cited figures, flagged risks|BUILT|intel.whatif|
|G02|Emiratisation tracker|BUILT|intel.emiratisation (no fine)|
|G03|Renewal census and quote pack|LEGAL|24l cut to date and census;|
||||staff data to an insurer: no row|
|G04|Policy against practice|LEGAL|24g "differences to review";|
||||LAW and PDPL, no register row|
|G05|Residence-validity tracker|LEGAL|from declared travel; PDPL, no|
||||register row. Dependants cover|
||||family visas only|
|G06|Gratuity liability ticker|BUILT|intel-pay liability (no escrow)|
|G07|WPS pre-flight extension|BUILT|intel-pay wps; bank formats need|
||||the bank's spec|
|G08|Idea 8 (no title in ledger)|NOT BUILT|unnamed; nothing to build from|
|G09|Work from tasks and time|BATCH|desk.week (batch 2): a person's|
||||own week; spec line below|
|G10|Salary advance request|BUILT|pay Loans: advance request goes|
||||to a decision (caps not checked)|
|G11|Delegation with rerouting|BUILT|intel-governance routing|
|G12|In-app concierge|BATCH|desk.concierge (batch 2): routes|
||||words to screens; palette actions|
||||and reports/ask cover the rest|
|G13|Exit and equipment return|BUILT|people-exit, intel-people exit;|
||||licence and courier: connector|
|G14|Shift swap guardrails|NOT BUILT|swaps exist (shifts, ops); the|
||||guardrail rules are LEGAL (text|
||||unread, no row)|
|G15|Retention-risk indicators|BUILT|intel-people retention (no score)|
|G16|Skills from certificates|BUILT|intel-ops skills (opt-in)|
|G17|Calendar cost of meetings|NOT BUILT|connector (calendar), 24q|
|G18|Idea 18 (no title in ledger)|NOT BUILT|unnamed|
|G19|Idea 19 (no title in ledger)|NOT BUILT|unnamed|
|G20|Exit follow-up survey|BUILT|intel-people survey (consent)|

## 24h: second list

|ID|Idea|Status|Where or why|
|---|---|---|---|
|H01|Org merge sandbox|BUILT|intel-workforce org-merge|
|H02|Bus-factor tester|BUILT|intel-ops bus-factor|
|H03|Dependant visa and allowances|BUILT|intel-pay dependants|
|H04|1-on-1 copilot|BUILT|intel-ops one-on-one|
|H05|Holiday, Ramadan, prayer clash|BUILT|intel-ops clash|
|H06|Per-diem and travel settler|BUILT|intel-pay travel (VAT not|
||||modelled, register IP04)|
|H07|Intercompany recharge splitter|NOT BUILT|finance (ledger, VAT engine)|
|H08|Contractor misclassification|BUILT|intel-ops contractors|
|H09|Hiring ROI, revenue per head|NOT BUILT|connector (GL or CRM)|
|H10|Market salary radar|LEGAL|lawful published data needed|
|H11|Salary and tenancy proof|NOT BUILT|letters hold the verified|
||||certificate; open-finance is|
||||LEGAL (CBUAE rules unread)|
|H12|Remittance split|N/A|licensed party (24l, 24o)|
|H13|Desk and visa optimiser|LEGAL|declared attendance; PDPL, no row|
|H14|Exit IP protection|BATCH|desk.access (batch 2): access review|
||||of company systems only; the exit|
||||flow still closes systems (IT)|
|H15|Reading personal email|N/A|24h "Not as written"|

## 24i: third list

|ID|Idea|Status|Where or why|
|---|---|---|---|
|I01|Commission hold-back|BUILT|intel-pay holdback (setting 0)|
|I02|Shadow-subscription finder|BUILT|intel-pay recurring|
|I03|Approval-latency heatmap|BUILT|intel-governance latency|
|I04|Role-creep indicator|BUILT|intel-ops role-creep|
|I05|PPE and uniform lifecycle|BUILT|intel-ops ppe (off for bank)|
|I06|Referral bounty|BUILT|people.referrals (owed after 90|
||||days, signed off)|
|I07|Emergency roll-call|BUILT|intel-ops roll-call|
|I08|Labour-dispute evidence binder|BUILT|intel-governance binder|
|I09|Safety micro-trainings|BATCH|desk.safety (batch 2): English|
||||only; translations need native|
||||review; not tied to clock-in|
|I10|Law-change handbook watch|BUILT|intel-governance lawwatch|
|I11|Heat midday-break evidence|LEGAL|MOHRE text not read|
|I12|Payroll cash-flow forecast|NOT BUILT|connector (bank balance)|
|I13|Card auto-freeze|NOT BUILT|connector (issuer API)|
|I14|Geofenced field attendance|BUILT|clock: one photo and one fix at|
||||clock-in (24r), tenant setting|
|I15|Meeting cost, focus protection|NOT BUILT|connector (calendar), 24q|

## 24j: fourth list

|ID|Idea|Status|Where or why|
|---|---|---|---|
|J01|Client-site credential passport|BUILT|intel-governance passport|
|J02|Ghost-employee detector|BUILT|intel-governance fraud|
|J03|Step-up for IBAN and bonus|BUILT|intel-governance stepup (flow|
||||only; passkeys need backend)|
|J04|Compensation slider|BUILT|intel-pay slider (proposal)|
|J05|Disallowed-expense tax flags|NOT BUILT|finance (ledger)|
|J06|Equity and profit-share view|BATCH|desk.equity (batch 2): units and|
||||pool as typed by finance; no|
||||valuation; intel-workforce|
||||equity.ts is pay equity, not this|
|J07|Fines and Salik reconciler|BUILT|fleet (fines, tolls, recovery as|
||||proposal)|
|J08|Housing and bed spaces|BUILT|intel-ops housing|
|J09|Alumni and boomerang list|BUILT|intel-people alumni (consent)|
|J10|Absence shield|BATCH|desk.cover (cover while away)|
|J11|Sales quota balancer|NOT BUILT|connector (sales data), 24q|
|J12|Transcripts into reviews|N/A|24j "Not as written"|
|J13|Communication profiling|N/A|24j "Not as written"|
|J14|Bot logging in to portals|N/A|24j "Not as written"; the PRO files|

## 24k: fifth list

|ID|Idea|Status|Where or why|
|---|---|---|---|
|K01|Recruitment-agency tracker|BATCH|desk.agency (guarantee period;|
||||fees ledger is people.referrals)|
|K02|Outsourced-vendor SLA verifier|BATCH|desk.vendors (batch 2): counts at|
||||the door, a shown code (no scanner),|
||||deduction proposal for finance|
|K03|Fuel and maintenance anomalies|BATCH|desk.fuel (batch 2): fuel part|
||||only; sample day detail that ties to|
||||the fleet's statement lines. The|
||||ledger's fuel against leave and travel|
||||is not built: the demo has no leave|
||||for any driver in the fuel months.|
||||Upkeep anomalies not built|
|K04|Decision post-mortem log|BUILT|intel-people decisions|
|K05|Relocation soft-landing timeline|BATCH|desk.landing|
|K06|Career lattice, gratuity|BUILT|intel-pay lattice (engine only)|
|K07|Investor and board data room|BUILT|intel-people room|
|K08|ESG workforce report|BUILT|intel-people esg (home area off)|
|K09|Whistleblower channel|BUILT|intel-people whistle: flow only,|
||||says anonymity is not implemented|
|K10|Knowledge capture at exit|BUILT|intel-people knowledge (consent)|
|K11|Temp-worker dispatch|LEGAL|MOHRE position unread; licensed|
||||agencies only (24k, 24l)|
|K12|Building systems and energy|NOT BUILT|connector (BMS, door control)|
|K13|Duplicate-work radar|NOT BUILT|connector (Notion, Jira)|
|K14|Wearable health trends|N/A|24k "Not as written"|
|K15|Bias-by-outcome model|N/A|24k "Not as written"|

## 24n: UI and interaction ideas

Extend what is in the product:

|ID|Idea|Status|Where or why|
|---|---|---|---|
|U01|Command palette runs actions|BUILT|shell/actions/core.ts (run pay,|
||||renew, share, letter, clock-in)|
|U02|Exceptions-first Home board|BUILT|home/board|
|U03|"Why this number" drawer|BUILT|components/explain (more figures|
||||can adopt it; per-screen work)|
|U04|Dark mode|BUILT|theme tokens|
|U05|Undo toasts|BUILT|ui/Toast|
|U06|Role-specific Home|BUILT|home (employee, manager, IT, GM)|
|U07|QR on the letter verification|NOT BUILT|shared (people/verify)|

Build next (web, applicable):

|ID|Idea|Status|Where or why|
|---|---|---|---|
|U08|Split-screen document check|BUILT|docread (PagePane, Review)|
|U09|Inline spreadsheet mode|BUILT|grid (people, comp, run sheets)|
|U10|Density toggle|BUILT|prefs/density|
|U11|As-of scrubber|BATCH|desk.asof (headcount and engine|
||||figures; pay at today's rates)|
|U12|"See what changed" on net pay|BUILT|netchange|
|U13|Old-to-new diff in audit trail|BUILT|auditdiff|
|U14|Policy decision trees|BATCH|desk.trees|
|U15|Leave dates with team coverage|BATCH|desk.dates (a page beside the|
||||request sheet, not inside it)|
|U16|Draft branches for bonus pools|BATCH|desk.bonus (batch 2): drafts and|
||||sign-off; nothing posts; separate|
||||from the off-cycle bonus runs;|
||||structure drafts stay in|
||||intel-workforce|
|U17|Drag-to-delegate in who-signs|NOT BUILT|shared (governance routing)|
|U18|Natural-language undo drawer|NOT BUILT|shared (state, every slice)|
|U19|Auto-fix chips on errors|BUILT|autofix (IBAN, dates, names)|
|U20|Live paper preview of a letter|BUILT|asks/AskForm preview|
|U21|Focus-tunnel for pay run|NOT BUILT|shared (payrun screens)|
|U22|Copy-as-slide for charts|NOT BUILT|shared (every chart)|
|U23|Event modes (payday, audit)|NOT BUILT|shared (Home board)|
|U24|Smart empty states, sample import|NOT BUILT|shared (every list)|
|U25|Document dropzone for scans|BUILT|docread/DropDocument|
|U26|Paste-to-draft for requests|BATCH|desk.paste (batch 2): leave only;|
||||sends through the request form's own|
||||checks; letters not drafted|
|U27|Onion profiles (five facts)|NOT BUILT|shared (people profile)|
|U28|Onboarding progress track|BATCH|desk.landing (the new hire's|
||||own page, plain steps)|
|U29|Floating context pill|NOT BUILT|shared (shell)|
|U30|Prompt-to-view (build a table)|BATCH|desk.table (batch 2): the staff|
||||list only, no pay; reports/ask still|
||||matches to existing reports|
|U31|Print-and-courier queue|BATCH|desk.courier|
|U32|Sunlit and OLED themes|NOT BUILT|shared (theme tokens)|
|U33|Empathetic mode|NOT BUILT|shared (Home, notices)|
|U34|Anonymous aggregate pulse|BUILT|intel-people pulse (groups of 5)|

Later, native or connector work (phase 2, after the real backend; none is
built, none is safe now): WhatsApp, Teams, Slack cards; camera-first
dock; voice mode; Wallet passes; wearables; menu-bar and lock-screen
widgets; kiosks and NFC; browser extension; AR asset scanner; QR sticker
kits; room tablets; haptics; multiplayer cursors and co-editing;
ghost-cursor tutorials; offline-first sync. Status: NOT BUILT, `connector`
or backend (24n).

Not as written (24n): ambient colour glow for compliance; celebration
animations and gift cards; location-based presence rings; "Withdraw
earned wage" slider; "MOHRE-compliant language" suggestions; sound cues
on by default; geo-spatial live operations map. Status: N/A.

## Counts

24g to 24k: 79 rows (3 of them unnamed in the ledger). 40 BUILT before
batch 1, then 10 BATCH (batch 1: J10, K01, K05; batch 2: G09, G12, H14,
I09, J06, K02, K03), 15 NOT BUILT, 7 LEGAL, 7 N/A.
24n: 34 numbered rows plus the phase 2 list and the "not as written"
list. 15 BUILT before batch 1, then 8 BATCH (batch 1: U11, U14, U15, U28,
U31; batch 2: U16, U26, U30), 11 NOT BUILT. Batch 1 built eight ideas
(K05 and U28 share one module: the plan is the relocation timeline, and
its employee page is the onboarding track). Batch 2 built ten ideas in
ten modules. K03 is built in its fuel part only (upkeep anomalies are
not).

## The batch (built in this pass, `apps/web/src/desk/`)

|Module id|Path|Ideas|Who|
|---|---|---|---|
|desk-landing|#/desk/landing|K05, U28|HR, GM, manager, hire|
|desk-cover|#/desk/cover|J10|HR, GM, manager|
|desk-agency|#/desk/agency|K01|HR, GM (amounts)|
|desk-courier|#/desk/courier|U31|HR, GM|
|desk-trees|#/desk/trees|U14|everyone|
|desk-dates|#/desk/dates|U15|everyone (names: manager, HR)|
|desk-asof|#/desk/asof|U11|HR, GM (amounts)|

Batch 2 (same kernel family, same rules):

|Module id|Path|Ideas|Who|
|---|---|---|---|
|desk-paste|#/desk/paste|U26|everyone but a read-only seat|
|desk-concierge|#/desk/concierge|G12|everyone but a read-only seat|
|desk-table|#/desk/table|U30|HR, GM (no pay)|
|desk-safety|#/desk/safety|I09|everyone (counts: HR, GM, manager)|
|desk-week|#/desk/week|G09|everyone (own week)|
|desk-access|#/desk/access|H14|HR, GM, IT (no pay)|
|desk-vendors|#/desk/vendors|K02|HR, GM (amounts)|
|desk-fuel|#/desk/fuel|K03|HR, GM (amounts)|
|desk-equity|#/desk/equity|J06|HR, GM (amounts)|
|desk-bonus|#/desk/bonus|U16|HR, GM (amounts)|

Every one is a demo scene (LEDGER 24c): in-memory demo state, nothing
backed, nothing verified past the unit and render tests. Flags: each is a
kernel module (`requires: ["desk"]`) read through `@payroll/tenant`
`enabled()`; a tenant switches one off with
`modules["desk-<name>"].enabled = false`, and the module then has no
nav area, no palette entry, no item page and a route that answers "not on
for your company". The Ledger rulings the batch follows: decisions are
book, sign off or decline; nothing here is an approval, so "Waiting for a
decision" and the headline figures do not move; IT sees no pay; Hide
amounts masks every amount on screen and in the PDF, CSV and Excel files.
One exception, batch 2: "Write a leave request" (desk-paste, U26) sends
through the leave request form's own action, exactly as the form does, so
a request it sends lands with the approver and does appear in their
"Waiting for a decision". It sends only after the form's own checks pass
and has the form's own undo (withdraw).

### Per module: the steps it removes, and the settings it would add

Manual steps are counted by walking the job before and after (24b rule 6)
and are estimates until a client's own week is timed. Every setting below
is a hard-coded DEMO VALUE today (in `packages/demo-data/src/desk.ts` or a
`model.ts`); each is meant to move into the tenant configuration as the
module's settings (24m, 24q rule 1) and none is a rule of law.

- desk-landing. Before: a checklist in a spreadsheet, one chase message
  per owner (about 10 messages and a sheet per starter). After: one page
  per starter, tick or book (1 tap a step). Settings: the checklist (steps,
  owners, day offsets), the window of days a person counts as new (60).
- desk-cover. Before: read the person's task list, guess a colleague, ask
  each by message (4 steps per task). After: one proposal per task, one
  tap books them all. Settings: look-ahead days (30), the rule for a
  backup (same role, then same department, then the approver).
- desk-agency. Before: remember each agreement, check the leave date by
  hand, write to the agency and to finance (5 steps). After: guarantee end
  shown, hold and follow-up in 2 taps. Settings: agencies with their
  guarantee days and agreement reference (from signed agreements).
- desk-courier. Before: a list in a notebook, one call per handover (about
  6 steps per original). After: a queue with a run sheet and one tap to
  mark a run sent. Settings: the letter kinds that go on paper, the days
  from ready to delivered (3).
- desk-trees. Before: ask HR which leave or letter, wait for a reply (2
  steps and a wait). After: 2 to 3 taps to the company's own rule. Settings:
  the trees (questions and answers), which leave and letter they point to.
- desk-dates. Before: ask colleagues who is away, open a calendar (3
  steps). After: pick dates, see cover. Settings: the thin-cover line
  (50 in 100), the smallest group shown without names (5), the longest
  span (31 days).
- desk-asof. Before: ask for a headcount report at a date and wait. After:
  move a date. Settings: how far ahead (365 days).

Batch 2 (same method; seeds in `packages/demo-data/src/desk-more.ts`):

- desk-paste (U26). Before: open the request form, pick a type, pick two
  dates, type a reason (about 6 steps). After: paste the words you were
  about to send, check what it understood, press Send (3 steps). Settings:
  none of its own; it reads the leave types, balance and rules the request
  form reads. It sends only what the form's own checks (`problemOf`,
  `typesFor`, balance, overlap, service years) let through; a type that
  needs a file is sent to the form.
- desk-concierge (G12). Before: guess the bar word, open a panel, scan
  it (3 to 5 steps). After: type the job in a few words (1 step). Settings:
  the keywords each screen already carries; the company's questions.
- desk-table (U30). Before: open People, set filters one by one, export
  (5 to 7 steps). After: one sentence, then download (2 steps). Settings:
  none (it reads departments, roles and statuses as the company has them).
- desk-safety (I09). Before: print a sheet, collect signatures, file it
  (about 4 steps a person). After: read, tap (2 steps), counts without a
  chase. Settings: the trainings (title, minutes, points) in English.
- desk-week (G09). Before: write the week out for a manager from memory
  (about 5 steps). After: send the week the app already holds (1 step).
  Settings: how many weeks back (8).
- desk-access (H14). Before: ask IT by message for each system, one leaver
  at a time (about 7 messages). After: one list, mark or book (1 to 2
  taps). Settings: the list of company systems and who closes each.
- desk-vendors (K02). Before: compare door counts to an invoice by hand,
  write to finance (about 6 steps). After: the gap and a proposal in 1 tap.
  Settings: each vendor's people, hours, rate, agreed share, code.
- desk-fuel (K03). Before: read the card statement line by line (many
  steps). After: only the lines worth a question (2 taps each). Settings:
  the two-day line for a second fill.
- desk-equity (J06). Before: a spreadsheet kept by finance, re-checked by
  hand for vesting (about 5 steps). After: units, vested and the entered
  price on one page (0 to 1 steps). Settings: plans, grants, price and pool
  as the finance team types them; vesting months and cliff.
- desk-bonus (U16). Before: copy a spreadsheet for each way of sharing
  the pool, mail it for approval (about 6 steps). After: save, compare,
  send (3 steps). Settings: the rules offered (equal, by basic pay).

Batch 2 spec line for G09 (the ledger names this idea only in part): the
narrow reading built is "work from tasks and time" as a person's own week,
from the tasks given to them and the time they clocked, which they may send
to the person who decides their requests. It ranks no one, and no one sees
a colleague's hours unless the colleague sent them.

### Legal position of the batch (consistency check, not legal advice)

I found no open gate on the seven modules, so default-on is defensible,
under the register's rule that no screen claims compliance or lawfulness.
Two points were found and fixed in review and are PROPOSED register rows
(`docs/legal/register.md` is not edited here):

- D-PR1, check dates: a count of a very small team can name the person.
  Design chosen: a viewer who is not shown names sees counts only for a
  team of five or more, never a peer's undecided request; a read-only seat
  is never shown names; below five the page says so. The threshold is a
  design choice, as in P07, not a legal one. Gate: on.
- D-PR2, company by date: figures for a coming date would read as a
  forecast (register IP05, LEDGER 24l). Design chosen: the end-of-service
  and unused-leave figures are shown for today and past dates only, as
  computed entitlements; a coming date shows headcount and dated events
  only. Past pay uses today's rates, said on the page and in the files.
  Gate: on.

Batch 2 found no open gate either, and adds three PROPOSED register rows
(`docs/legal/register.md` is not edited here):

- D-PR3, access review (H14): it lists the company's own systems and
  equipment only, never a personal account, message or device; the leaver's
  name is shown to HR, the General manager and (as a list) IT, and no pay
  is read. Gate: on.
- D-PR4, my week (G09): hours and tasks are the person's own and leave the
  page only when they send them, to their approver, HR or the General
  manager. A line manager's team count of tasks is shown only for a team of
  five or more. No ranking, no per-person hours of a colleague. PDPL gate:
  on, to be read by counsel.
- D-PR5, vendor hours (K02): vendor staff are counted, never named. A
  deduction is a proposal on a vendor's invoice for finance to sign off, not
  a deduction from a person's wages. Gate: on.

Also noted, not rows: share plans (J06) show only the figures the finance
team typed and compute no valuation or forecast; short trainings (I09) are
English only, claim no certificate, and keep a count of five before a line
manager sees one; bonus drafts (U16) pay and post nothing, and a draft is
signed off by someone other than its maker.

Audit lines carry the idea's verb and an entry number, never a name, a
staff id, a typed note, an amount or an item link (test over every verb).

## Not built, and why (the rest of the list)

- `later`, safe but not yet built: none is left from the batch 1 list
  except G14's guardrail rules (LEGAL as written) and the upkeep half of
  K03 (service and repair anomalies; the fleet records one line each).
  U26 drafts leave only (letters are not drafted); G12 routes words to
  screens and does not answer questions about records.
- `shared`, needs an edit to a shell, theme, home or other module's
  screen, which a module may not make: U17, U18, U21, U22, U23, U24,
  U27, U29, U32, U33 (and U07).
- `finance`: H07, J05; `connector`: G17, H09, I12, I13, I15, J11, K12,
  K13 and the phase 2 list.
- LEGAL (no register row, advisor decision needed first): G03, G04, G05,
  H10, H13, I11, K11.
