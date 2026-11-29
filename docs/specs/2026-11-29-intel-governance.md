# Intelligence and governance: specification (seven ideas)

Date: 29 Nov 2026. Status: SPEC plus first build ("demo scene", LEDGER
24c). No idea here is past "demo scene": none is backed (no contract
schema, API route, migration or row-level security) and none is
verified on a real tenant.
Served: LEDGER 24b (least manual work), 24c (the bar), 24g to 24j
(rulings), 24m and 24q (module per tenant, hidden by flag, never
deleted), 24o, 24s and 24t (legal protocol). Source for law:
docs/research/2026-11-29-uae-intelligence-rules.md (the note).

This is engineering input, not legal advice. Nothing here is a
compliance claim, and no screen says the product or a client's use of
it is lawful. The client decides its own legal settings and remains
the controller of its data (24t rule 2).

## 0. Shape of the build

- One route section `intel`: `#/intel/<module>/...`. Sibling intel
  modules share it. Code: `apps/web/src/intel/governance/`. Data and
  pure rules: `packages/demo-data/src/intel-governance*.ts`.
- State: one append-only log slice (like OKR): `govLog`. Every
  derived fact (a finding resolved, a request approved, a reroute
  applied) is a function of the seed plus the log; undo removes the
  entry. Nothing here is an approval: `approvalItems` is untouched, so
  HR's "Waiting for a decision" stays 4 and no headline moves (net
  933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held).
  Areas carry no count.
- Audit: each action writes one trail line through `auditFor`. Lines
  carry the action and a record id, never a name, an IBAN or a basis
  (the trail reaches IT and item histories). `subject.personId` is
  left unset.
- Visibility is enforced in the resolver and the page, not by the
  route alone (`mayView` lets a subject open an item about
  themselves). A typed link for the wrong seat returns "not available".

### 0.1 Module registry and flags (tenant spec not on this branch)

`docs/specs/2026-11-29-tenant-configuration.md` is a spec; no tenant
module registry exists on this branch. So this build adds a small
registry in the package (`intel-governance-modules.ts`): seven module
ids, the settings each adds, and two flag tables:

- REAL tenant default per sector (what a client gets before anyone
  switches anything), and
- DEMO tenant (what this demo shows; as L01, "on for demo tenants").

The demo's sector is `bank` unless the address has `?sector=insurer` or
`?sector=sme`. An off module leaves no link: `Area.module` names the
module and `isReachable` drops the area when it is off (one-line shared
edit). A direct URL to an off module shows "Not switched on for your
company" and nothing else. When the real tenant registry lands, its
flags replace `modulesFor` (one function).

| Module | Real: bank | Real: insurer | Real: sme | Demo: bank | Demo: sme |
|--------|-----------|---------------|-----------|------------|-----------|
| fraud (1) | on | on | on | on | on |
| step-up (2) | on | on | optional: off | on | on |
| passport (3) | off | off | on | off | on |
| binder (4) | off | off | off | on | on |
| latency (5) | on | on | on | on | on |
| routing (6) | on (propose only) | same | same | on | on |
| law watch (7) | on | on | on | on | on |

Reasons: fraud and step-up follow the sector table in the tenant spec
(2.2, "Fraud controls"). Passport serves site-based work, so a bank
and an insurer have it off (24q: built and hidden). Binder compiles one
person's records into one file; the note (section 5) asks for a
purpose record, role access and retention: off for a real tenant until
those are set (24s default), on in the demo. Heatmap is process data
with small-group suppression; on. Routing never applies without a
person unless the tenant turns auto-apply on (it is off). Law watch
holds no personal data and fetches nothing; on.

## 1. Ghost-employee and payroll-fraud detector

Job. Find payroll records that need a person's look, rank them with
their basis, and let HR, the GM or a finance seat settle each with a
reason. It never says a person did wrong: the word is "needs checking".

Users. HR manager and GM; finance officer seat (read and settle).
Never IT, manager, employee. A person named in a finding cannot open it
(conflict of interest): the page says another reviewer takes it.

Data. Roster (employees, IBAN, Emirates ID, joining date), the one
expiry feed (papers on file), attendance and approved leave, the pay run
(who is paid). Held in an overlay file (`intel-governance-fraud.ts`)
because the demo roster has none of these: phone numbers (fictional
format "+971 00 555 NNNN": the 00 prefix is not an allocated mobile
prefix, so it cannot be real), the last IBAN change, and papers on
file for one new joiner. The roster itself is never edited. Device and
session facts: the demo holds none (no IP, no device id), so the rule
for them is defined in the port and has no seed. Nothing is invented.

Rules (each returns a finding with a basis list; identifiers masked):
- SHARED_IBAN: two active people on one account.
- SHARED_EID: two people on one Emirates ID number.
- SHARED_PHONE: two people on one phone number.
- IBAN_CHANGED_NEAR_RUN: account changed within N days (default 14)
  before the pay date, with no recorded second sign-off.
- NO_PAPERS_NEW_JOINER: joined within 60 days, in the pay run, no
  papers in the expiry feed.
- DORMANT_PAID: in the pay run, no attendance and no approved leave for
  N days (default 45).
Rank: a fixed weight per rule (shared EID 95, shared IBAN 90, IBAN
change 80, dormant 70, no papers 60, shared phone 40) plus 5 for each
extra signal on the same person. Shown as "Check first" (80 and up),
"Check soon" (60 to 79), "Worth a look".

Seed. Five findings come out of the rules run over the overlay (not
hand-written rows): one shared account, one shared phone, one IBAN
change four days before the pay date, one new joiner with no papers,
one dormant person still paid. Pay figures are not touched.

Rules of action. Each finding has an item page (`#/item/gov/f.<id>`).
Resolve needs a reason (explained, corrected, passed to the GM,
needs more evidence) and an optional note of 10 or more characters;
undo takes it back. Both are audited without names.

Legal gate and default. Flag on (sector table). Residual risk written
next to the switch: employee data analysis. The note, section 5:
"Each analytic ... is a purpose record with lawful basis, retention,
role access, DPIA link and a human-review path"; "No automated adverse
decision ... may only flag for a human"; Art 21 impact assessment for
systematic assessment with serious impact. Design chosen (24t): flags
only, human review, no automated effect, no accusation wording, role
limited, settle needs a reason. Proposed register rows: G01 purpose
record and DPIA link for payroll checks; G02 no automated adverse
effect. Verdict for both: advisor decision, conservative design above.

Acceptance.
1. Run over the seed it returns exactly five findings, ranked, each
   with at least one basis line and no unmasked IBAN, phone or ID.
2. Synthetic facts trigger each of the six rules and a clean set returns
   none; two findings about one pair are merged.
3. Employee, manager and IT cannot open a finding by typed link; a
   named person cannot open theirs; HR, GM, finance seat can.
4. Resolve without a reason is refused; undo restores it.
5. The audit line holds no name or identifier of the person.
6. HR's waiting count stays 4; the headline figures are unchanged.

Manual steps removed. Before: export the bank file, sort by account,
phone and ID in a spreadsheet, check joiners and leave by hand (about
6 steps, monthly, usually skipped). After: open the list; each finding
shows its basis (1 step, 1 tap to settle).
Manual steps before go-live: set the two windows; name the reviewer for
a finding that involves HR; record the purpose and the DPIA link.

## 2. Step-up approval

Job. A change that moves money to a new place (replacing a working
payroll IBAN) or pays outside the run (urgent bonus or off-cycle pay)
needs a maker, a different checker and a confirmation on the checker's
own device. A cooling-off window stops a late change from landing in
the coming run.

Users. Maker: HR manager, GM or finance seat. Checker: the other of HR
and GM (never the maker). The confirmation sheet belongs to the checker.

Data. A request: kind, person, new account (masked on screen) or
amount, reason, how the instruction reached the maker, raised on, maker.
Pay calendar (cut-off, pay date). Settings: cooling-off hours (default
24), cut-off days (default 3).

Rules.
- Maker is not checker; checker is not the person the pay is for.
- IBAN change: needed only when the current account passes its check
  digits and the new one differs. First entry for a missing account and
  correction of an account the check already rejects stay in the pay
  run's IBAN fix flow (they cannot receive money; nothing to protect).
- Instructed by voice, video, message or email: such an instruction is
  not an approval. The request can still be raised, flagged "came from
  outside the app"; the named person must approve it here. Urgency
  never shortens cooling-off or skips the confirmation.
- After the checker signs off, a confirmation sheet asks for a six
  digit code shown on the checker's second device. DEMO: the sheet
  shows both device and code, which simulates the prompt and proves
  nothing. REAL: the port `StepUpPort` (below) needs passkeys
  (WebAuthn) and the backend; the demo never claims strong
  authentication.
- IBAN change: effective from the later of (confirmation plus cooling
  off) and the next pay date after the run in progress when the
  confirmation falls within cut-off days of the pay date. The coming
  run is never changed by a request in this module.
- Off-cycle or bonus: after confirmation the item is "approved, to be
  paid by the normal route"; this module moves no money.

Port (defined in the package, not implemented):
`StepUpPort { challenge(requestId, approverId): ChallengeHandle;
verify(handle, response): boolean }`. Real implementation: WebAuthn
assertion bound to the request hash.

Legal gate and default. On for bank and insurer (sector table), SME
optional. No personal-data profiling; it is a control. Proposed
register row G03: out-of-band confirmation is a control, not
biometric: the demo code is not biometric; a real passkey is held by
the device (the app stores no biometric). Verdict: advisor decision.

Acceptance. (1) A maker cannot decide their own request; (2) a decision
without the confirmation does not complete; a wrong code is refused;
(3) a request raised within cut-off days says "applies from the next
run" with the date; (4) the existing IBAN fix flow and the 25,300.00
held figure are unchanged; (5) outside-the-app instruction is flagged
and cannot be approved from a pasted message; (6) IT cannot open it.

Manual steps removed. Before: a phone call or email to confirm a new
account (3 steps, unrecorded). After: 1 request, 1 sign-off, 1 code,
all in the trail.

## 3. Client-site credential passport

Job. A worker is cleared for a site only while the papers the site asks
for are in date; dispatch is blocked or warned.

Users. HR manager, GM. Site requirement sets are data per site.

Data. The one expiry feed gives Emirates ID, residence visa, labour
card, medical cover. The feed has no kinds for site medical fitness,
safety induction or driving licence; adding kinds would change every
count that reads the feed. So site kinds sit in a second register
(`intel-governance-passport.ts`) with the same row shape, and the
passport reads both; when the feed accepts site kinds the second
register folds in (shared-file edit, listed in section 9). Sites,
requirement sets and assignments are seed data (3 fictional sites).
Roster hook (read only): `RosterHook.assignments(siteId, date)`; the
demo implementation reads the seed assignments; the real one reads the
shifts module.

Rules. Cleared = every required paper in date on the day and through
the assignment end; Warn = a paper ends within 30 days or before the
assignment ends; Blocked = a paper missing or expired. Dispatch of a
blocked worker is refused; a warned worker goes only with the
dispatcher's acknowledgement (logged, undoable). No override.

Legal gate and default. Off for bank and insurer (24q), on for SME.
Holds papers' end dates only, no pay. Row G04 proposed: none beyond
the sector scope; verdict: text silent; flag off for sectors it does
not fit.

Acceptance. (1) Off: no link, direct URL says not switched on. On:
three sites list their workers with states; (2) an expired paper blocks;
(3) a paper ending after the assignment does not warn; (4) a blocked
worker cannot be dispatched; (5) no pay shown.

Manual steps removed. Before: chase each worker's cards and compare to
the client's list per site (4 steps per worker). After: one list, the
reason shown, one tap to dispatch the cleared.

## 4. Labour-dispute evidence binder

Job. One click compiles an employee's records for a case into a
letterhead PDF with contents page, content hash, verification code and
access log.

Users. HR manager and GM only. Opens only for an employee case with a
reason recorded; a typed link with no case and reason shows the open-
case form.

Data. Warnings, attendance summary, payslips and, only where the tenant
uses WPS, the salary-file entry (banks are excluded: tenant setting,
`wps: excluded` for bank, `required` for sme, `unconfirmed` for insurer
which the binder treats as excluded), policy acknowledgements, letters,
audit-trail excerpts about the person.

Rules. Pay data: shown to HR manager and GM; masked by Hide amounts;
the account is always masked. The hash is over the canonical content
before masking; a masked copy carries the same code (the file says so).
Every open, compile and download is an access-log entry (who, when, why).
The file states: "A record of what the system holds. It makes no claim
about admissibility or about any dispute."

Legal gate and default. Off for real tenants until a retention period
and a purpose record are set; on in the demo. Note section 5 and
11g: purpose, notice, role access. Row G05 proposed: dossier compile is
a purpose-limited use of HR data; retention is the tenant's. Verdict:
advisor decision, off by default.

Acceptance. (1) No reason, no dossier; (2) a bank tenant's binder has
no WPS section, an SME's has; (3) hidden amounts mask the pay figures
in screen and file; (4) the same content gives the same hash, one
changed fact changes it; (5) the access log lists every step; (6)
employee, manager, IT cannot open it.

Manual steps removed. Before: gather six record types from six places
(about 12 steps). After: reason, compile, download (3).

## 5. Approval-latency heatmap

Job. Show where approvals wait: median hours from request to decision,
by requester's department and request type, and by approver role.

Users. HR, GM, chairman (read only). It is process data: no person is
named, ranked or compared; approver axis is a role, not a name.

Data. Decided approval pairs (raised, decided, type, department,
approver role). Source: the audit trail where pairs exist, plus a
sample history (clearly marked) because the demo trail is short.

Rules. Cells under the minimum group size (setting; default 5; the note
suggests 10 for managers, who do not see this page) show "Fewer than 5
requests". A row or column total is hidden if any cell in it is
suppressed (no subtraction). No drill-down to a request or person.

Legal gate and default. On. Aggregates with a minimum cell size (note,
section 5, requirement 4). No row needed beyond G01's purpose record.

Acceptance. (1) a cell with 4 requests is suppressed; (2) a total that
would reveal it is hidden; (3) changing the minimum changes the cells;
(4) employee, manager, IT cannot open it; the chairman can, read only.

Manual steps removed. Before: pull timestamps from three systems into a
sheet (5 steps). After: one page.

## 6. Self-healing approval routing

Job. When the person who must sign is on leave, has left or has not
acted within the SLA (setting, default 24 hours), route to the next
delegate inside the who-signs authority.

Rules. The delegate is the role in `DELEGATE_OF` for that step. Never
the maker. Never a role that already holds another step in the same
chain (that would merge two required levels). Never someone away or
gone. If no delegate qualifies (the deputy seat has no holder in this
company), the result is a proposal for the owner: it says what is missing
and links to the who-signs table in Setup. The rule is shown in words;
each reroute is logged and can be undone. DEMO: reroutes apply to a
sample queue, not to the live approvals (`mayDecide` is untouched). REAL:
the port `ApproverResolver` replaces the holder lookup in the approval
service.

Legal gate and default. On, propose only; auto-apply off. Register row
G06: routing keeps each required level; a person always signs. Verdict:
supported by the note, section 13 ("Self-healing approvals: human
sign-off kept; log all").

Acceptance. (1) approver on leave routes to the delegate; (2) the maker
is never chosen; (3) a delegate who holds another step is refused; (4)
no holder gives a proposal; (5) undo restores; (6) SLA setting changes
what is flagged.

Manual steps removed. Before: notice the stall, chase, ask HR to
reassign (4 steps). After: found and routed, or one proposal to confirm.

## 7. Handbook law-change watch

Job. Keep a list of the official sources, record that a person checked
them, take a change note, and draft a SUGGESTED redline against the
stored policy text.

Rules. Sources are data (URLs from the note's source list S1 to S26;
partial URLs are marked as such). "Check now" records a manual check;
it fetches nothing (a browser demo cannot, and real fetching is a backend
job: port `LawSourceFetcher`). A change note has title, link, published
date, affected policy, and the quote the user pastes (required). The
product suggests the section by shared words (as policy ask does). The
redline is old against new wording, word by word; the new wording is
typed by the user: the product writes no law text. A sign-off task goes
to the other of HR and GM: "sign off / decline". Sign-off marks the
draft "approved to publish by hand"; nothing publishes, and the stored
policy text is never changed by this module.

Legal gate and default. On; no personal data. Row G07: the module is a
reading aid; the policy text is the company's.

Acceptance. (1) a note without a quote is refused; (2) the redline
shows removed and added words; (3) the stored policy is unchanged after
sign-off; (4) the drafter cannot sign off; (5) "check now" says it
fetched nothing.

Manual steps removed. Before: remember to read six sites, copy a quote,
retype the policy with changes (6 steps). After: paste once, edit the
words, one sign-off.

## 8. Legal register rows relied on and proposed

docs/legal/register.md holds L01 to L04 (clock-in) only. No row covers
these ideas. This build relies on the note (sections 5, 11g, 13) and
proposes G01 to G07 above for the register; they are NOT added here by
the build and are not cited as existing rows.

## 9. Shared-file edits (the module is registered, not merged in)

state.tsx (Section, slice, action, reducer); demo/route.ts (SECTIONS);
views.tsx; nav/types.ts (`Area.module`), nav/registry.ts
(`isReachable`), nav/groups.ts (three groups), nav/areas/index.ts;
nav/seats.ts (finance seat gets the fraud area, chairman gets latency);
demo/audit-actions.ts; demo/data/{types,adapter}.ts and two new data
files; item/{href,resolve,types,Fix}.ts(x); wpf-signing.ts (item owner
rows); demo-data index.ts; tests boundaries list; leak-routes.json.

## 10. Honest limits

Every idea is a demo scene. Nothing is persisted; a reload resets the
log. No server clock: "now" is the demo date. The confirmation code is
simulated. Routing does not move real approvals. Law watch fetches
nothing. Binder hash is a demo SHA-256 of canonical text, not a
signature. Site kinds are a second register until the feed accepts them.
