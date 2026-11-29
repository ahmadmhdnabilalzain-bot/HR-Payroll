# Idea coverage: LEDGER 24g to 24k and 24n

Date 2026-11-29. Base 8a0461b4. Read, not walked: every status below is
from reading the code, the specs, the ledger and the legal register. Each
is a "demo scene" (LEDGER 24c); none is backed or verified. Nothing here
says the product, or a client's use of it, is compliant or lawful.

## How to read it

Status words (the four asked for, plus the reason a row is not built):

- BUILT: a demo scene exists. The Where column names the module, the
  nav area or the ledger line.
- BATCH: built in this pass, in `apps/web/src/desk/` (section `desk`).
  Its flag is per tenant (see "Flags" in the build note at the end).
- NOT BUILT: ruled "build" or "limited" but not found in the code.
  The reason follows: `shared` (needs an edit to a shared screen, theme
  or shell, which a module may not make), `finance` (needs the ledger,
  owned by another agent), `connector` (needs an outside account),
  `later` (safe, ruled build, left for the next batch).
- N/A: ruled out by 24q (still excluded for every client), by a list's
  "Not as written", or by 24o. Not a sector question.
- LEGAL: blocked by an open legal gate. No register row covers it (or
  the row is "not found"), so under 24s it needs an advisor decision and
  an OFF flag first. This pass adds no register row.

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
|G09|Work from tasks and time|NOT BUILT|title partly named (24g);|
||||`later`, needs a spec line first|
|G10|Salary advance request|BUILT|pay Loans: advance request goes|
||||to a decision (caps not checked)|
|G11|Delegation with rerouting|BUILT|intel-governance routing|
|G12|In-app concierge|NOT BUILT|`later`; palette actions and|
||||reports/ask cover part|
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
|H14|Exit IP protection|NOT BUILT|exit flow closes systems (IT);|
||||access review is `later`|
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
|I09|Safety micro-trainings|NOT BUILT|`later`; translations need|
||||native review (English only)|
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
|J06|Equity and profit-share view|NOT BUILT|`later`; figures typed by the|
||||finance team; intel-workforce|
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
|K02|Outsourced-vendor SLA verifier|NOT BUILT|`later`; QR check-in and a|
||||deduction proposal (finance)|
|K03|Fuel and maintenance anomalies|NOT BUILT|`later`; reads fleet costs|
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
|U16|Draft branches for bonus pools|NOT BUILT|structure drafts exist|
||||(intel-workforce DraftBoard);|
||||bonus pools: finance, `later`|
|U17|Drag-to-delegate in who-signs|NOT BUILT|shared (governance routing)|
|U18|Natural-language undo drawer|NOT BUILT|shared (state, every slice)|
|U19|Auto-fix chips on errors|BUILT|autofix (IBAN, dates, names)|
|U20|Live paper preview of a letter|BUILT|asks/AskForm preview|
|U21|Focus-tunnel for pay run|NOT BUILT|shared (payrun screens)|
|U22|Copy-as-slide for charts|NOT BUILT|shared (every chart)|
|U23|Event modes (payday, audit)|NOT BUILT|shared (Home board)|
|U24|Smart empty states, sample import|NOT BUILT|shared (every list)|
|U25|Document dropzone for scans|BUILT|docread/DropDocument|
|U26|Paste-to-draft for requests|NOT BUILT|`later`; leaves the demo's|
||||request actions to the desk|
|U27|Onion profiles (five facts)|NOT BUILT|shared (people profile)|
|U28|Onboarding progress track|BATCH|desk.landing (the new hire's|
||||own page, plain steps)|
|U29|Floating context pill|NOT BUILT|shared (shell)|
|U30|Prompt-to-view (build a table)|NOT BUILT|reports/ask only matches to|
||||existing reports; `later`|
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
this pass, 3 BATCH (J10, K01, K05), 22 NOT BUILT, 7 LEGAL, 7 N/A.
24n: 34 numbered rows plus the phase 2 list and the "not as written"
list. 15 BUILT before this pass, 5 BATCH (U11, U14, U15, U28, U31),
14 NOT BUILT. Eight ideas were built in this pass; K05 and U28 share one
module (the plan is the relocation timeline, and its employee page is
the onboarding track).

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

Audit lines carry the idea's verb and an entry number, never a name, a
staff id, a typed note, an amount or an item link (test over every verb).

## Not built, and why (the rest of the list)

- `later`, safe but not in this batch: G09, G12, G14 guardrail rules
  (LEGAL as written), H14, I09 (English only, translations need review),
  J06, K02, K03 (the demo fleet has no fuel line that breaks a rule, so
  the page would be empty), U26 (needs the request sheet's own
  validation to send, not just fill), U30, U16 (bonus pools need finance).
- `shared`, needs an edit to a shell, theme, home or other module's
  screen, which a module may not make: U17, U18, U21, U22, U23, U24,
  U27, U29, U32, U33 (and U07).
- `finance`: H07, J05; `connector`: G17, H09, I12, I13, I15, J11, K12,
  K13 and the phase 2 list.
- LEGAL (no register row, advisor decision needed first): G03, G04, G05,
  H10, H13, I11, K11.
