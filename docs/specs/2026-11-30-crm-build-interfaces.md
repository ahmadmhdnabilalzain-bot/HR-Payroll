# CRM build: interfaces every agent builds against (task 16)

Read first: docs/BUILD-BRIEFS.md (SHARED HEADER, rules binding) and
docs/specs/2026-11-30-commercial-modules-contract.md. Foundations already
written (do not rename; ask the integrator, who owns them, to change):

- packages/contract/src/crm.ts: ALL schemas and types (template, records).
- apps/web/src/crm/model.ts: `CrmState`, `CRM_INITIAL`, `World`.
- apps/web/src/crm/actions.ts: `CrmAction`, input types, `CRM_TYPES`.
- apps/web/src/crm/words.ts + words-<area>.ts stubs (see Words below).

All agents share ONE working tree. Touch ONLY the files you own (below).
Other agents' files may be missing or half-written while you work: write
against the names here, typecheck your own files (`pnpm -r typecheck`
may show other agents' transient errors; ignore those, not yours).
Never run `git add`, `commit`, `push`, `merge` or `stash`: the integrator
commits. At most ONE heavy process (vitest / tsc) at a time per agent.

## Hard rules (from the shared header, repeated because they bite)

Lines at most 80 characters in every file (`node scripts/check-line-
length.mjs` from the repo root). Type sizes only 12/13/15/17/22/28/56 px;
ink/paper/grey only; 44 px tap targets; British spelling; Arabic for every
string (en and ar, same `{placeholders}`); never the word "approved" (say
sign off / book / decline); no `Date.now()` or `new Date()` (take `today`
from `useCrm().today`, reducers take `on`); product name only via
src/brand.ts; amounts only through `<Money/>` (src/ui/Money.tsx) or the
`Amt`/`AmountInput` in crm/bits.tsx so Hide amounts masks them and the IT
manager sees none; no price lists, no compliance / KYC / insurance-
regulation claim; fictional data only; motion fail-open
(ui/safeAnimate.ts for `.animate(`); no dead clicks (rows link); every
user action dispatches a `CrmAction` (audit.ts writes the trail line).
CSS: one shared sheet `apps/web/src/crm/crm.module.css` (core agent owns
it; screen agents add their own `crm-<area>.module.css` instead of
editing it).

## The module

- id `crm`, section `crm` (routes `#/crm/...`), requires nothing.
- DEFAULT OFF: manifest `sectors: []` (so no sector turns it on; a pack
  switches it on with `modules.crm.enabled`). Tests turn it on with
  `setTenantConfig` (see tests/unit for how other modules do it).
- state key `crm` (slice `CrmSlice`), action types `CRM_TYPES`.
- nav: areas in section "pay", new group "sales" (label Sales / المبيعات;
  the integrator adds the group in nav/groups.ts). Area ids:
  `crm.overview`, `crm.leads`, `crm.contacts`, `crm.pipeline`,
  `crm.activities`, `crm.quotes`, `crm.renewals`, `crm.nudges`,
  `crm.reports`, and in Setup `setup.crm-templates`.
- Seats (access.ts): HR and General manager and grant `sales_manager` =
  manager (all, sign off, templates, reassign); grant `sales_rep` = rep
  (create, edit own, send quotes for sign-off, no sign-off, no
  templates); grants `finance_officer` and `accountant` = read only
  (lists, records, reports; no action); everyone else none (the wall
  with a heading). IT sees no amounts (Money masks).

## Routes (`#/crm/...`, `rest` parts after the section)

| rest | screen | owner |
|---|---|---|
| (none) | Overview tiles | core |
| leads, leads/new, leads/:id, leads/:id/edit | lists, form, page | leads |
| contacts, contacts/new, contacts/:id | people | leads |
| companies, companies/new, companies/:id | companies | leads |
| pipeline (board), pipeline/list | board + list | pipeline |
| opportunities/new, opportunities/:id, opportunities/:id/edit | | pipeline |
| activities | all activities, filters, due dates | pipeline |
| quotes, quotes/new/:oppId, quotes/:id | | quotes |
| renewals, nudges | due for renewal list; nudge rules and queue | renewals |
| reports, reports/pipeline, reports/win-rate, reports/activity, reports/renewals, reports/forecast | | reports |
| templates | Setup page "CRM templates" | setup |

`CrmView.tsx` (core) switches on `rest` and imports each screen from the
file named below; every screen is `(props: { crm: Crm; ...ids })`.

## Files and owners (a screen file exports exactly these names)

core agent: access.ts, state.ts (reducer `reduceCrm`, `CRM_TYPES`
re-export), world.ts (`world(s: CrmState): World`, selectors), seed.ts,
audit.ts (`crmAudit(a, c)`), areas.ts, work.ts (`crmNotes`, `crmTasks`
for Home), ports.ts, useCrm.ts, bits.tsx, crm.module.css, module.ts,
module.ui.tsx, CrmView.tsx, Overview.tsx, templates.ts (`resolveTemplate`,
`templateById`, `allTemplates(state)`), words-core.ts.
leads agent: Leads.tsx (`LeadList`, `LeadForm`, `LeadPage`),
Contacts.tsx (`ContactList`, `ContactForm`, `ContactPage`, `CompanyList`,
`CompanyForm`, `CompanyPage`), words-leads.ts, crm-leads.module.css.
pipeline agent: Pipeline.tsx (`PipelineView` with board and list tabs),
Opportunity.tsx (`OppForm`, `OppPage`), Activities.tsx (`ActivityList`,
`ActivityForm`), words-pipeline.ts, crm-pipeline.module.css.
quotes agent: Quotes.tsx (`QuoteList`, `QuoteEditor`, `QuotePage`),
quotePdf.ts (`quotePdf(q, w, tpl, lang)`), words-quotes.ts,
crm-quotes.module.css.
renewals agent: Renewals.tsx (`RenewalList`), Nudges.tsx (`NudgeView`),
renewal-view helpers it needs, words-renewals.ts, crm-renewals.module.css.
reports agent: Reports.tsx (`ReportsHome`, `ReportPage` for each id),
reportData.ts (pure row builders used by screen AND pdf), reportPdf.ts,
words-reports.ts, crm-reports.module.css.
setup agent: Templates.tsx (`TemplatesPage`), words-setup.ts,
crm-setup.module.css.
engine agent: packages/engine/src/crm/* (+ tests in
packages/engine/tests/crm-*.test.ts, + `./crm` export in
packages/engine/package.json).
templates agent: packages/contract/src/crm-templates.ts (four shipped
templates as data, `CRM_TEMPLATES`, `crmTemplateById`) + tests in
packages/contract/tests/crm-templates.test.ts. Exported from the
contract index by the integrator.
api agent: packages/api/** for crm (migration, routes, handlers, tests)
and packages/contract/src/crm-api.ts (request and response schemas,
errors, examples), nothing under apps/web.
web test agent (later): apps/web/tests/unit/crm-*.test.ts*, e2e/crm.spec.ts.

## The hook every screen uses: `useCrm()` (core agent, useCrm.ts)

```ts
export function useCrm(): {
  data: DemoData; state: DemoState; dispatch: Dispatch; lang: "en"|"ar";
  say: Say; me: string; seat: Seat;
  access: "manager"|"rep"|"read"|"none";
  allowed: boolean;          // access !== "none"
  canWork: boolean;          // manager or rep
  canManage: boolean;        // manager
  w: World;                  // seed rows in front of state rows
  tpl: CrmTemplate;          // the template in force (edits applied)
  today: string;             // demo clock day (the AS_OF clock)
  act(a: CrmAction): void;
  who(id: string | null): string;    // a person's name in the language
  day(iso: string | null): string;   // formatted date
  word(k: keyof CrmVocabulary, plural?: boolean): string; // template noun
  label(x: { en: string; ar: string }): string;  // pick by language
  stage(id: string): CrmStage | undefined;
  money(n: number): string;  // plain text, only for PDFs and aria
};
export type Crm = ReturnType<typeof useCrm>;
```
`me` is the signed-in person id (use `meOf(data, state)` as payables
does). New ids come from the reducer; after a save, screens read the id
from `crm.state.crm` (the new row is last) or navigate back to the list.

## bits.tsx (core agent) exports

`Page({ title, children, actions? })`, `Tabs({ at })` (module tab bar),
`Amt({ n })`, `AmountInput({ label, value, onChange })` (fils from a text
amount: also export `parseAed(text): number | null`),
`StagePill({ id })`, `TimelinePanel({ kind, id })` (the dated timeline of
a record: its events plus activities, newest first, with an add-note
box), `AttachmentsPanel({ kind, id })` (list, add by name and kind from
the template's attachment kinds, remove), `ActivitiesPanel({ kind, id })`
(a record's activities with add, mark done), `Field`, `Empty`,
`RowLink`-style helper `useRowLink` is the shared one (src/ui or
wherever other modules import it from; reuse it, do not copy).

## Engine API (engine agent implements EXACTLY; `@payroll/engine/crm`)

All functions pure, amounts whole fils (number, safe integers; bigint
inside for products), dates `YYYY-MM-DD`, no clock, no Date.now. Inputs
are structural (engine does not import the contract): the fields named
below are all it reads.

```ts
quoteTotals(lines: {id: string; qtyMilli: number; unit: number;
  discountBp: number}[], vatPercent: number): {
  lines: {id: string; gross: number; discount: number; net: number}[];
  subtotal: number; discount: number; net: number; vat: number;
  total: number }
  // gross = round-half-up(qtyMilli * unit / 1000); discount =
  // round-half-up(gross * discountBp / 10000); net = gross - discount;
  // vat = round-half-up(sum of nets * vatPercent / 100), ONCE on the sum;
  // total = net + vat. Throws RangeError on an unsafe integer.
quoteRoute(total: number, tiers: {minTotal: number;
  role: "sales_manager"|"gm"}[]): "sales_manager"|"gm"|null
  // highest tier whose minTotal <= total; no tier reached: null
signOffCheck(i: { needs: "sales_manager"|"gm"|null; maker: string;
  signer: string; signerRole: "manager"|"rep"|"read"|"none";
  signerIsGm: boolean }): { ok: true } | { ok: false;
  why: "own"|"role"|"none" }
  // never the maker; needs gm only when signerIsGm; sales_manager is
  // satisfied by a manager or the gm; null needs: any manager
addDays(day: string, n: number): string
addMonths(day: string, n: number): string   // clamps to month end
daysBetween(from: string, to: string): number   // to - from
isoValid(day: string): boolean
quoteValidUntil(day: string, validityDays: number): string
renewalDates(wonOn: string, termMonths: number, remindDaysBefore: number):
  { dueOn: string; remindOn: string }     // dueOn = addMonths(won, term)
renewalStatus(r: {dueOn: string; remindOn: string; state: string},
  today: string): "not-due"|"reminder"|"due"|"overdue"|"closed"
  // closed when state !== "open"; reminder from remindOn; due on dueOn;
  // overdue after dueOn
nudgeSchedule(q: {sentOn: string|null; answeredOn: string|null;
  nudges: string[]; state: string}, rule: {enabled: boolean;
  afterDays: number; everyDays: number; max: number}, today: string):
  { due: boolean; n: number; nextOn: string|null; why: string }
  // n = nudges already logged. Only state "sent" and unanswered. First
  // nudge on sentOn+afterDays, then every everyDays after the LAST
  // logged nudge; none after max. `why` is a key: "disabled"|"not-sent"|
  // "answered"|"max"|"waiting"|"due"
forecast(opps: {id: string; stage: string; value: number}[],
  stages: {id: string; probability: number; kind: "open"|"won"|"lost"}[]):
  { byStage: {stage: string; count: number; value: number;
      probability: number; weighted: number}[];
    openCount: number; openValue: number; weighted: number;
    wonCount: number; wonValue: number; lostCount: number }
  // weighted = round-half-up(value * probability / 100) PER OPPORTUNITY,
  // summed (so the explain drawer adds up); won and lost not in weighted
forecastRows(same inputs): { id: string; stage: string; value: number;
  probability: number; weighted: number }[]   // for the explain drawer
winRate(opps: {stage: string; closedOn: string|null}[],
  stages: {id: string; kind: "open"|"won"|"lost"}[],
  from?: string, to?: string): { won: number; lost: number; open: number;
  closed: number; rateBp: number | null }
  // rateBp = won/closed in basis points, round-half-up; null when no
  // closed; from/to filter on closedOn inclusive
cycleDays(opps: {on: string; closedOn: string|null; stage: string}[],
  stages): number | null     // mean of won opps' closedOn - on, rounded
stageGate(t: {stages: {id: string; requiredAttachments: string[];
  requiredFields: string[]}[]}, toStage: string, have: {
  attachmentKinds: string[]; values: Record<string, string|number>}):
  { ok: true } | { ok: false; missingAttachments: string[];
  missingFields: string[]; unknownStage: boolean }
activityStats(acts: {owner: string; kind: string; due: string|null;
  doneOn: string|null}[], today: string): { open: number; done: number;
  overdue: number; dueToday: number; byKind: Record<string, number> }
leadsFunnel(leads: {state: string; source: string}[]):
  { total: number; byState: Record<string, number>;
    bySource: Record<string, number> }
percentBp(part: number, whole: number): number | null  // round-half-up
```

## Templates agent: `CRM_TEMPLATES: readonly CrmTemplate[]`

Four: `generic`, `trading`, `bank-products`, `insurance-renewal`; each
passes `CrmTemplate.parse`. Both languages in every label. Probabilities
rise along open stages; won 100, lost 0. Specifics: bank-products offer
types account, card, loan, savings, with attachment kinds that are the
CLIENT'S OWN checklist ("Client's own checklist: ..." wording, never
"KYC", never a regulatory claim); insurance-renewal: quote, bind,
renewal reminder 30 days before the end with `attachKinds` (policy
schedule, previous quote), nudge enabled; trading: goods and
construction materials, units tonne, piece, m3, delivery term field;
generic: lead, qualified, proposal, negotiation, won, lost.
`bank-products` is the default for the sample company (`CRM_INITIAL`).

## Words

Each area file exports `EN_X` (const object) and `AR_X` typed
`Record<keyof typeof EN_X, string>`. Keys are prefixed with the area
(`lead.`, `opp.`, `quo.`, `ren.`, `rep.`, `set.`, `core.`). Same
`{placeholders}` in both languages. Arabic is authored (add the header
comment NEEDS NATIVE REVIEW, already in the stubs).

## Tests each agent writes

Unit tests for the logic you own (vitest; web tests in
apps/web/tests/unit/crm-<area>.test.ts(x), engine/contract/api tests in
their packages). Web screen tests render with the demo state with the
module switched on and the seat set, assert headings, a row link, the
wall for a seat with none, masked amounts, and Arabic rendering without
raw keys. Use existing render tests (payables-render.test.tsx) as the
pattern for providers and state.
