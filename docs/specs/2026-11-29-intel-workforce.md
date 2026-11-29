# Workforce intelligence: four modules (specification)

Date: 29 Nov 2026. Status: SPEC, built as "demo scene" (LEDGER 24c: no
contract schema, API route, migration or row-level security yet; nothing
here is "backed" or "verified"). Engineering input, not legal advice, and
not a compliance claim. Law statements are read from the repo's research
notes with their labels. No penalty figure is hard-coded.

Serves: LEDGER 24b (least manual work), 24c, 24g (idea 1 and 2), 24h (org
merge sandbox), 24k (pay equity inside the ESG report idea), 24m and 24q
(every module is registered and hidden per tenant), 24o (legal position),
24s and 24t (legal protocol: the advisor is the gate).

Sources read for this spec (all in this tree):
- docs/research/2026-11-29-uae-intelligence-rules.md (S1 u.ae, S6 CBUAE
  release of 22 April 2026, S4 DL 33/2021, S26 CBUAE F&P C 4/2024)
- docs/legal/2026-11-29-second-pass.md rows LB1, LB2, LB3, LB5, LB8, LB10
  and proposed L08
- docs/legal/register.md (this branch holds only L01 to L04)
- docs/specs/2026-11-29-tenant-configuration.md 2.4, 2.7, 3.6
- packages/engine rule packs: employment, gratuity, payroll, time.

## 0. Shared rules (all four modules)

- Folder `apps/web/src/intel/workforce/`; data in
  `packages/demo-data/src/intel-workforce*.ts`; one state slice
  `demo/intel-state.ts` (drafts, proposals, settings, flags).
- Rule figures come from engine rule packs resolved with the engine's
  `selectPack`, `requireParam` and `traceRule`, so every figure carries the
  status the engine reports (official, secondary, convention). Rules the
  engine does not hold live in a module-local pack
  (`intel/workforce/rules.ts`), each with a source and a status. Moving
  them into the engine employment pack is a follow-up (not done here).
- No probability, risk score, likelihood or court prediction anywhere
  (2.4 of the research note: no official basis). A schema test scans every
  output for such words and fields.
- No compliance status words ("compliant", "non-compliant", "lawful",
  "unlawful" as a verdict). "Required", "missing", "entered" only.
- Roles: HR and the General manager only (IT sees no pay; employees and
  line managers see nothing). The chairman signs in as role `gm` with
  `readOnly`: every page checks `state.readOnly` itself, because paths no
  area names are open to every role.
- Items are not approvals: nothing enters `approvalsInbox`, the Home
  inbox, the bell or "Waiting for a decision" (HR stays 4). Headline
  figures stay (net 933,730.94; gross 938,680.94; file 908,430.94 with
  25,300.00 held). A test compares them before and after every action.
- Hide amounts masks money (`useMaskText`, `<Money/>`, PDF `hideAmounts`).
  Percentages and counts are not masked by the shared mask; pay-equity
  gap percentages and posts stay visible, only money is masked.
- Audit lines carry the action, a draft or proposal id and counts only:
  never a name, employee id, `personId` or amount.
- Tenant words: no new hard-coded "the bank"; the module says "the
  company" and takes sector wording from the tenant settings.
- Arabic stays hidden (labels carry `ar` marked NEEDS NATIVE REVIEW).
- Decisions use "sign off / book / decline". Nothing changes pay,
  contracts, headcount or the live org chart: every output is a proposal
  or a draft.
- Registration (tenant spec 3.6): the kernel registry is not on this
  branch, so `intel/workforce/modules.ts` declares each module as data
  (`id`, `requires`, `settings` added, `defaults` per sector, areas,
  gate). Edits to shared lists are one-line each and listed in the report.

### 0.1 Module flags and defaults

- `intel.whatif`: demo tenants on; real tenants on (text read supports the
  figures; see gate). Requires: pay-run, people.
- `intel.emiratisation`: demo on; real on (targets and counting rule are
  entered by HR with their source; nothing is assumed).
- `intel.org-merge`: demo on; real OFF (text silent on workforce
  restructuring; sandbox only).
- `intel.pay-equity`: demo on; real OFF (no text read; aggregates only).
Disabling hides: navigation, search, palette, routes (a route of a hidden
module shows "Not on for your company", never a blank), downloads.

### 0.2 Settings added (entered by HR, with source, in Setup of the module)

- `sectorProfile`: bank, insurer, sme (demo default bank; replaced by the
  kernel's profile when it lands).
- `regulatedRolesOn`: on for bank and insurer demo tenants, off for sme.
  RULING (Claude's call): the tenant spec 2.2 lists the register off for
  a bank, but LEDGER 24o applies F&P to banks and insurers; the demo
  default follows 24o. The owner can overrule.
- `emiratisation.regime`: `CBUAE_SECTOR` (default bank, insurer) or
  `MOHRE_50`; `targetBps` (bank 4500, insurer 3000, sme empty), the
  `targetSource` text (required to save), `countingRule` (`all-staff` or
  `skilled-only`; convention, HR chooses), `requiredRounding` (`up`),
  `checkDate`, `mohreMonthlyContribution` (AED 10,000 as read, used only
  under `MOHRE_50` and labelled "illustrative, MOHRE sets the figure"),
  `permitFee` (empty: class and fee tables NOT FOUND in the text read;
  a person enters a figure with its source).
- `payEquity.minGroup`: fixed 5 (product rule, not editable below 5).

## 1. Labour-law what-if simulator (`intel.whatif`)

Job: before editing a contract, changing hours or starting a termination,
show the exact consequences and what the law needs and what is missing.
Manual steps removed: before 7 (look up service, gratuity, notice, leave
pay, caps, dates, checklist in separate places), after 1 (pick person and
change); nothing typed that the system knows.

Users: HR (all), General manager (all, read only to decisions it does not
own). Data: person record (joining date, basic, allowances, worker class,
probation end, contract notice days, grade, regulated role), unused leave.

Scenarios: `end` (resignation, termination, summary dismissal, probation
exit kinds as the engine names them, chosen by default from the person's
probation state), `contract` (change of basic pay and weekly hours).

Figures (each tied to the engine, each showing its rule status):
1. Notice: `calculateNotice` (days, last working date, job-search day flag,
   settlement due date, Art 53). A notice outside 30 to 90 days or a kind
   the engine refuses becomes a plain reason, never a throw.
2. End of service: `calculateSettlement` at the last working date
   (gratuity, leave pay; whole unused days, rounded down, from the leave
   accrual the settlement screen uses). UAE nationals: "not applicable:
   pension rules" as the engine words it. GCC nationals: the engine's own
   refusal. Notice pay is not an engine figure: shown only as "pay in lieu
   of notice, monthly wage / 30 x days (convention)" when chosen.
3. Unlawful-termination compensation (Art 47 as read, LB2): only as a
   user-chosen scenario "if a court finds the dismissal was for a proven
   serious complaint or case": cap = 3 x last monthly wage (cap official;
   wage basis convention), with the retaliation condition printed beside
   it and "gratuity and warning allowance are not prejudiced".
4. Deduction caps (Art 25, LB1, engine payroll pack): overall 50%,
   overpayment 20%, violation 5%, court debt 25% of the wage; an entered
   deduction is checked against its cap and shown as within or over by an
   amount. Deductions from final pay: 3-month lapse (ER Art 29, LB5) is a
   checklist line.
5. Dispute route (Art 54, LB3): claim up to and including AED 50,000 is
   decided by the Ministry; above, referral to court after the amicable
   step. Shown as "route", not a forecast.
6. Contract change: gratuity base effect, leave pay base, deduction caps
   at the new wage, and hours against the Art 17 limits (8 h a day, 48 h
   a week, engine time pack). Line: "needs the employee's written
   agreement" (product ruling, LEDGER 24j; the article is not read in the
   research notes, so it is shown with status convention).

Rules checklist (required / entered / missing, no percentage): written
notice given; notice within 30 to 90 days; reason recorded in writing
(for summary dismissal: written investigation, Art 44 as listed in LB2);
final dues by the Art 53 date; job-search day; the Ministry route known.
Regulated role (tenant flag on AND the person is flagged an authorised
individual, F&P C 4/2024): termination adds "CBUAE non-objection obtained
before termination, dismissal or removal (Art 4.11)" with the 4.12 route
for serious misconduct; the termination date cannot be confirmed until a
non-objection reference is entered; resignation adds "notify CBUAE within 5
business days (Art 10.4)" with the date (weekdays, convention) and "a
documented exit interview (Art 10.5)". A non-regulated person never shows
these steps.

Legal gate (advisor, 24t): supported by the text read for the figures and
the F&P items; text silent on any probability, so none. Flag on.
Data note: reads one person's pay record, shown to HR and the GM only,
never exported to a manager; audit line names no person.
Acceptance: see section 6, tests 1.x.
Manual steps after: HR confirms the case with the engine's checks and a
person signs the real letter; nothing here sends or changes anything.

## 2. Emiratisation optimiser (`intel.emiratisation`)

Job: show how one hire or one departure changes the Emirati share against
the tenant's target, the gap in posts, and the cost of options as
proposals. Manual steps: before 5 (count, divide, round, compare, price),
after 1.

Rules as read: CBUAE release of 22 April 2026 (S6): banks 45% by end 2026,
insurers 30% by end 2026, "sector target, not a legal quota for this
company"; the instrument that makes it binding on one firm and how
"critical roles" are counted are NOT FOUND. MOHRE contribution (S1) AED
10,000 a month per unfilled post, only under the `MOHRE_50` regime;
Cabinet Resolution 43/2025 text NOT READ, S1 sentence quoted; class and
fee tables NOT FOUND (entered by a person). CBUAE C 6/2025 (LB10) penalises
circumvention and false data, so the simulator reports share and gap only
and computes no fine (L08). Not engine `calculateEmiratisation` (that is
the MOHRE band logic).

Maths (pure, integer): share = nationals / base, in basis points, floor;
required posts = ceil(target x base / 10,000); gap = max(0, required -
nationals); hires of Emiratis needed to reach target = smallest n with
(E+n) x 10,000 >= target x (H+n). Counting rule `skilled-only` counts the
skilled flag held on the person record.

Scenarios: add hires (Emirati or not) at a grade; a departure of a named
role (any person); a role reclassification (skilled flag toggle). Options
are only ones that add Emirati posts; the cost of an option is the grade
starting basic x posts x 12 plus the entered permit fee, shown as a
proposal "to sign off or decline" held in the module (not an approval).

Warning (never optimise toward circumvention): any scenario that lowers
headcount, lowers the skilled count or reclassifies a role shows the
S1 sentence about Cabinet Resolution 43/2025 and, for a bank or insurer,
C 6/2025. Such scenarios are never offered as options, a share raised only
because a smaller base is counted is shown with the words "raised only
because fewer people are counted", and never as a gain. No status words.
Legal gate: supported (figures and targets only, as read); no contribution
formula for a bank; flag on. Data note: aggregates plus counts, names only
inside the HR and GM view for departures; audit line carries counts.

## 3. Org-merge sandbox (`intel.org-merge`)

Job: a private draft structure. Drag or "Move to" departments and roles;
see duplicate roles, redundancy cost, Emiratisation effect, pay bill change
and line conflicts; share read-only with the GM; export a letterhead PDF.
Manual steps: before 9 (spreadsheet, cost each person, count, check lines),
after 3 (move, mark, share).

Data: live org chart (`orgChart`, departments, jobs, grades), settlement
engine. A draft never writes to live data: the live org chart, headline
numbers and approvals are deep-equal before and after (test).
Rules: draft actions are `move-person`, `merge-unit`, `rename-unit`,
`mark-redundant` (and back), `set-manager`, `share`, `unshare`,
`delete-draft`, one reducer action each, so drag and "Move to" share code.
Duplicate role: the same role profile (job) at the same grade in two or
more draft units. Redundancy cost per person: notice (engine) + pay in
lieu (convention) + settlement (engine gratuity + leave pay); no statutory
severance beyond these is modelled (none in the research read) and the
screen says so. Emiratisation effect: section 2 maths plus the 43/2025
warning for any redundancy. Pay bill: monthly basic plus allowances of
those marked redundant. Conflicts: a report whose manager is marked
redundant or sits outside the unit chain; a manager at or below a
report's grade. Resolution: the "Set manager" menu per person.
Visibility: HR edits; GM reads shared drafts; the chairman reads totals
only (area `intel.org-merge-shared`, no per-person line, no PDF names).
Audit: counts and draft id only, no names. Legal gate: text silent
(workforce restructuring and notice to the Ministry are not in the notes
read): sandbox only, off for real tenants, no consultation, announcement
or notification feature. Data note: highly sensitive; a draft names people
only to HR and GM.

## 4. Pay-equity simulator (`intel.pay-equity`)

Job: before appraisals close, show unexplained pay gaps for like-for-like
staff across gender, nationality (as context, not a verdict) and tenure,
and the cost to close each gap as a proposal. Manual steps: before 8,
after 1; no automatic pay change.

Method (shown on screen): position in band (compa-ratio) = basic pay /
the band midpoint of the person's grade, so grade is neutralised. For each
comparison the raw gap is the difference of group means; the explained
part is what the pooled least-squares fit of position-in-band on tenure
years and latest rating attributes to the groups' different tenure and
rating; the unexplained part is raw minus explained. Nationality:
UAE national against others, "context: pay structures differ for UAE
nationals (pension is paid by the employer under separate rules), so this
is not a verdict". Tenure: under 3 years, 3 to 6, over 6 against the rest.
Small groups: any comparison where either side has fewer than 5 people is
suppressed in full (no figure, no cost, no count below 5), and no total
that would let a hidden group be derived is shown; files are built from the
suppressed rows. No individual is flagged, named or listed; no manager sees
anything; HR and the General manager only.
Cost to close: unexplained gap (percentage points of the band midpoint) x
group size x midpoint, monthly and annual, as a proposal for sign off or
decline; nothing changes in pay. Legal gate: no text read: aggregates only,
off for real tenants, on for demo. Data note: pay by protected
characteristic is special-category-adjacent; kept to aggregates.

## 5. Screens

`#/intel/whatif`, `#/intel/emiratisation`, `#/intel/merge`,
`#/intel/merge/<draftId>`, `#/intel/merge-shared`, `#/intel/equity`,
`#/intel/settings`. Explain drawers (`ExplainLink`) on every figure; PDF
with letterhead plus CSV and Excel through `DownloadDoc`; mobile 390.
Every control does something; disabled controls say why.

## 6. Tests (acceptance)

1.x What-if: each figure equals the engine call on the same inputs;
every person against every exit kind gives a result or a named reason;
UAE national shows not-applicable; cap = 3 x wage; AED 50,000 boundary;
checklist missing items; F&P items only for flagged people with the flag
on; no-probability scan.
2.x Emiratisation: 49/50-style boundaries do not apply; gap, required
posts, rounding, minimum hires; reduction scenario warns and is never an
option; share raised by smaller base carries its words; MOHRE contribution
only under that regime; unsourced inputs block with the reason.
3.x Org merge: move, merge, redundancy cost ties to engine, duplicates,
conflicts, live data unchanged, visibility by role and chairman, audit
without names, share and unshare.
4.x Pay equity: regression exactness on synthetic data, suppression below
5 in every output (screen rows, PDF, CSV), cost only for shown groups.
5.x Registration: flags hide areas; defaults; seat tests; headline, "4
waiting" and live chart unchanged after every action.

## 7. Honest limits

Demo scene only. Roles, notice days, skilled flags and regulated-role
flags in the demo are invented. The pay-equity method is a screening
view, not a statistical or legal finding. Notice pay and Art 47 wage basis
are conventions. The advisor's gates are consistency checks, not legal
advice (24t).
