# Client demo (apps/web)

A browser-only demo of the product for a client showing: fictional
data from `@payroll/demo-data`, no backend, no network calls, nothing
sent. Entries are kept in the browser tab only (sessionStorage, see
"Keeping the story" below): a reload keeps them, "Reset the demo story"
in the person menu or `?reset=1` on the address starts the story again.

## Run and host

```bash
pnpm --filter @payroll/web dev      # http://localhost:5173
pnpm --filter @payroll/web build    # static site in apps/web/dist
pnpm --filter @payroll/web preview  # serve dist on :4173
pnpm --filter @payroll/web build:offline
# one self-contained file: dist-offline/mubinflow-demo.html, opens by
# double click (file://), no network, no server
```

- Hash routing (`#/section/rest`): every visit loads `index.html`, so
  a static host needs no rewrite rule, and the offline file works on
  `file://`.
- Arabic is always available: the top bar's language button
  (`العربية` / `English`) switches the whole app, right to left, and the
  choice is kept in this browser. The review status is said once, in
  that button's tooltip: the text is checked by an automated method and
  not reviewed by a native speaker. (`?ar=1` and `DEMO_AR_REVIEWED` no
  longer hide anything.)

## Look and shell (ink and grey)

- **Palette** (`src/theme/tokens.css`, the only place colours are
  written; `tests/unit/tokens.test.ts` checks every pair): ink and
  paper with one cool grey family (`--color-grey-100..700`). There is
  no accent hue: actions, the current state and the focus ring are
  near-black ink in light and near-white in dark. Colour is for state
  only and always with a word: red stops pay, amber is a check, muted
  green is done. Charts draw the month in focus in ink and the rest in
  grey (`--color-bar-1..4`). Light and dark are designed as equals.
- **Type:** nothing the templates draw is smaller than 13 (column
  headers, the sources line and calendar day letters included). Body 15 (17
  on phones), page title `--text-title` 34/40
  (28/34 on phones), a report's lead figure `--text-figure` 48/52
  (40/44), the Home figure `--text-hero` 56 (48). All in tokens.css.
- **Avatars** (`src/ui/Avatar.tsx`): initials on one of eight neutral
  tints (`--color-avatar-1..8`), picked by a hash of the person's id,
  so a rename keeps the face. Decorative: the name is always beside
  it. `?avatars=colour` shows the restrained colour set for comparison.
  Every face in the product, templates included, is this component.
- **Top bar** (`shell/TopBar.tsx`): wordmark, the role's section words
  (from the registry, `barFor`), search (Cmd+K and /), the bell (an
  ink dot when there is something unread), hide amounts, theme and the
  role menu. Home is a link; any other word opens its **section
  panel**.
- **Section panel** (`shell/SectionPanel.tsx`): a sheet under the bar.
  Left, **Waiting**: the section's areas whose count means a decision
  waits (the one that stops pay first, in red). Totals and open work
  in progress (documents running out, open incidents, punches to
  match, draft roster weeks, holds, help desk tickets, ...) are left
  out (`NOT_A_DECISION` in `nav/short.ts`); their own pages keep the
  count. Right, **Go to**: one row per group, opening its first area.
  Esc, a click outside or a pick closes it; arrow keys move.
- **Group tabs** (`shell/GroupTabs.tsx`): on an area's own page, the
  other areas of its group are tabs under the bar (not on records,
  not on the pay run's own steps).
- **Panels** (`reports/dash`): a dashboard is tiles (`Tiles`, a
  figure, its change against last month and a sparkline), then
  `Panel`s (one titled block with a quiet note: `TrendChart` from
  zero with September and October marked, `HBars`, `SplitBar`), then
  the details table. The owner brief and the board report open with
  `Summary` (three columns: what changed, needs a decision, at risk).
- **Home hero** (`home/PayRunHero.tsx`): one sentence, the net figure
  rolling from the last true total (`RollDigits`: only the changed
  digits roll, never a count-up; see "Data in motion"),
  its make-up, the step tracker and four cards (`PeopleStrip`: UAE
  nationals, who is off this week, documents expiring, who waits),
  each a link with its own picture. IT, the manager and the employee
  have their own Home.
  Depth on this card only: a 1 px inner top highlight, a hairline, a
  contact shadow and two soft ambient layers (dark: a lit top edge and
  an outline instead); the explain drawer has the same highlight. Once
  per load (`ui/firstReveal.ts`) a soft band of light crosses it (from
  520 ms, 1.8 s, transform and opacity, no pointer events) and the
  ready bar (from 260 ms, 720 ms) and the step rail (from 420 ms, 110
  ms apart) fill. Phone: a lighter shadow on the net card, no light.
- **First reveal in depth** (`ui/depth.module.css`): the payslip's
  head and net figure, and the Executive dashboard's lead tile, tip up
  from 9 to 10 degrees back in real perspective and settle flat (480
  ms, transform only, once per load, never on the pointer; half the
  angle on a phone, flat in print).
- **Bank moment** (`ui/flight.ts`, `home/useIbanFlight.ts`): one
  flight helper for the demo. When an IBAN passes, the held amount
  leaves the IBAN field as a chip in a fixed layer and lands on the
  salary-file total's end edge (420 ms on a spring, k 300, c 30); then
  it hands over: the chip shrinks to 0.6 and fades over 120 ms while
  the total starts its roll in the same frame, with a hair of give
  (1.03 to 1, 280 ms). Two legible amounts are never cross-faded.
  Home's top card, Home's issue list and the Fix step use the same
  call. The IBAN is saved as the chip lands, so on the Fix step the
  row turns "Fixed" after the flight, never before it. Reduced
  motion: no travel, a 120 ms fade.
- **Sign-off** (`ui/SignStamp.tsx`): one stamp for every signature
  (name, role, when, a check seal), shared by the pay run's Approve
  step, Home and the e-signature sheet (which adds the drawn or typed
  signature, the reference and the fingerprint as extra lines). A
  fresh signature plays one sequence from the moment of signing
  (`signSequence`): the card comes up (180 ms), the signature draws
  (from 100 ms, 560 ms: a stroke for a drawn one, a wipe for a name;
  the pay run signs the General manager's name in script), the stamp
  lands as the pen lifts (1.08 to 1 over 320 ms, cubic-bezier(0.2,
  0.8, 0.2, 1), the seal dropping in, a ring settling out over 600
  ms), then on the pay run the "Pay held until sign-off" pill turns
  "Pay released to the salary file" as ink sweeps across it (420 ms,
  the flight spring; `payrun/ReleaseStatus.tsx`). On the pay run the
  stamp spans the timeline and the right card's height eases (250 ms,
  `ui/heightTween.ts`). Signed on Home, the stamp lands beside the
  figure at once, the sentence above swaps from 280 ms and the card's
  height eases (250 ms). The words change at the click; only the
  visuals are late. A declined one is dashed, has no seal and simply
  lands.
- **List to record** (`ui/templates/listMotion.ts`): opening a row
  sends its face and name into the record's head (a view transition,
  280 ms); Back returns to the same row, scroll, search and filter.
  Without the API, or with reduced motion, a 120 ms dissolve.
- **Decisions on a row** (`ui/templates/RowDecision.tsx`): a list's
  `rowActions` show Agree / Decline only to the person who may decide
  (the record's own rule); everyone else reads who it waits for; the
  decider gets a quiet Undo. The toast carries the same undo.
- **Command palette** (Cmd+K and /, `shell/commands.ts`): areas, people
  and actions (enter bank details, sign off the run, decide a
  request, open a payslip), each offered only where the role may.
- **Phone:** its own Home, four tabs at the bottom (Home and the next
  three words, "More" holds the rest) and one overflow menu on the
  role avatar for notifications, hide amounts and the theme. Sheets
  rise from the bottom; targets are 44 px.
- **One footnote a page:** `PageFoot` (templates) writes the sources
  line "Fictional demo data. Rules as we read them." Pages not built
  on a template use `Footnote` (`components/explain`), which renders
  the same `PageFoot`. Provenance never goes in body copy, letters or
  anything a third party gets: no "(demo)", "(sample)" or
  "(fictional)" tags. Rule statuses live in the explain drawer.
- **Print:** a report (`ReportPage`), a letter (`Paper`) and the
  payslip print alone, black on white; the rules apply only while
  one is on the page (`body:has(...)`), so every other page prints as
  it is.

## For builders of other sections (stable API)

**Add a view.** One line in `src/views.tsx`:
`VIEWS["people"] = People` (a component taking `{ rest: string[] }`,
the path after the section: `#/people/emp-001` gives `["emp-001"]`).
A section appears in the top bar, the phone bar and the palette only
once it has a view, so there are no dead links. Link with
`hrefOf("people", id)` or move with `navigate("people", id)`
(`src/demo/route.ts`).

**Read and change demo state.** `useDemo()` (`src/demo/state.tsx`)
returns:

- `data: DemoData`: the company as the current state makes it
  (`src/demo/data/types.ts`). IBANs entered re-run the real salary
  file check through the package's `applyIbanFix`, so totals, held
  pay, issues and the pay-run amount all follow.
- `source: DemoSource`: `tryIban(ibans, employeeId, iban)` (would it
  pass, with the plain reason if not), `bankLetterIban(employeeId)`.
- `state: DemoState`: `role` ("hr" | "gm" | "manager" | "employee" |
  "it"), `hideAmounts`, `ibans`, `tasksDone`, `notesRead`,
  `resolved` (issue id to "reviewed" | "renewal"), `decided`
  (approval id to "approve" | "decline"), `focusIssue`, `sourcesOpen`.
- `dispatch(action)`: `role`, `toggle-amounts`, `iban` / `unset-iban`,
  `resolve` / `reopen`, `decide` / `undecide`, `focus-issue`,
  `sources`. Add new actions here (append only; do not rename).

**Shared rules** (`src/demo/derive.ts`, `src/demo/actions.ts`):
`openIssues`, `confirmations`, `notes`, `personOf(role)`,
`approvalBlockedBy`, `steps`, `runPhase` ("bank-details" | "approve" |
"declined" | "file"), and `useRunApproval()`.

**One source for live figures and approvals.** `figures(data, state)`
(`src/demo/figures.ts`) gives held net pay, what stops pay, what is
left to check, people on the run month's payroll and people active on
the report date; Home, the pay run, the dashboards, the owner brief
and the board report read it, and `beforeApproval()` in
`reports/dash/model.ts` (the "N stop pay, N to check" phrase, Fix's
own count included) is built on it. Approvals come from
`src/demo/approvals.ts`: `openApprovals` (all undecided),
`decisionsFor` (this role's own, sent), `approvalsShown` (a role's
list) and `mayDecide` (the checker, never the maker).
`tests/unit/figures.test.ts` holds every surface to the same figure
before and after both IBANs are fixed.
The pay run's Approve on Home and on the Pay run page must both use
`useRunApproval()`: it is disabled while any payslip has no bank
account or an IBAN that fails its check digits (the real API refuses
a whole run; the bank would reject a mistyped one; never a partial
run), and `blockedBy` names who holds it back.

**Explain any figure** ("why this number") with
`<Explainable explanation={...}>` from
`src/components/explain` and `useRunDetail()` (`src/demo/
useRunDetail.ts`, a lazy chunk: wrap its user in `<Suspense>` with
the plain figure as fallback, as the Home net figure does). On a
report, pass `figure.explanation` and `explain(row, col)` to
`ReportPage` (the total row is row `rows.length`); the page's one
note then says once that dotted figures open their working. A sum's
parts must add up to its result (`sumExplain`, checked by
`tests/unit/explain-figures.test.ts` against the figure on screen).

Role switches go through `useSwitchRole()`
(a quiet crossfade).

**Show money** only with `<Money value={fils} />` (`src/ui/Money.tsx`):
one formatter, tabular figures, eased on change, masked when amounts
are hidden. Never type a figure in a component. A change is
`<Money value={d} signed />`: "+AED 5.00" on a rise, "−AED 5.00" (the
true minus, U+2212, before the currency) on a fall, never a hand-set
sign beside it. Text is `formatMoney(f, lang)` or
`formatSignedMoney(f, lang)` (`src/i18n/format.ts`); CSV files keep a
plain hyphen (`lib/csv`).

**Copy.** Strings go in `src/i18n/en/*` with the Arabic twin in
`src/i18n/ar/*` (NEEDS NATIVE REVIEW). Data text comes from the
package. Never write "compliant", "approved", "certified" or
"guaranteed" (`tests/unit/demo-copy.test.ts`).

**Every row that looks pressable goes somewhere.** Use
`<RowLink>` or `useRowLink()` from `src/ui/RowLink.tsx` for any
notice, bell item, To do, Waiting, expiry or list row:

- `<RowLink href={hrefOf("time-off", id)}>...</RowLink>` renders a
  real `<a>` (44px tall, pointer, hover only under
  `@media (hover: hover)`, pressed state, inset focus ring).
- A row holding its own buttons ("Later", "Sign off"): pass `nested`
  (a `div` with `role="link"`, `tabindex="0"`, Enter and Space), or
  spread `useRowLink({ href })` on your own `li`. Presses that start on
  a control inside the row are left to that control.
- No `href` but `onActivate` (open a sheet, snooze): `role="button"`.
- `<RowChevron />` is the trailing chevron; `followHref(href)` moves.
- Every row carries `data-rowlink`, which the guard
  `e2e/no-dead-notifications.spec.ts` clicks one by one.

**Status, dead notifications (branch dc1, 27 Nov 2026).**
- Done: `RowLink`, `useRowLink`, `RowChevron`, `followHref` (above).
- Not done (Monday): the notice page `#/home/notices/<id>` with History.
- Not done (Monday): bell, Notices, To do and Waiting rows on RowLink;
  the 'Later' chip snooze with undo.
- Not done (Monday): guard `e2e/no-dead-notifications.spec.ts`.

### dc3 status (people and pay rows), wave 1

- Done: profile pay, leave, document, open-item and history rows open
  (RowLink); payslip "Paid to" and "Paid on" (HR/GM: past runs) link.
- Done: names in Team probation and appraisal and the approver on My
  profile open #/people/<id>. RowLink cherry-picked from dc1.
- Done (dead-click round): past-month payslip page (`#/people/<id>/
  payslip/<month>`), My payslips rows, payment records, appraisal rows,
  Help steps, `LinkItem` / `useItemLink` for list items (no link role
  on an `li`), and the guard `e2e/no-dead-clicks.spec.ts`.
- Not done: the minimal card, employment and document records (the
  item pages).

## PDF documents (stable API, `src/pdf/`)

Every document the demo shows can be saved as a real PDF file
(`application/pdf`, made in the browser as a Blob; nothing is sent
anywhere). One generator, no outside library: the writer and its
Helvetica metrics load in their own chunk on the first click (the
offline single file inlines it). Latin text only (Arabic is hidden).

```ts
import { DownloadPdf, usePdfDoc, type PdfDoc } from "../pdf";

type PdfCell = Cell; // string | number | { fils; signed? } (lib/csv)
interface PdfTable {
  columns: string[];
  rows: PdfCell[][];
  /** Per column; numbers and amounts default to "end". */
  align?: ("start" | "end")[];
  /** Bold under a rule (a report's total row). */
  total?: PdfCell[];
}
interface PdfSection {
  heading?: string;
  paragraphs?: string[];
  table?: PdfTable;
  kvs?: [string, PdfCell][];
}
interface PdfSigner {
  name: string; role: string;
  /** ISO date ("2026-10-27") or display text. */
  signedOn: string;
  /** Draw the company stamp beside the signature. */
  stamp?: boolean;
}
interface PdfDoc {
  kind: "report" | "letter" | "payslip" | "statement" | "list";
  title: string;
  subtitle?: string;
  /** "RPT-2026-1027-001"; worked out from kind and title if left out. */
  reference?: string;
  meta?: [string, PdfCell][];
  sections: PdfSection[];
  signers?: PdfSigner[];
  /** A4 landscape for wide tables (default portrait). */
  landscape?: boolean;
  /** Masks every amount inside the file as "AED ••••••". */
  hideAmounts?: boolean;
  /** The letter's own code (letterCodeOf(letterId, employeeId)) so
   * it resolves on the verification page; worked out otherwise. */
  verification?: string;
  /** Or the letter it is: the file works out the same code. */
  verifyOf?: { letterId: string; employeeId: string };
  /** Letters: the addressee block under the letterhead. */
  to?: string[];
  /** ISO; default the demo clock (2026-10-27). */
  generatedOn?: string;
}

buildPdf(doc: PdfDoc): Promise<Blob>        // lazy chunk
downloadPdf(doc: PdfDoc, filename?: string): Promise<void>
usePdfDoc(doc: PdfDoc): PdfDoc   // hideAmounts OR the viewer's rule
<DownloadPdf doc={doc | () => doc} filename? />
```

- Every file carries the letterhead (Zarqan Demo Bank, a fictional
  address, the vector mark, a thin rule), the title and reference,
  "Generated 27 October 2026" (the demo clock), "Page n of N",
  "Fictional demo data" and a verification code in the letters'
  scheme (`letterCodeOf`, "VL-XXXX-XXXX"), on A4 with 20 mm margins.
  Tables run over pages with the header row repeated; amounts are
  right aligned in tabular digits with the true minus (U+2212).
- **Hidden amounts and the IT role apply inside the file.** Always go
  through `<DownloadPdf>` or `usePdfDoc` (they OR in
  `amountsHidden(state)`, never override it to false); call
  `buildPdf` directly only in tests. Money cells become
  "AED ••••••" and every string is run through `maskMoney`.
- **Figures come from the screen's own model** (the rows a report
  draws, the payslip lines), never typed into the doc.
- `ReportPage` builds its PDF from its own columns, rows, total and
  figure (a `pdf` prop adds sections or sets `landscape`); every
  report on the template gets "Download PDF" in its head.
- Letters (bb1's template editor): pass `kind: "letter"`, `to`,
  the body as `paragraphs`, `signers` (with `stamp: true` for the
  company stamp) and `verifyOf: { letterId, employeeId }` (or the
  `verification` code itself), so the printed code resolves on the
  verification page. `letterPdf` in `people/papers/letter-pdf.ts`
  is the reference letter builder.

**Status (pdf1, 27 Nov 2026).**
1. Done: the generator, `DownloadPdf` and `usePdfDoc`, with unit tests
   (bytes, pages, summary figures, masking, IT, same bytes each time).
2. Done: every ReportPage report, plus audit, gratuity, comp plan,
   inspection pack, payslip, every "why this number", letters, verification,
   e-sign, salary file, settlement, bonus, commission, hiring budget and org
   chart.
3. Done (29 Nov): anomaly checks, error-remedy sheets, letters from the
   request catalogue (`pdf/letter.ts`, `LetterDoc` to `PdfDoc`), request
   records (`pdf/ask.ts`), template previews, report templates and the
   auditor's view. One letterhead lives in `pdf/letterhead.ts`.
   **Print and Download are the same PDF**: use `<PrintPdf>` (opens the
   file in a tab); never call `print()` on a screen (a unit test fails
   if a component outside `src/pdf/` does).
4. e2e: pdf.spec and fix4 pass. explain-figures (exec dashboard), leak-scan
   for the GM on dashboard-exec, and an exit-files axe timeout still fail.
   They look like d3e's dashboard changes or load, but none of the three has
   been checked against a clean d3e build yet.
5. No full gate run after the last commit (machine freeze).

## For builders of area packages (WP2 to WP10)

The shell follows `docs/design/2026-11-26-navigation-map.md`. Each
package owns one folder under `src/` and one registry file
`src/nav/areas/<package>.ts` (already created, exporting an empty
`AREAS`). Never edit shared files: `nav/registry.ts`, `nav/groups.ts`,
`nav/areas/index.ts`, `views.tsx`, `shell/*`, `ui/templates/*`. Ask WP1
for a new group, route or template change.

**1. Register an area** (`nav/types.ts`, `Area`). Panels, the phone
section pages and search list only areas whose `status` is `"live"`,
whose role is allowed and whose route has a view: no dead ends.

```ts
// src/nav/areas/pay.ts (WP6)
import type { Area } from "../types";
export const AREAS: readonly Area[] = [
  { id: "pay.loans", section: "pay", group: "owed",
    label: { en: "Loans and advances", ar: "القروض والسلف" },
    status: "live", archetype: "LF", roles: ["hr", "gm"],
    route: { section: "pay-run", rest: ["loans"] },
    count: (c) => loansWaiting(c.data, c.state),  // things waiting
    keywords: "loan advance instalment" },
];
```

- `section`: people, time, pay, reports, setup, requests, me.
  `group`: an id from `nav/groups.ts` (map section 2).
- `route`: a hash route. Hash ids stay `pay-run` and `time-off`.
  Today the views are home, pay-run, people, time-off, reports and s
  (section pages). A package that needs a new top-level route asks
  WP1; otherwise it routes under an existing one and reads `rest`
  (for example `#/people/team/org`, handled inside People).
- `route` may be a function of `{ data, state }` (for example the
  viewer's own payslip).
- `count`: things waiting (map section 2), not totals; 0 or null
  shows nothing. `stopsPay: true` makes it red (one per panel at most).
- Bar words per role are fixed in the registry: HR and GM see Home,
  People, Time, Pay, Reports, Setup; manager and employee see Home,
  Pay, Time, Requests, Me. A word with no live area is not shown.

**2. Build the screen from a template** (`src/ui/templates`). Strings
the template shows itself come from the `tpl` catalogue; your own
labels go in your package's catalogue file or as `Localized` values.
Money is always `<Money/>` or `formatMoney`; dates via `formatDate`.

Every template opens with **`PageHead`** and ends with **`PageFoot`**;
use them directly on a page of your own. `PageHead` props: `title`,
`lede?` (17/24, 72ch), `crumbs?: { label, href }[]` or `back?`,
`badge?` (a status pill beside the title), `actions?` (at most one
filled button a page), `meta?` (a line under the lede, such as a
period stepper). The title sits at one y on every page, 96 px under
the bar: without group tabs the breadcrumb row is reserved above it;
under group tabs there is no breadcrumb (the tabs say where you are)
and the title sits 56 px under the tabs (`useGroupTabs` in
`shell/GroupTabs.tsx`). Content placed above `PageHead` breaks this.
`StatusPill { tone: ok|warn|stop|neutral|done, pill? }` is a dot and
a word; the word stays ink. `MoreMenu { items: { label, onSelect,
disabled?, hint? }[] }` holds secondary actions.

**LF, `FilterList`**: lists, queues, ledgers, boards.
Props: `title`, `lede?`, `columns: { key, label, end?, render(row) }[]`
(column 0 is the row's name), `rows`, `rowKey(row)`, `searchText?(row)`
(enables search), `searchPlaceholder?`, `filters?` (more controls
beside the search), `segments?: { id, label, match(row) }[]` (the
first is selected; each shows its count; past four they scroll
sideways), `rowHref?(row)`, `avatar?(row): { id, name }` (the
person's face beside column 0), `rowActions?(row)` (secondary buttons
in a column of their own), `summary?` (five rows or fewer get a band
of counts above the table, by default the segments'), `empty`,
`emptyAction?`, `actions?`, `meta?` (under the lede: a page's one
figure, a status line or its controls, so nothing sits above the
h1), `crumbs?` / `back?`. Column headers are sticky, rows 56 px; on
phones each row is two lines.

```tsx
<FilterList title="Loans and advances" rows={loans}
  rowKey={(l) => l.id} searchText={(l) => l.name}
  rowHref={(l) => hrefOf("pay-run", "loans", l.id)}
  segments={[{ id: "all", label: "All", match: () => true },
    { id: "due", label: "Due this month", match: (l) => l.due }]}
  columns={[{ key: "n", label: "Person", render: (l) => l.name },
    { key: "b", label: "Balance", end: true,
      render: (l) => <Money value={l.balance} size="sm" /> }]}
  empty="No loans." />
```

**RT, `RecordTabs`** (+ `KeyValues`): one record with a summary strip
of at most three figures, then tabs. Props: `title`, `lede?`, `back?`
or `crumbs?`, `stats: { label, value }[]`, `tabs: { id, label,
render() }[]`, `tab?` and `onTab?` (drive the tab from the route),
`actions?`, `status?: { word, tone }` (a pill beside the title),
`next?` (what happens next, one sentence above the actions),
`history?: { when, what }[]` (newest last; after the tabs on
phones).

```tsx
<RecordTabs title={p.name} back={{ label: "Loans", href: hrefOf(
  "pay-run", "loans") }} stats={[{ label: "Balance",
  value: <Money value={l.balance} /> }]}
  tabs={[{ id: "terms", label: "Terms", render: () => (
    <KeyValues items={[{ label: "Instalment",
      value: <Money value={l.instalment} /> }]} />) }]} />
```

**FA, `ApprovalForm`**: a side sheet; submit sends a request to the
approvals inbox with maker and checker named. Props: `open`, `title`,
`fields: { key, label, kind: text|number|date|select|textarea,
required?, options?, help?, initial? }[]`, `maker`, `checker`,
`submitLabel`, `onSubmit(values)` returning an error sentence or null,
`onClose`. Record the request in the store with your own appended
action (state.tsx, append only) and add its approval to the inbox the
way `time-off.ts` does (`sessionApprovals`).

```tsx
<ApprovalForm open={open} title="Give a loan" maker={hr} checker={gm}
  submitLabel="Send for approval" onClose={() => setOpen(false)}
  fields={[{ key: "amount", label: "Amount (AED)", kind: "number",
    required: true }, { key: "months", label: "Months", kind: "number" }]}
  onSubmit={(v) => { dispatch({ type: "loan-request", values: v });
    return null; }} />
```

**CA, `MonthCalendar`**: people as rows, days as columns, weekends
shaded. Props: `title`, `lede?`, `month` (`YYYY-MM`), `monthLabel`,
`rows: { id, label }[]`, `events: { rowId, start, end, tone:
booked|waiting|holiday|shift, label }[]`, `onMonth?(step)`,
`agenda?` (false when the page lists the month itself), `legend?`
(what each tone means here), `children?` (the page's own list under
the grid). The grid draws bars only: labels are never squeezed into
a day column, they are the month's list under the grid (day, what,
whose, the tone's word), which replaces the grid on phones. Row names
wrap and stay put while the days scroll; the month stepper is the
head's meta line.

```tsx
<MonthCalendar title="Rosters" month="2026-10" monthLabel="October 2026"
  rows={staff.map((x) => ({ id: x.id, label: x.name }))}
  events={shifts.map((s) => ({ rowId: s.who, start: s.from, end: s.to,
    tone: "shift", label: s.name }))} />
```

**RP, `ReportPage`**: title, period, one figure (`--text-figure`),
an optional chart, one table with optional bars (per mille of the
largest), CSV (formula-safe, BOM) and print. Props: `title`,
`period`, `figure?`, `chart?` (`BarChart { data: { label, value,
focus? }[], label }` or `Waterfall { steps: { label, kind:
total|change, value }[], label }`), `columns: { label, end? }[]`,
`rows: Cell[][]` (a `Cell` is text, a number, or `{ fils, signed? }`,
drawn through `<Money/>` and written to CSV as a plain number),
`total?` (bold under a 2 px rule), `bars?`, `note?`, `meta?`,
`crumbs?`, `foot?` (before the sources line), `explain?(row, col)`
(a cell's working), `csvName`. Amounts written in `note` are masked
with the rest when amounts are hidden or the viewer is IT.

```tsx
<ReportPage title="Loans report" period="October 2026"
  figure={{ label: "Outstanding", value: <Money value={total} /> }}
  columns={[{ label: "Person" }, { label: "Balance", end: true }]}
  rows={loans.map((l) => [l.name, formatMoney(l.balance, lang)])}
  csvName="loans-2026-10.csv" />
```

The head shows **Download PDF**, **Print** and **Share** on every
report; **Download** (CSV and Excel, `ui/DownloadData`) sits beside
them. `rowHref?(row)` makes a row's first cell a link to the row's
item or area.

**Data downloads (owner rule).** Wherever a table, list, report or
statement can be downloaded as PDF it can also be downloaded as CSV
and Excel (.xlsx), and nothing else. `DownloadData` takes a `PdfDoc`
(one sheet per table, then a "Details" sheet of its fields; a
letter's body is not exported) or plain sheets (`lib/exportData`),
and applies the viewer's rule once: hidden amounts or the IT role
make every amount "AED ••••••". `DownloadDoc` is `DownloadPdf` plus
`DownloadData` from the same doc; `FilterList` with `pdf` and
`ReportPage` get both for free. `lib/xlsx` writes the file (stored
zip, inline strings, bold frozen header, AED format on amounts).

- **PDF**: Download PDF is the shared generator (`src/pdf/`,
  "PDF documents" above), built from the report's own rows, total
  and figure, so every report gets a real file. The older seam in
  `ui/templates/reportPdf.ts` (`registerReportPdf`, print-sheet
  fallback) is kept for any caller; ReportPage no longer needs it.
- **Share**: the system share sheet where there is one (Safari),
  else the link is copied with a toast.
- **Item links** (`reports/dash/itemSeam.ts`): `itemHref(type, id)`
  and `areaHref(words)` decide where a dashboard tile, row, point or
  Before sign-off item opens. Today: the Fix step, Home's Decisions
  or the right report. When the item pages publish their own
  `itemHref`/`<ItemLink>`, swap the body of `itemHref` there; callers
  stay as they are.

**ST, `SettingsPage`**: grouped settings with an edit sheet and a
change log. Props: `title`, `lede?`, `groups: { title, items: { key,
label, value, help?, editable? }[] }[]`, `log: { when, who, what }[]`,
`onSave?(key, value)` returning an error sentence or null.

```tsx
<SettingsPage title="Overtime policy"
  groups={[{ title: "Rates", items: [{ key: "day", label: "Weekday rate",
    value: "125%", help: "Of the hourly basic wage", editable: true }] }]}
  log={changes} onSave={(k, v) => { dispatch({ type: "set-rule",
    key: k, value: v }); return null; }} />
```

**Letters, `Paper` and `PaperLine`**: a letter as a page (letterhead,
reference, date, signature, a readable measure) that prints alone.
Props: `company`, `title`, `label`, `reference?`, `date?`, `sign?`,
`children`; `PaperLine { label, value, total? }` for figures. The
letter's own text never carries a caveat.

**SF** (step flow) is the Pay run stepper; reuse it through WP6. The
pay run has its own head (the month, the run's state and its one
action in a sticky bar, `payrun/RunBar.tsx`); exactly one step is
current (Fix while bank details hold the file, then Approve, then
Pay), and the open step keeps its ring.

**3. Words.** Never "compliant", "approved", "certified" or
"guaranteed" on screen (tests enforce it). The verb is "sign off", the
noun "sign-off", the past "Signed off". The product is MubinFlow. A
figure not worked out reads "Not computed". No provenance in body
copy ("in this demo", "demo date", "sample"): the date is "the report
date", and the one footnote says the data is fictional. No "engine"
or "fils" on screen. Source statuses stay inside the explain panel.
Severity words: "Stops pay" and "Check". The rules and their findings
are in `docs/demo/copy-audit.md`.

## Decisions (Claude's calls)

- **Shell:** no sidebar. Slim top bar, section panels and group tabs
  (see "Look and shell" above).
- **Home:** the first screenful answers "can October be paid, and what
  is my next step": one status sentence with one primary action, the
  net figure with its make-up and the salary-file split, the progress
  steps, at most three issues ("N more to review" expands), and
  approvals. Setup to confirm, expiries and departments sit below.
- **Signature moment:** entering an IBAN re-runs the real file check
  (both blockers: Priya Nair's missing IBAN, Juma Al Zaabi's typo);
  the held amount rolls into the file total, the issue count drops, the
  steps advance and the sentence changes. "Fill from bank letter" types
  the fictional letter's IBAN for the presenter.
- **Theme:** light by default on wide screens (projectors), the
  system's choice on phones; dark one click away.
- **Data:** one adapter (`src/demo/data/adapter.ts`) is the only file
  importing the package, loaded as a lazy chunk so the engine's
  gratuity code stays out of the entry chunk.
- **Money:** integer fils; tweens step in whole per mille (bigint).
- **Motion:** CSS and small hand-written code (`ui/flight.ts`,
  `listMotion.ts`, `ui/Rolling.tsx`, `ui/chartMotion.ts`), with GSAP
  left only for the org chart, the opening film and the days-left
  roll; no Motion library. FLIP reorder, rows stagger 90 ms when
  revealed, crossfade on theme and role switches.
  `prefers-reduced-motion` turns all of it off. Figures and charts:
  "Data in motion" below.
- **Frame capture:** the signature moments (explain working, sign-off,
  bank flight, Home hero, first reveals) are CSS animations and Web
  Animations only, no GSAP, each finite and timed from one start, so a
  capture can pause `document.getAnimations()` and seek `currentTime`
  frame by frame. The one exception is the IBAN save: the flight's
  animations seek, but the save (and so the total's roll) starts from
  the flight's finish event, so let the flight play out in real time
  before capturing the roll.
- **Lint:** the repo has no linter: `pnpm typecheck`, `pnpm lines` and
  the style tests are the checks.

## Decisions: People and Time off (Claude's calls)

- **Roles:** the switcher has five views (the IT manager is described
  under WP10 below). HR manager and General
  manager see everyone and everyone's pay. Team manager is Arjun Menon
  and sees himself and the people whose time off he decides. Employee
  is Jose Reyes and sees only himself. People opens straight on his
  profile. All four people come from the data: HR and the GM are the
  run's maker and checker, the employee is the overtime case, and the
  manager is his approver. Visibility is checked on every People path,
  so a deep link or a role switch falls back to "outside your view".
- **Pay visibility:** the person, HR and the GM. A manager sees the
  team's profiles without pay.
- **Approver rule:** the same as the package's (the most senior person
  in the department, same location first). Where that would be the
  person themself (the GM), the HR manager decides instead, so maker
  and checker always differ. A test checks the rule against the
  package's own leave approvals.
- **Data:** `src/demo/data/people.ts` is the adapter's People and Time
  off half. Only adapter.ts imports it, so it stays in the lazy chunk
  (the boundaries test lists it). `people-explain.ts` maps a payslip
  line to the shared explain contract. Amounts are money values,
  inputs read as plain steps ("Days paid: 31 of 31"), and raw fils,
  rule ids and codes are never shown.
- **Requests in the store:** a new request is `request-leave` (ids made
  in the reducer). It carries its own approval id, so Home's inbox,
  the Time off list and undo all read the one `decided` map. Package
  requests that are still pending follow the same map. Withdraw (with
  undo) removes a waiting request from the inbox.
- **Balances:** annual leave re-runs the engine's `balanceHalves` with
  every booked and waiting request. A leaver (no balance figure)
  shows the package's `availableDays` and its basis note. Sick and
  unpaid leave are shown as days used this year. Neither has a balance,
  and both say how the days are paid.
- **Day count:** the engine's `countLeaveHalves` on the working basis,
  with the demo's Saturday and Sunday weekend. There is no
  public-holiday calendar in the data, and the sheet says so. Requests
  are whole days only, with no half days.
- **Words:** booked, waiting, declined, withdrawn. "Approved" is never
  shown. A decision made in the demo names the person, the role and
  the date ("Booked by Arjun Menon, Operations manager, 27 October").
  Package requests booked before the demo show only "Booked", because
  the data has no decision record. Dates are written out ("2 to 6
  November"), with the year only outside 2026.
- **Motion:** one moment per flow. Rows in the People list stagger in
  at 90 ms (the first six). A sent request arrives at the top of the
  list with a short accent wash. Sheets slide 250 ms in and 200 ms
  out. Reduced motion turns all of it off.
- **Critique pass:**
  - The lists are inset grouped lists: radius 12, separators inset
    16 px, no bordered cards.
  - Severity is an 8 px dot beside a neutral word. Open items say
    "Stops pay" (no IBAN, or an IBAN that fails its check) or "Check".
  - Colour is for state only, so calendar bars and status words are
    neutral (ink and grey).
  - People has segments: all, needs attention (open items) and
    leavers. Its department picker is our own listbox, not a native
    select.
  - The profile opens with three facts: net pay, annual leave left and
    years of service. Expiring papers appear once, under Documents.
  - The payslip has an employer header, unpaid days, a print button
    and dotted rules on worked-out figures only. Every figure still
    opens its working.
  - Days left roll with GSAP, power3.out over 600 ms (`useRoll`, whole
    half-days, tabular figures).
  - The sheet's scrim is a box shadow, because `::backdrop` does not
    read custom properties in older Safari.
  - A request must fall inside 2026 and may not overlap time off
    already booked or waiting.
  - Type sizes follow the new scale: body 15, secondary 13.
- **Phones:** People becomes rows (face, name and status, role,
  branch), not a squeezed table. Who is off becomes a list. Sheets
  come up from the bottom (dvh, safe-area padding). Targets are 44 px
  and inputs 17 px. Verified in Chromium emulation of iPhone 13, 15
  and 15 Pro sizes.
  WebKit is not installed.

## The route guard (integration)

- One guard in the shell, `mayOpen` in `nav/registry.ts`, read by
  `App.tsx` before any view: the live area whose static route is the
  longest prefix of the path decides, from its `roles` (a record
  follows its list). A path no area names under Pay run, Reports,
  Setup or Me is judged by that section's front area; People, Time
  and Home check the person in the view. A refused deep link shows
  "This page is outside your view." and a link back to Home
  (`shell/Outside.tsx`). Package guards stay as a second line.

## Home inbox, Me and the IT manager (WP10, Claude's calls)

- **IT manager** (`role: "it"`): bar Home, People, Time, Reports,
  Setup (map section 1). Time holds Leave requests (their own only,
  `leaveIds` in `demo/time-off.ts`) and
  attendance as the clocks record it: Attendance today and the
  register (`WATCH` in `time/routes.ts`); no overtime, no pay.
  Sees the directory but no one's pay (`canSeePay`); a typed
  `#/pay-run` is outside the view, but Setup > Pay groups and Pay
  elements (`#/pay-run/groups|elements`) open. Every Setup area HR
  reaches is IT's too (`roleAllows` in `nav/registry.ts`), except one
  marked `notForIt` (the parallel run, approval cover); People and
  Reports areas must
  list "it" themselves. IT Home: connections, access review, import,
  and the audit chain checked on demand (the one action).
- **Data:** `data.home` (`demo/data/home.ts`) wraps the package's
  wp10, wp9 and wp7 selectors. Package text with "approved" is
  reworded to "signed off" there (`clean`).
- **Inbox** (`home/inbox/model.ts`): tasks and notifications with the
  demo's actions laid over them. Decisions and bank details keep their
  own rows, so the to-do list leaves them out. Pay-run notes wait while
  bank details hold the run back ("not sent yet"). A target opens only
  when the registry says its area is reachable for the role; otherwise
  the row has no link. Mark done and Mark all as read have an undo.
- **Me** (`#/me/payslips|documents|leave|requests|profile`) and
  Requests (Waiting for you, My requests) for the manager and the
  employee. Past months come from the package's payroll history (net
  only); October opens the full payslip.

## Shared task list, schedules and today (bb4, stable API)

bb4 owns the shared task list. Other areas add tasks through it; they
do not keep their own. In-app only: nothing is emailed.

**Status (bb4, 27 Nov).** Done: the task slice, Operations word,
Attendance today, Team today, Tasks, Schedules, My schedule, My tasks.
Not done: Arabic for the Operations screens (English only, like Time),
an open-shift board, a chairman role, the real `<ItemLink>` (seam
here). Last full unit run green; e2e ops-bb4 green before the freeze.

**Routes (stable; Home tiles and other areas may link to them).**

| Route | Screen | Who may open it |
| --- | --- | --- |
| `#/time-off/schedules` | Schedules: the week grid | HR, GM, manager |
| `#/time-off/today` | Attendance today: the board | HR, GM, manager, IT |
| `#/time-off/team-today` | Team today: tasks and status | HR, GM, manager |
| `#/me/schedule` | My schedule: this week and next | every role |
| `#/me/tasks` | My tasks | every role |

A manager sees their own team; HR and the GM see everyone; IT sees
attendance only (no pay is on any of these pages).

**Operations.** The bar word that was "Time" reads "Operations"; its
routes stay `#/time-off/...`. Group "Today": Attendance today, Team
today, Tasks, My tasks, Messages (bb5: the area `ops.messages` in
`src/nav/areas/operations.ts` is `planned`; set it `live` with your
route), Announcements (`#/home/notices`). "Clock-ins today" is the
older attendance list (`#/time-off/attendance`). Group "Rosters" adds
Schedules and My schedule.

**Task links.** Every task row links through `ItemLink` (type `task`)
in `src/ops/parts.tsx`, a seam with the same props as the shared
`<ItemLink>` from the item1 package; swap the import when it lands.
A task opens at `#/time-off/tasks/<id>` (managers, HR, GM) or
`#/me/tasks/<id>` (everyone else).

**Task shape** (`SharedTask`, `apps/web/src/demo/tasks-state.ts`):
`id`, `title`, `assigneeId`, `assignerId`, `dueDate` (ISO),
`status` (`"open"` or `"done"`; Overdue, Due today and On track are
worked out from the date by `phaseOf` in `src/tasks/model.ts`),
`linkedTo` (`{ type, id }` or null; type is `goal`, `project`,
`letter`, `message`, `request` or `person`), `createdBy`, `createdOn`
(ISO, the demo's today) and `note`.

**Actions** (dispatch through `useDemo()`; each writes an audit line):

- `{ type: "task-assign", draft }`: `draft` is the shape above without
  `id` and `status`. The id is `task-new-<n>`; `nextTaskId(state)`
  gives it before you dispatch (for a toast's undo).
- `{ type: "task-unassign", id }`: the undo of an assign.
- `{ type: "task-mark-done", id, by, on }` and
  `{ type: "task-reopen", id }`. "Done" is kept in `state.tasksDone`,
  the same list Home's Mark done writes, so it is one fact everywhere.
- `{ type: "task-comment", taskId, byId, on, text }` and
  `{ type: "task-uncomment", id }`.

**Reading.** `state.tasksMade` (newest first), `state.taskComments`,
`state.taskDoneBy`; `madeFor(state, personId)`, `phaseOf`,
`dueWords` and `assignedInbox` in `src/tasks/model.ts`. A task given
to someone in the demo shows in their Home "To do" (tone from the due
date) and as a notification ("X gave you a task"). It is never in
"Waiting for a decision". The seeded daily work tasks (3 to 5 per
person, from `@payroll/demo-data` `workTasks`) show on My tasks and
Team today only, so Home's counts at the start do not change (HR 13
open, GM 9, HR waiting 4).

## Pay run, explain panel and reports (Claude's calls)

- **Pay run:** four labelled steps at `#/pay-run/review|fix|approve|
  pay`. Every step opens at any time (the owner browses freely); the
  stepper shows progress only. Content swaps fade 200 ms out and
  250 ms in; the track fills as Fix and Approve finish.
- **Detail chunk:** `src/demo/data/run-detail.ts` and `run-explain.ts`
  import the package beside adapter.ts (the boundaries test lists
  them). They load lazily (`useRunDetail`) and build from the same
  `state.ibans` as the shared store (`withIbans`), so the figures
  agree with Home.
- **Last month:** the package has no September run, so September is
  computed by the same engine from the same records (`slipOf`, with
  emp-012 on the old basic as in the package's back-pay derivation).
  The reasons beside each change come from the inputs (joined, left,
  unpaid days, overtime, back pay, new basic).
- **Fix:** IBANs go through the shared `iban` action. "Fill from bank
  letter" types the fictional letter's IBAN. A wrong IBAN is refused
  in the validator's plain words. The salary-file total stays pinned
  at the top while fixing, so the held amount is seen folding in.
  The other checks do not block; each can be marked reviewed.
- **Approve:** only through `useRunApproval` (missing and mistyped
  IBANs block: never a partial run). HR sees "View as General
  Manager" (`useSwitchRole`). The time of a decision is the real Dubai
  clock time on the demo's date, kept for the visit only.
- **Pay:** "Salary file for N people, AED x, to Zarqan Demo Bank,
  dated 27 October 2026". Download is enabled only after approval.
  The file check's findings are shown in the package's plain words.
  The page never says the file is accepted or compliant; it says the
  bank checks it again on upload.
- **Explain panel** (`src/components/explain`): plain-data contract, no
  provider. A figure becomes a button (`Explainable`) or a text link
  (`ExplainLink`). The panel is a side panel on wide screens and a sheet on
  phones. Opening it is a true change of size: a copy of the header figure
  leaves the source figure at its own size (the hero's 56 px, scale about 2 to
  1) and lands in the header in 420 ms on the bank flight's spring, in its own
  top layer, so it never leads the sliding drawer; the source dims to 0.35 until
  the copy lands; a short rule draws under the landed figure (on a phone there
  is no copy: the figure rises with the sheet); then the working assembles
  (`assembly.ts`): from 360 ms, one line every 96 ms (tighter for long workings,
  56 ms on phones), each rising in as its rule draws and its amount slides up
  whole (never counted, so no line shows a number it does not end on); a total
  waits for the line before it to land, and the sum check (the last total) lands
  last on an ink rule; the rest follows. Gratuity steps reconcile to the fils
  (tier 2 is the total less tier 1, both from the engine). Notice pay,
  deductions and other dues are listed as not worked out. Rule status comes from
  the engine, or from the package's `PRESENTED_STATUS` where it differs (the 50%
  deduction limit reads "secondary-sourced, as we read it"). Citations name
  Decree-Law 33/2021 articles only where the primary text was read (Art 51 for
  gratuity).
- **Reports** (`#/reports/<id>`): payroll summary, cost by department
  (the department bars), headcount by nationality (headcount only,
  "sample data, regime for banks to be confirmed"), documents
  expiring, salary file register (the one October file; no invented
  history). CSV is made in the browser: text starting with = + - @
  (or tab or CR) gets an apostrophe, numbers stay plain numbers, with
  a BOM and CRLF. Excel (.xlsx) is the same rows; both are disabled
  while amounts are hidden. Print shows the report alone.
- **Phones:** checked with Chromium emulation of iPhone 13, 15 and 16
  Pro sizes (WebKit is not installed). Steps become a vertical list,
  tables become rows, touch targets are at least 44 px.

## Hiring budget and hiring requests (Claude's calls)

- "Cost of hire" (P20) is now **Hiring budget** (`#/people/hiring/
  budget`, HR and GM): one row per seat the position list has, each
  budgeted by the GM as a grade and a step; month and first year are
  payslips worked out over twelve months; committed (holder, accepted
  offer) and offered (sent or draft offer) come off it as "Left". HR
  asks for a change; the GM signs it off or declines it; the GM adds a
  position as his own sign-off. The search still finds "cost of hire".
- **Hiring requests** (`#/people/hiring/requests`, HR, GM, a manager
  for their own team; "Request a hire" under the manager's Requests):
  raise, HR reviews or asks for changes, the GM signs off, declines or
  puts on hold; withdraw and undo throughout. A signed-off request is
  an open position with a timeline (posted, shortlist, interviews,
  offer, start) counted from the sign-off. Messages live on the request
  (no email); tasks and notes reach Home for the right role. Requests
  tied to a requisition share the Requisitions overlay (`req:<id>`).
- State: `demo/hiring-state.ts`; overlays: `people/hiring/model.ts`;
  data: `packages/demo-data/src/wpe-hiring.ts`.

## Messages (in-app chat, bb5; Claude's calls)

The owner wants staff to talk in the app instead of email. `#/messages`
(`src/messages/`), from the chat icon in the top bar (laptop and
phone; an ink dot while something is unread), the phone's More page,
the palette (`Message <name>` for everyone employed) and the
`Messages` area (`me.messages`, its own group so no tabs sit over the
chat).

- **Routes:** `#/messages` (list; laptop shows "Pick a conversation"
  beside it), `#/messages/<conversation>`, `#/messages/to/<person>`
  (the viewer's direct chat with that person, or a new one made only
  when the first message is sent), `#/messages/new` (picker: name,
  role, department, grade, and In, Out or On leave from today's
  attendance; no word without a record), `#/messages/requests` and
  `#/messages/tasks` (request and task threads stay on their item and
  open from here).
- **Data:** `packages/demo-data/src/wpe-messages.ts`, seeded and fixed
  at demo clock times (10:30 on 27 October and the day before): Arjun
  and Jose about a shift swap and the overtime line, HR and Jose about
  a document copy, the IT pair about the night upgrade, the October
  pay run group, the Operations team channel (a team lunch in AED,
  unrelated to pay, to show masking), and Announcements (the GM's
  holiday schedule pinned with Acknowledge, an HR note for the branches
  only, and a poll). Personas come from `homeRolePersonas`.
- **Session state:** `demo/messages-state.ts`, append only: messages
  and new conversations are never taken back; reads, acknowledgements
  and votes are per person. Nobody replies on their own (no bots): a
  new chat shows Sent or Delivered (Delivered once the person is In
  today or has opened the chat) and Seen once they read it, which in
  the demo means switching role and opening it.
- **Privacy by design:** every selector in `messages/model.ts` takes
  the viewer; a chat you are not in does not exist for you (the IT
  manager and admins included; a deep link shows "This conversation is
  not here"). An announcement reaches its audience only. Private chats
  write nothing to the audit trail, not even who wrote to whom;
  announcements and acknowledgements write one line each, without the
  words. The list's footer says so.
- **Bell:** one note per conversation with something unread ("New
  message from Fatima Al Ketbi"); the words are in the masked body.
  Messages never add to "Waiting for a decision".
- **Hide amounts:** every word on screen and in labels goes through
  `useMaskText`, so an AED figure someone writes is masked.
- **Motion:** a new message rises in over `--dur-base`; the send
  button fades up once there is something to send; the phone thread
  enters over `--dur-slow`. Reduced motion: tokens at 0.01ms.
- **Phone:** the open conversation is full screen over both bars with
  a back link, safe-area padding, and the visual viewport's height (the
  composer stays above the keyboard). Composer: 16 px text, Enter
  sends, Shift+Enter is a new line, a 44 px send button.

### `<MessageButton personId/>` (for other builders)

`import { MessageButton } from "../messages/MessageButton"` (path from
`src/<area>/`). A plain link to `#/messages/to/<personId>`: no
dispatch, nothing to wire. It renders nothing on the viewer's own
record and for someone who has left. `compact` shows the icon only
(named "Message <name>" for screen readers), for an org chart box.
`messageHref(personId)` gives the bare link.

- Placed by bb5: the help desk ticket record (message the person who
  raised it).
- Handed to bb3 (owner of profile and org chart): the profile's action
  row (`people/Profile.tsx`, `Actions`) and each org chart box.
- Handed to bb4: task threads stay on tasks; a task page can add the
  button for its assignee. When bb4's Operations grouping lands, move
  `me.messages` (one line in `nav/areas/messages.ts`) into the section
  and group it defines; Announcements go with it.
- Links inside messages use `data-item-link` chips today; swap to the
  shared `<ItemLink>` (item1) once it is merged.

## Expiries, government letters, Waiting on HR (bb6, stable API)

HR's top priority: papers running out, letters from authorities and
what staff are waiting for. Needs action, not decisions: none of it
feeds "Waiting for a decision" or the headline figures.

**Routes (stable; Home tiles may link to them).**

| Route | Screen | Who |
| --- | --- | --- |
| `#/people/papers/expiring` | Documents expiring (tabs by kind) | all |
| `#/people/papers/expiring/<row id>` | One paper: history, next | all |
| `#/people/papers/gov-letters` | Government letters | HR (GM: line) |
| `#/people/papers/gov-letters/<id>` | One letter: reply, comments | HR |
| `#/people/papers/waiting` | Waiting on HR | HR (GM: line) |

HR works the lists. The GM sees one line, "HR is handling: N"
(`hrHandling`). Anyone else sees only their own papers on Documents
expiring, with "Upload renewal" (a fictional file chip). Area ids:
`people.expiring` (core, now routed here), `people.gov-letters`,
`people.waiting-hr`, `me.papers-expiring` (`nav/areas/expiry.ts`).

**Selectors** (`src/people/expiry/model.ts`; data in
`packages/demo-data/src/wpe-expiry.ts`, `wpe-gov-letters.ts`,
`wpe-waiting.ts`):

- `expiryFeed(data, state)`: every paper with an end date (residence
  visa, labour card, Emirates ID, passport, medical insurance, the
  company's trade licence, establishment card and group medical
  policy), soonest first, numbers masked, with `renewal` and `upload`
  from the store. `data.documents()` is the same feed's people rows,
  so Home, the report, People, the expiry list and the insurance
  register all agree (`tests/unit/expiry-feed.test.ts`).
- `expiryCounts(data)`: `byBucket` (`expired`, `"30"`, `"60"`, `"90"`),
  `byKind`, `byPerson`, `total`, `peopleUrgent`. One rule,
  `bucketOf(daysLeft)`: under 0 expired, 0 to 30, 31 to 60, 61 to 90.
  `urgentCount(c)` is Expired plus 30 days (the "within 30 days" tile).
- `governmentLetters(data, state)`, `governmentLetterCounts(data,
  state)`: `open`, `overdue`, `dueToday`, `new`, `inProgress`,
  `replied`, `closed`. Overdue first.
- `waitingOnHr(data, state)`: one row per thing across staff requests,
  profile changes, help desk cases (only those whose last word is the
  employee's) and letter requests; `type`, `employeeId`, `ageDays`,
  `sla` (`overdue`, `due-today`, `on-time`; words Overdue, Due today,
  On time), overdue first. `waitingCounts(data, state)`. A thing closed
  on its own page leaves the list.

**Actions** (`src/demo/expiry-state.ts`, each writes an audit line in
`demo/expiry-audit.ts`): `expiry-renew` / `expiry-unrenew`,
`expiry-upload` / `expiry-unupload`, `gov-status`, `gov-assign`,
`gov-comment` / `gov-uncomment`, `gov-reply` / `gov-unreply`.

**Seams.** `renewalTaskDraft` already has bb4's `task-assign` draft
shape; until the shared task list is on this branch the task lives in
`state.renewals` (owner the HR officer, due 7 days before the end
date, 3 days from today when that is sooner). `itemHref(type, id)`
stands in for item1's `ItemLink` (types `expiry`, `gov-letter`,
`request`). The draft reply is drawn with `Paper` until pdf1's
generator lands. `GradeChip` in `Waiting.tsx` is empty until bb3's
grade chip lands.

## Share with PRO (apps/web/src/pro, demo/pro-state.ts)

HR shares an expiring paper with the company's external PRO (the person
who handles the paperwork with the authorities). Nothing is sent: the
sheet says "Demo: no email leaves this browser".

- **Routes.** `#/people/papers/pro` (cases, HR; the GM reads),
  `#/people/papers/pro/<case>` (HR's case page), `#/setup/pro` (the
  assigned firm), `#/pro/<token>` (the PRO's page: no sign-in, no
  company menu, one case; opened from the sheet's "Open as the PRO
  (demo)", and "Back to the bank (demo)" returns). Cases live in
  the tab that made them, so a link opened in a new tab says so and
  shows nothing; a reload in the same tab keeps them.
- **Data.** `packages/demo-data/src/wpf-pro.ts`: three fictional firms on
  `.example`, who handles which paper, the required documents per paper
  (on file or missing), issue date, urgency, deadline asked, the fee
  range used to flag a high quotation. `data.pro` is its adapter.
- **State.** `pro-state.ts`: cases, comments, requests, answers,
  quotations, decisions, moves. An illegal or repeated move returns the
  same state (no audit line). Every action has an undo and an audit
  line (`pro-audit.ts`); no line holds an amount or typed words.
- **Package.** `pro/model.ts` `buildPackage` is an allow-list (no pay,
  bank account or full ID number); `buildEmail` writes To, Subject and
  body with the `#/pro/<token>` link.
- **Automation (no money without sign-off).** Prefilled package and
  email; PRO suggested by paper; files on record attached by
  themselves; the HR reply to a request drafted from the data; a
  quotation flagged when over the usual range or a likely duplicate;
  reminders to the PRO and an escalation planned from the deadline
  (shown, not sent). A signed-off quotation reads "Ready to pay": the
  case page pays nothing, and a payment advance is only ever drafted.
- **Not in "Waiting for a decision".** Cases add no approval, count or
  headline figure. The PRO sees his own quotation unmasked; HR and the
  GM see it masked while amounts are hidden; IT cannot open the pages.
- **Role.** There is no PRO role in the role menu.

## Checks

`pnpm --filter @payroll/web test` and `pnpm --filter @payroll/web
e2e`. Screenshot, axe and recording scripts live outside the repo.

## Sign-in and the person menu (demo/sign-in.ts, shell/SignIn.tsx)

- **First screen:** "Sign in to Zarqan Demo Bank", demo sign-in, no
  password. Cards for the five people of the story (Fatima Al Ketbi,
  HR manager; Khalid Al Nuaimi, General manager; Vikram Rao, IT
  manager; Arjun Menon, team manager; Jose Reyes, employee) and "Other
  staff" (three of Arjun Menon's other reports, signed in as employees:
  `otherStaff`). Each card: avatar, name, job, grade, role. Picking one
  sets the role and the identity (`withMe` makes "me" that person).
  Cards rise in on the motion tokens; reduced motion shows them still.
- **Kept:** localStorage `signedIn` = a role word ("hr", "gm", "it",
  "manager", "employee") or a staff person's id. The story stays in
  the tab (sessionStorage, `demo/persist.ts`): Sign out keeps it (the
  next person picks it up) and so does a reload, which also keeps who is
  signed in. "Reset the demo story" (person menu) or `?reset=1` clears
  it.
- **Deep links:** signed out, any hash shows sign-in first; the hash is
  left alone, so the page opens once someone signs in. A page the person
  may not open says whose it is ("This page is for HR") with "Request
  access or a role change" (staff) and Back to Home.
- **Top bar:** "Signed in as <name>". The person menu: the person and
  job, Profile, Request access or a role change (staff), Access requests
  to sign, Sign out, then "Demo: switch person" with the five people.
  Every in-page shortcut reads "Demo: switch to <name>, <job>".
- **Access or role change:** signed by the line manager, HR, then IT
  (`demo/access-chain.ts`, fixed until the who-signs table lands: pass
  its stages to `accessSigners`). The next signer sees it in their
  decisions (approval kind "access"), on `#/home/sign` and on the access
  queue; each signature is an audit entry with the person's name.
- **e2e:** `playwright.config.ts` seeds `signedIn=hr` beside `opening`
  for every spec. Specs open the person menu with `/Signed in as/` and
  pick a `menuitemradio` by role word, as before.
  `e2e/sign-in-access.spec.ts` starts signed out.

## The opening (first load for HR and GM; #/welcome to replay)

- **When:** plays once by itself at the first load of the demo (or
  right after signing in, when signed out), for HR and the GM, on a
  laptop only (fine pointer with hover, 1024 px wide or more), with
  motion allowed and WebGL. It plays over Home, which
  waits underneath (inert) and shows as the film fades. A deep link
  (any hash but Home) never plays it. "Seen" is kept in localStorage
  (`opening`); blocked storage counts as seen. "Replay opening" in the
  palette (HR and GM) opens `#/welcome`, which plays it again and ends
  on Home.
- **Skip:** a visible Skip button, top corner, from the first frame;
  "Open the demo" on the close does the same.
- **Where:** `src/welcome`. The gate (`route.ts`) is in the entry chunk
  and decides before anything of the opening loads. Not in the bar,
  panels or registry.
- **Stack:** plain three.js (no React renderer) and GSAP (pinned at
  3.15.0, already in the entry); three.js and the scenes are one lazy
  chunk (`stage.ts`), fetched only when the film plays
  (`tests/unit/bundle.test.ts`, `e2e/opening.spec.ts`). The offline file
  inlines it.
- **Timing:** one GSAP timeline drives a scene position from 0 to 4.55
  in 7.2 s at an even pace, holds 0.7 s on the close, then fades in
  0.4 s: about 8.3 s. Every scene is a pure function of that position.
  The film's own length is a `performance.measure("opening")`.
- **Figures:** `story.ts` reads the same selectors as the product, from
  the company as it starts; the fixed file total comes from
  `source.at` with the bank letters' IBANs. Nothing is typed
  (`tests/unit/welcome-story.test.ts`). Amounts are masked when hidden
  or when the role may not see company pay.
- **Fallback:** at first load, anything that cannot play the film
  (phone, tablet, coarse pointer, iPhone, reduced motion, no WebGL)
  simply shows the product. `#/welcome` there, or with `?static=1`,
  shows the five scenes as one still, composed page with a Skip.
- **Colours:** ink, paper and the cool greys only (`--color-cine-*`).
  No pointer tilt or parallax; the camera drifts with the story only.
- **e2e:** `playwright.config.ts` seeds "seen" and `signedIn=hr` for
  every spec; `e2e/opening.spec.ts` keeps only `signedIn` to play the
  film, and signs in from the sign-in screen once.

### Known problems (2026-11-26, branch cine2)

- Measured only in headless Chromium on SwiftShader (software GL): about
  25 to 27 fps at 1440x900, p50 frame 33 ms, p95 70 to 85 ms, with
  JavaScript at 1 to 4 ms a frame. The cost is software rasterising, so
  a laptop GPU should hold 60; not yet checked on real hardware.
- With slow frames GSAP's lag smoothing stretches the film a little
  (8.1 to 8.4 s measured against 8.05 s planned).
- Each scene has about 1.6 s; the first scene's line is on screen for
  under a second. Readable, but brisk.
- The offline single file grows from 2.56 MB to 3.14 MB (three.js is
  inlined, as the offline build has one chunk).
- A window resized across the wide or tall line restarts the film.
- Before the first film frame there is plain paper while the chunk
  loads and the fonts settle (about 1 to 2 s locally; longer on a
  hosted demo). Skip is not shown during that wait.
- Headless Chromium logs "GPU stall due to ReadPixels" warnings from
  its own compositor; the page logs no errors.

## Motion never gates content (Safari and slow devices)

Every entrance, reveal and chart draw starts from content that is
already visible and clickable; the motion only plays over it.

- The fade layer (`[data-veil]::after`, `ui/templates/motion.module.css`)
  rests at opacity 0 with `pointer-events: none`. Only its animation's
  first frame (fill backwards) raises it, and a timer drops it after
  the fade's length, so a stalled timeline (a background tab, Low
  Power Mode), an engine that does not animate a pseudo-element, or a
  missing finish event never leaves a card hidden.
- `ui/settle.ts`: `settleAfter(anims, ms)` finishes whatever is still
  running once it has had its time plus 600 ms (entrances, reveals,
  chart draws). A section or chart waiting for the
  IntersectionObserver is shown by `onSeen` (`ui/seen.ts`), which
  falls back to a geometry check if the observer never reports.
- A route or list-to-record view transition still running after
  1.5 s is skipped (`safeTransition`, `ui/viewTransition.ts`). While
  one runs its snapshot covers the page and takes every click, so a
  stalled timeline left the page unclickable after the first open.
- The list-to-record dissolve (the path without View Transitions,
  Safari before 18) fades `<main>` in with no fill; it is settled on
  the same timer, so it never holds the page at opacity 0.
- An engine that throws on WAAPI's `pseudoElement` option no longer
  takes the app down: the veil and the tab glide catch it and show
  the content as is.
- Checked in Chromium only (no WebKit run): with the timeline paused
  (CDP `Animation.setPlaybackRate 0`), with `Element.animate`
  stubbed out, and with it throwing on `pseudoElement`. Before the
  fixes the Reports index showed only the head and the tabs and no
  card opened. From commit 4f1dfea on, every card opens for HR (28)
  and the GM (30 to 31) in each case, and every entrance settles
  within 2.5 s, at 1440, 428 and 393 wide.

## Data in motion (figures, charts, rails)

Everything here runs on CSS transitions or WAAPI, so it shows up in
`document.getAnimations()`. Reduced motion draws the end state at once.

- **Money and counts** (`ui/Money.tsx`, `ui/Count.tsx`, engine in
  `ui/Rolling.tsx`, timeline in `ui/roll.ts`): a changed figure rolls
  only the digits that changed, each a two-glyph column sliding one
  line in a clip (`clip-path`, so the baseline holds; tabular figures,
  so nothing shifts). 320 ms, every changed column on one clock (no
  per-column stagger: a staggered roll shows totals that never
  existed): 0 to 90 ms the columns start moving and the changed
  digits dim to 25 % with a 0.14em blur; 90 to 170 ms the middle of
  the slide, dimmed and blurred; 170 to 320 ms they finish and
  sharpen. Any paused frame shows the old figure, the new figure, or
  digits visibly mid-motion, never a third readable amount, and it
  never counts up. A sign flip or a digit more or less swaps the whole
  figure
  instead (old out over 120 ms, then new in over 120 ms, never both).
  `tests/unit/roll.test.ts` steps the timeline every 1 ms and
  `e2e/money-roll.spec.ts` pauses the real roll on Home and steps it
  every 5 ms, asserting no frame reads old and new digits together. Headline
  figures (hero, lg) carry `aria-live="polite"` with the final value
  only. While amounts are hidden the mask is drawn and no digit is
  ever animated; toggling Hide amounts brings the arriving face (dots
  or digits) in out of a blur over 180 ms, with the real digits gone
  from the first frame of hiding.
- **Charts** (`ui/chartMotion.ts`, used by the report bar chart and
  waterfall, the dashboard trend bars, change bars, horizontal bars,
  split bar, sparklines and the Home net trend): once per mount, when
  first in view, marks grow from their zero edge (480 ms ease-out,
  30 ms apart), lines draw in by `stroke-dashoffset` (480 ms), then
  values and labels fade in (200 ms). The entrance is built paused at
  frame 0 on mount and played by an IntersectionObserver, so a chart
  never flashes full first. Executive dashboard bars use 600 ms to
  match the tiles' 600 ms rise. The Variance waterfall adds up in
  every frame, on one clock: the start total grows from the axis
  (300 ms, the end total with it), then the causes unfold out of the
  start total's end (600 ms), each step scaling about that one point
  by the same factor so it begins exactly where the step before it
  ends, the end total riding with the last step; figures fade in
  after. On a data change (Variance's
  earlier or later month) the chart is not remounted: marks FLIP from
  their old box (320 ms), lines morph their path, new marks grow,
  labels fade back. Scales start at 0.001, not 0: Chromium draws an
  SVG element with a non-invertible transform as if untransformed.
- **Rails** (Home ready-against-held bar, Home step dashes, the pay
  run's phone step bar, department bars, tile meters): fills move by
  `transform: scaleX` only (320 ms ease-out, from 0 on first paint via
  `@starting-style`). Rails and chart tweens read `--dur-slow`,
  `--dur-hero` and `--ease-out` live, with the 320 / 480 ms and
  cubic-bezier(0.2, 0, 0, 1) values as fallbacks; until the shared
  motion tokens land, tokens.css still sets `--dur-slow` to 250 ms.
- **Frame-stepping a capture:** `document.getAnimations()` holds every
  roll, chart and rail animation. Pause them all, then set
  `currentTime` on each and wait two animation frames before each
  screenshot (Chromium commits a seek to the compositor a frame late):

  ```js
  const all = document.getAnimations();
  all.forEach((a) => a.pause());
  for (let t = 0; t <= 960; t += 40) {
    all.forEach((a) => { a.currentTime = t; });
    await new Promise((r) => requestAnimationFrame(() =>
      requestAnimationFrame(r)));
    // capture
  }
  ```

  JS outside WAAPI: the IntersectionObserver that starts a chart's
  entrance (a chart below the fold holds paused at frame 0 until it
  is scrolled to), the React state that adds and removes a roll's
  columns (they go when the animations' `finished` promise resolves,
  so a paused capture keeps them), and GSAP in the org chart, the
  opening film and the days-left roll (`people/useRoll.ts`), which
  `getAnimations()` cannot see; use `gsap.globalTimeline.pause()` and
  `.time()` for those.


## Safari, iPhone and fail-open (saf1, 2026-11-27)

The owner runs an iPhone (Safari) and a Windows laptop. Rules for every
builder (docs/design/2026-11-27-safari-compat.md has the audit):

- **Nothing waits hidden for an API.** Anything drawn hidden, inert or
  covered until an animation, observer or transition reports must have
  a backstop that shows it anyway: `FAIL_OPEN_MS` (1.2 s) in
  `ui/seen.ts`. Use `onSeen(els, cb)` instead of a bare
  IntersectionObserver; it also checks geometry on scroll and on a timer.
- **View transitions only through `ui/viewTransition.ts`**
  (`safeTransition`, `hasViewTransitions`). WebKit (Safari, every iOS
  browser) gets none (`?vt=1` turns them on there); elsewhere each is
  capped at 1.5 s, then skipped and its flags cleared.
- **PDFs (agent pdf1):** hand a built PDF to the viewer with
  `savePdf(blob, name)` from `src/pdf/ios.ts`, called from the tap's
  handler as early as possible. On an iPhone it tries the share sheet,
  then a new tab, then shows a visible "Open PDF" link; elsewhere it
  downloads. Do not revoke the blob address quickly (it keeps it 5 min).
- **The opening** skips itself on a software renderer, and fades into
  the product only when 30 frames in a row run a median over 50 ms,
  timed from frame 30 to 90 after the first scene is drawn on a loaded
  page (never during the load: a normal laptop gets it); `?film=1`
  keeps it (the opening spec uses it: headless Chromium renders GL in
  software). The product under it is freed after 14 s at most.
- **Build target** is Safari 15 and Chromium 100 (vite.config.ts), so
  syntax and CSS are lowered; runtime APIs past Safari 15.4 still need
  a guard.
- `e2e/failopen.spec.ts` walks every route with the APIs stubbed away
  (`FAILOPEN_PROFILE=absent`, default) or stalling (`stall`).

## The item page (item2, stable API)

One page for anything a manager can click: an error on the pay-run
list, a notice, a decision, an expiry, a request. It says what the
item is and lets them act, so nobody has to phone anyone.

- **Route:** `#/item/<type>/<id>` (section `item`, view `ItemPage` in
  `src/item/ItemPage.tsx`).
- **Link helper:** `itemHref(type, id)` from `src/item/href.ts`.
  Never build the hash by hand.
- **Component:** `<ItemLink type id>` from `src/item/ItemLink.tsx`; it
  renders an `<a>` and passes other props (className, aria) through.
- **Types** (`ItemKind`, list `ITEM_TYPES`): `pay-issue`, `decision`,
  `expiry`, `request`, `letter`, `task`, `notification`, `gov-letter`,
  `anomaly`, `hiring-request`, `leave`, `expense`, `overtime`,
  `document`. `parseItem(rest)` reads a route back.
- Item pages are views: they change no headline figure and no count.

**Status (item3).** Done: the page body for all 14 types in
`src/item/`: `resolve*.ts` (one pure model per type, `resolveItem`),
`access.ts` (a typed link obeys the same rules as the lists; IT never
sees pay or papers), `owners.ts` (the responsibility table, read from
`data.signing.owners` and `data.signing.table`), `Fix.tsx` (the fix in
place, reusing the bank form, the decision buttons, the renewal, Done),
`steps.ts` + `NextSteps.tsx` (prepared reminder in one tap, ask, remind,
escalate, message, note, assign; in-app only, each written to the
trail) and `History.tsx` (trail rows about the item, then the record's
own dated facts; nothing invented). Entry points: the bell, Home's
Decisions rows, the phone Waiting list, the GM's issue lines, dashboard
issue lines, Documents expiring, Government letters and Waiting on HR
rows. Not swapped: To do and Notices rows, the task links in
Operations (they open their own pages).

## Dead-click pass, Time and documents (dc2): status

- Done: Time off balance cards (Annual, Sick, Unpaid) open My leave.
- Done: a list's summary band figures open that filter (all lists).
- Not done (Monday): leave ledger page, request record, chips, names.
- Not done (Monday): sign, documents, change details, calendar, roster,
  against, register days, crew status; guard e2e no-dead-time-docs.

## Request catalogue and who signs what (bb1, Claude's calls)

Owner's verdict items 1(b), 10, 11 and 11b. Nobody picks who signs.

- **The table.** `WHO_SIGNS` in `packages/demo-data/src/wpf-signing.ts`
  maps each request type to ordered steps by role (`hr`, `hr-officer`,
  `gm`, `deputy`, `line-manager`, `it`, `it-officer`), each with a
  turnaround in working days and an optional `onlyAbove` amount. Each
  row also carries `owner` (the role that acts on it), `informed`
  (roles that see it as "being handled", with no action) and
  `slaDays`. Items that are not requests (visa or Emirates ID expiry,
  insurance, probation end, warnings, the pay run) are in
  `ITEM_OWNERS` with the same `owner` / `informed` / `slaDays` shape,
  for the item pages' responsibility matrix (the GM is `informed` on a
  visa expiry, never its owner). Screens read it as
  `data.signing.table` (types in `src/demo/data/signing-types.ts`).
- **Resolving.** `data.signing.chain(type, personId, steps?, amount?)`
  names each step's holder from the staff list (HR manager Fatima Al
  Ketbi, GM Khalid Al Nuaimi, line manager from reports-to via
  `managerIdFor`), never the requester (their stand-in signs: the HR
  officer for the HR manager, the deputy for the GM), collapses one
  person twice in a row, and returns `warnings` for a step that
  resolves to nobody. `chainText` gives "Goes to Fatima Al Ketbi, then
  Khalid Al Nuaimi · about 2 working days". The chain is frozen on the
  request when it is sent; a Setup edit only routes new requests.
- **Store** (`src/demo/asks-state.ts`, append only): `catAsks`,
  `askMarks` (signed / returned / declined / resent / withdrawn, per
  step), `askPrints`, `signingEdits`, `templateEdits`. Actions
  `ask-new`, `ask-mark`, `ask-unmark`, `ask-print`, `signing-edit`,
  `signing-undo`, `template-save`, `template-undo`; each writes one
  audit entry (`audit-actions.ts`, `people.request-*`,
  `people.letter-printed`, `setup.who-signs-*`, `setup.template-*`);
  a letter that shows pay says "(shows pay)", never the amount.
- **Rules** (`src/asks/model.ts`): `stepsFor`, `templatesOf`,
  `chainFor`, `progressOf` / `askRows` ("Step 1 of 2", "Waiting for
  Fatima Al Ketbi", "Ready: download"), `maySeePay` (the person, HR
  and the GM; never IT or a line manager; Hide amounts masks through
  `Money`), `askTasks` and `askNotes` (added to the Home inbox beside
  hiring's: the signer whose step waits gets a "Sign off: ..." To do
  row, the requester a note per step). Only requests sent in the
  session make rows, so the seeded counts (HR "Waiting for a decision"
  4, HR 13 and GM 9 open tasks) are unchanged; a request is never an
  approval, so it never counts as "Waiting for a decision".
- **Screens.** `#/me/ask` "Request something" (Me, phone More via the
  Me section page, the palette; every role): cards grouped by intent
  with search, each with its chain and time, then "Your requests".
  `#/me/ask/new/<template>`: the record prefilled and read only
  (passport and Emirates ID masked, pay only where the template may
  show it), drop-downs only (purpose, embassy, bank, addressee, system,
  access level), the stepper and the letter preview. `#/me/ask/<id>`
  and, for HR and the GM, `#/people/papers/letters/<id>`: the tracker
  (status, stepper with "If away, goes to ...", letter with the shared
  `SignStamp` per signed step, history), Sign off / Return with
  comment / Decline for the signer whose step waits, Withdraw, Send
  again and Download / Print for the requester. Ready salary
  certificates and NOCs get a verification code (People, Verify).
  Setup: `#/setup/who-signs` lists only the rows a flow reads today
  (letters, access and expense claims; time off and hiring keep their
  own routing and stay in the data for the owner and informed columns)
  (HR and GM read; the GM edits, checked by
  `checkSteps`: a letter that shows pay never goes to a line manager
  or IT) and `#/setup/request-templates` (HR and GM create, edit,
  duplicate, publish and unpublish; placeholders such as
  `{employee name}`, `{job title}`, `{grade}`, `{joining date}`,
  `{salary}` (only with "May show pay"), `{addressee}`, `{purpose}`;
  live preview on any person's record; `checkTemplate` refuses unknown
  placeholders and pay where it is not allowed). IT is not offered
  either screen.
- **Seeded letters** (lt-1 to lt-4) keep their old one-signer flow
  with the GM and make no To do rows; the Letters list shows both.
  The old HR "Request a letter" form and the Me "Ask for a letter"
  form (free text, signer fixed in code) are gone: Letters has "Open
  the request catalogue" and Me "Ask for a letter" opens it. HR no
  longer raises a letter for someone else: the person asks. Me
  "Request access" now opens the catalogue's access request (line
  manager, then HR, then IT); its seeded rows stay listed.
- **Stand-ins are shown, not acted on**: "If away, goes to ..." and
  the requester's own request going to the stand-in (HR's own goes to
  Grace Wanjiru, the GM's second step to Rashid Al Falasi, IT's own
  access to Emily Carter). No demo role acts as those three, so such a
  request waits there.
- **Letter to PDF (for the shared generator in `src/pdf/`).** A
  letter is `LetterDoc` (`src/asks/parts.tsx`): `{ name, body,
  letterhead: "head-office" | "plain", showsPay, employeeId, choices,
  addressee, reference, on (ISO), chain: ChainStep[], signed:
  AskMark[] }`. Paragraphs come from `data.signing.paragraphs(body)`
  as text and placeholder segments; values from
  `data.signing.values(record, { purpose, addressee }, on)`; `{salary}`
  is the record's `monthlySalary` (fils), drawn only when `maySeePay`.
  Signer block: each `signed` mark's `name`, `title`, `on`; the
  verification code from `codeRows`. Until the generator lands,
  Download and Print open the print window (the Paper prints alone).
- **Item links.** `askHref(d, s, ask)` is the seam for the shared
  `itemHref(type, id)` once it lands.

- **Expense claims (exp1).** A new claim reads the `expense` row: line
  manager, then HR, then the General manager only above the limit
  (`EXPENSE_LIMIT`, AED 1,000.00, from the expense rules in wp9; not a
  new number). Nobody picks a signer. My expenses (`#/me/expenses`)
  "New claim" says "Goes to <line manager>, then Fatima Al Ketbi (and
  Khalid Al Nuaimi above AED 1,000.00)" before sending (`claimRouteText`);
  the claim is an `Ask` of type `expense` with a `claim` field (kind,
  date, amount, note), chain frozen with the amount, and its tracker is
  the request tracker (`#/me/ask/<id>`: Claim, Who signs, History). Each
  waiting step is a "Sign off: Expense claim for <name>" To do row for
  that signer; each step writes the usual `people.request-*` audit entry
  (no amount in it). IT sees no amount; Hide amounts masks it. Claims
  seeded in the data keep their one decision on Home, so "Waiting for a
  decision" (HR 4) and the open tasks (HR 13, GM 9) are unchanged
  (`tests/unit/expense-chain.test.ts`). A claim sent in the session is a
  request, never an approval, so it no longer adds to "Waiting for a
  decision" (it used to, through the old single decider). Setup, Who signs
  what lists the expense row (edits are checked: it starts with the line
  manager).

## Bank reconciliation (Pay > Bank reconciliation, `src/recon/`)

HR and the General manager only (`canOpenPayArea`: IT is outside).
Route `#/pay-run/recon[/<month>[/<exception id>]]`; areas `pay.recon`
and `reports.recon` (no count: it never feeds "Waiting for a
decision"). Data: `packages/demo-data/src/recon.ts` (the expected
payments from the payslips, salary file, signed-off expense claims and
the leaver settlement; a demo statement built from the same company,
so it always ties to the file, also after an IBAN is typed) and
`recon-match.ts` (the pure engine: classes Matched, Matched with
difference, bank side only, payroll side only, Duplicate, Returned;
totals expected, bank, difference, explained, unexplained; each
exception carries a proposed one-tap fix and a drafted bank message).
Slice `demo/recon-state.ts` (`recon-*` actions, audit in
`demo/recon-audit.ts`): load, resolve (also in bulk), hand match,
learned rules (visible, removable; one is seeded from September), send
for sign off (HR), sign off (GM). A signed-off month is locked: the
reducer returns the same state. Hide amounts masks the page and the
PDF; the CSV is disabled while hidden. Not built: Excel (seam:
`ReconDownloads.tsx`, swap for `DownloadData`), a live bank feed.

## IT requests (Claude's calls)

Owner's request: "IT requests, if staff request something like a new
monitor". Built on the request catalogue; no parallel machinery.

- **Types.** Six rows in the who-signs table, group "IT and equipment":
  `it-equipment`, `it-replace`, `it-software`, `it-access`, `it-fault`,
  `it-other` (`packages/demo-data/src/wpg-it.ts`, spread into
  `WHO_SIGNS`, `REQUEST_TEMPLATES` and `ITEM_OWNERS`). Their drop-downs
  are `AskField` additions (kind, model, reason, urgency, needed, site,
  fault, held, target, rights, topic) plus one optional note. Every
  request is an `Ask` in `catAsks`, so the chain, marks, To do rows and
  history are the catalogue's own.
- **Cost class, never pay.** A model or licence has a class: A up to
  AED 500, B up to AED 3,000, C above. The line manager signs only above
  class A (`onlyAbove` on that step), IT fulfils last; the chain is
  resolved with the cost and frozen at sending. Screens say "class A, B,
  C". HR and the GM also see the unit cost with `<Money/>` (Hide amounts
  masks it, also in the PDF); IT sees the class only. Setup, Who signs
  what lists the six rows; the GM edits them (as for every row), and an
  IT step can be set to "Always", "Above class A" or "Above class B".
  An IT chain must end with IT (`itCheckSteps`).
- **Slice** `demo/it-state.ts`: one append-only `itLog` (status, tech,
  device, note, remind, escalate, return, restock) with `it-log` and
  `it-unlog`. Everything else is worked out in `src/it/model.ts`: the
  status (waiting for sign-off, ready to order, ordered with a date,
  ready to collect, delivered, declined with a reason), stock after
  reservations, equipment held, history, notes.
- **Automatic (owner's principle: less manual work).** The form picks
  the likely item and model from grade and what the person holds
  (`suggestItem`); the chain follows the cost class; stock is reserved
  by itself for a request at IT's step (oldest first, while the shelf has
  one over the seeded holds); Delivered makes the asset record (tag and
  serial) when none was given and takes the unit off the shelf; a replaced
  device is taken back; a reminder falls due after the step's own days
  (`reminderOn`); an old laptop (4 years or more) shows "Ask for a
  replacement" with the form filled in; equipment still held shows on the
  leaver's page (People, Joining and leaving, Leavers, Equipment tab).
  Nothing is ordered or charged before the sign-off steps: the ordering
  buttons only exist at IT's step.
- **Routes.** `#/it/requests` (queue), `#/it/requests/<id>` (record, for
  IT, HR and the GM), `#/it/stock`, `#/it/assets`, `#/it/report`; the
  requester and the signer open `#/me/ask/<id>`. Areas in
  `nav/areas/it.ts` (Operations, Today; Reports, Analysis).
- **Counters.** "For IT" (`forItCount`: requests at IT's step plus items
  at or below their reorder level) is its own number on the IT queue and
  the area badge. It never feeds "Waiting for a decision" (HR stays 4).
  The IT manager's To do reads "Fulfil: ...".
- **Bell and audit.** Notes (`itNotes`, added in `home/inbox/model.ts`):
  the signer, the IT manager, the requester per status, anyone reminded
  or escalated to, and low stock for IT. Audit actions `time.it-*`
  (`it/audit.ts`), never a price.
- **Record page.** What it is, owner, since when, status steps, next
  steps (remind, escalate, message, add a note), History on the side,
  Who signs, and for IT a Fulfilment tab (technician suggested by
  rotation, stock, device with tag and serial, status buttons).
- **Equipment.** Seeded: a laptop for every active person, a screen for
  some, with tags and since dates (`seedAssets`). Profile: tab
  "Equipment"; Me, Profile: "My equipment".
- **Report.** `#/it/report`: by type, by status, turnaround against the
  target, stock, and manual steps before and after (9 before, 4 after:
  a demo assumption, said so on the page). PDF through `src/pdf`; the
  table file goes through `it/exportSeam.ts` (CSV today; swap for the
  shared `DownloadData` and `xlsx` when they land).
- **Not done.** No seeded IT requests (the queue starts empty; chains
  need people data that the store's start state does not have). The
  demo clock does not advance, so an automatic reminder only shows as a
  date. Technicians other than the systems engineer are names only.

## Appraisals (people/appraisal, Claude's calls)

A full appraisal module: cycles, self review, manager review, calibration,
sign-off, results, outcomes and reports. Code in `src/people/appraisal/`,
state in `demo/appraisal-state.ts` (every key and action starts with
`appr`), rules and seed in the data package (`appraisal.ts`,
`appraisal-logic.ts`, `appraisal-seed.ts`; screens import them only through
`demo/data/appraisal-rules.ts`, `appraisal-types.ts`, `appraisal.ts`).

- **Routes.** HR and the GM: `#/people/growth/appraisals/<cycle>/<tab>`
  (overview, reviews, calibration, outcomes, reports, setup; the open
  annual cycle is the default). One review: `#/people/appraisal/<review id>`
  (id `apr-<cycle>-<employee>`, the form wp10 already used). The person:
  `#/me/appraisal` (their review in the open cycle). Manager: `#/me/team-
  reviews`. Every review, reminder and bell notice opens that record page:
  what it waits for, who owns the step, since when, remind, escalate,
  message, add a note, and history from the audit trail beside it.
- **Cycles.** `Annual review 2026` is wp2's cycle, unchanged: 29 people,
  19 self reviews in, 10 to come by 13 Nov (Home says the same). Nobody is
  finalised and the stage is Self review. Calibration and the later steps
  are walked on a second seeded cycle, `Branches and operations review,
  Q4 2026` (Retail, Operations, Corporate; every review in; it carries a
  harsh manager, a soft one, a rating with no comment and one against the
  KPIs). Closed cycles keep wp2's ratings; the bonus, merit and planning
  data read those and never change. HR makes next year's cycle from any
  cycle in one tap (dates a year on, draft), edits it in Setup and
  publishes.
- **Stages and locks** (`apprMay`, tested). Self review editable until the
  manager has sent theirs; a manager may start once the self review is in;
  ratings move only while calibration is open and unlocked; the lock moves
  the cycle to sign-off; the GM signs off and shares ("Sign off and share
  results", never "approve"); the person sees the manager's rating and
  comment only once shared. The calendar opens stages up to calibration;
  it never locks or shares. HR may open the next stage early.
- **Who may read** (`access.ts`, one function behind the screen, the PDF,
  the bell and the profile chart): the person, the whole manager chain (the
  reporting line, not only the boss), HR and the GM. Never a peer. Calibration
  moves and their reasons: HR and the GM only. The manager's private notes
  never reach the person. IT sees no appraisal content, not even its own
  (ruling: the IT manager reads their review when signed in as that person).
  The audit trail names the step and never a rating, a comment, a note or a
  reason.
- **Suggested rating** (`apprSuggest`): goals against the year's pace, blended
  with competency ratings by the grade template's weights (60/40 to grade 6,
  50/50 above); the basis is shown in plain sentences and the manager may set
  any rating. Comment prompts are drafted from the person's wins and at-risk
  goals. Calibration flags: manager average 0.75 or more from everyone
  else's (two or more people), no comment, two or more steps from the
  suggestion.
- **Outcomes** are proposals (grade progression, pay review with the merit
  guideline's steps through `<Money>`, development plan, probation outcome).
  "Make a task for sign-off" uses the shared task list (`task-assign`); pay,
  grade, bonus and commission data are never touched.
- **Counters.** Appraisal items use their own count, "Reviews to do"
  (`reviewsToDo`: own self review, team reviews waiting, calibration for HR,
  sign-off for the GM), on `me.appraisal`, `me.team-reviews` and
  `people.calibration`. Nothing enters `approvalItems` or `decided`, so
  "Waiting for a decision" stays 4 (tested after every appraisal action).
  Home's "Reviews" tile reads wp2 and stays at 10 of 29 until it is fed from
  the module (limit).
- **Reports.** Cycle progress, rating distribution, completion by
  department: letterhead PDF (`DownloadPdf`), CSV, and Excel through the seam
  in `exportRows.ts` (interim SpreadsheetML `.xls`; call `registerXlsx` with
  `lib/xlsx.ts` when it lands). The per-person "Appraisal summary" PDF is for
  HR, the GM and the person (after sharing).
- **Automation, manual steps before and after.** HR cycle setup 12 to 2
  (copy last cycle, set dates, publish); self review: typing goals and
  results from memory to review and send (goals and KPI results are
  prefilled); manager: write a rating and a comment from scratch to one tap
  on the suggestion and an edit of a drafted comment; calibration: scan a
  spreadsheet for outliers to a list the app has already flagged; chasing:
  HR writing to each late person to a one-tap reminder to the right person
  (reminder rule on by default, with undo).


## Shifts and branch pay (`src/shifts/`, slice `demo/shifts-state.ts`)

Spec: `docs/specs/2026-11-29-shifts-branches.md`. Status: demo scene.
- Routes: `#/time-off/shifts[/<tab>[/<branch>[/<monday>]]]` with tabs
  roster, coverage, open, patterns, pay, reports (HR, GM, branch manager;
  IT and employees are outside). `#/me/shifts` is the person's own page.
- Item types added to the shared item page: `shift-gap`, `shift-warning`,
  `shift-claim`, `shift-swap` (resolvers in `shifts/resolve.ts`, fix in
  `shifts/ShiftFix.tsx`). Audit lines are filed under the item id.
- One action, `sh-do`, carries a list of small ops and an audit text;
  `invertOps` makes the exact undo (toast). Counter ids come from `nextN`.
- Logic is pure in `packages/demo-data/src/shifts-*.ts` and reaches the app
  only through `demo/data/shifts.ts` (`d.shifts.lib`). No engine change:
  `checkRoster`, `computeDaySheet`, `calculatePayslip` are used as they are.
- Branch pay is a breakdown of the one run; `tieOut` lines are shown and
  tested. Branch manager signs off (Khalidiya is seeded as signed); HR
  consolidates, or records why a branch went ahead unsigned.
- Rest between shifts (sample 12 hours) and split-shift pay are not in the
  rule pack: shown as company setting, unverified, counsel to confirm.
- Not decisions in the approvals inbox: "Waiting for a decision" is
  unchanged.

## Open any document (docs, stable API)

Anything the product names as a document opens in one viewer:
passport, residence visa, Emirates ID, labour card, medical insurance
card, contract, certificate, photo, trade licence, establishment card,
payslip, letter, e-sign paper, government letter, policy, and (ad hoc)
receipt, request attachment, quotation, invoice, PRO case file, fine
notice, IT file.

- **Route:** `#/doc` is the finder (every document the viewer may open,
  with a count of those that exist but are not shown). `#/doc/<kind>/
  <subject>[/<field>]` is one file; the field (`expiry`, `number`,
  `salary`) opens the page that holds it with that field marked.
- **Link helper:** `docHref(kind, subject, field?)` from `src/docs/
  href.ts`; for a document not in the catalogue pass
  `adHocSubject(holderId | null, "Taxi to client site")` as the subject.
  Never build the hash by hand. Subjects: the expiry feed row id for the
  seven feed kinds; the person id for contract, certificate, photo and
  payslip; the letter, e-sign, government-letter and policy id.
- **Component:** `<OpenDocument kind subject field? variant>` from
  `src/docs/OpenDocument.tsx`: a real link (the name opens it) or, with
  `variant="button"`, the explicit "Open". `<OpenHeld employeeId kind>`
  opens a person's paper when the screen knows the person, not the row.
  `<OpenItemDocument type id>` is the item page's one line.
- **Wired:** Documents expiring (name and Open, at the end date),
  the expiry record, My documents, My payslips (this month), People
  files (per paper), E-sign register, Letters, Government letters
  (attachments), the item page (expiry, document, letter, government
  letter), policy pages, the person's profile papers, and a shared
  document in a message. Other screens: use the component.
- **Viewer:** zoom, rotate, page navigation, full screen (a phone
  starts full screen; "Details" leads to the panel), Download (HR and
  the GM: the original, and for identity papers a watermarked copy;
  others: the watermarked copy), Print as PDF (a record sheet on the
  letterhead; Hide amounts masks money in it), details panel (what was
  read from the file, flags, type, number, dates, source, added by,
  Opened by for HR and the GM, versions, linked items), Replace with
  new version (HR, or the holder for their own; demo: only name and
  size are kept; Undo), Send to a colleague (an in-app message with a
  link; people who may not open it are not offered it).
- **Access** (`src/docs/access.ts`, `mayOpen`): employee, own papers
  (pay ones too); line manager, own and the team's papers except pay
  and company papers; HR and GM, all; IT, IT files and policies only;
  chairman, all, read only (no Show number, new version or share). A
  document someone may not see shows "This document exists. It is not
  shown to you." with Ask HR; never a dead end.
- **Audit** (`demo/docs-audit.ts`): every open, refusal, Show number,
  download, print, new version and share writes a line ("X opened
  passport of Y"); a number is never written.
- **Masking:** identity numbers are partly hidden until HR (or the
  holder) taps Show number, which is logged. Hide amounts (and the IT
  role) turn money inside a contract, payslip or letter into the mask.
- **Automation:** the expiry rows and item page open the paper at its
  end date; a line read from the file (type, number, end date); the
  panel flags an expired paper and a number that differs from the
  record (one named demo passport: the second passport row by id).
- **Demo files:** each page is drawn at runtime as SVG (not a scan, no
  binary assets): bank styling, ink and paper, "SAMPLE, fictional data"
  across every page, in every download; no emblem, no valid machine
  line, invented names. Dates of birth are made up from the staff number.
- **Seam** (`src/docs/port.ts`): `DocumentPort.open(request)` returns
  the record's metadata plus a short-lived address, or a refusal. The
  demo adapter is `DemoDocumentPort`; `ApiDocumentPort` is the real
  one (one call to `GET /v1/employee-documents/{id}/versions/{versionId}
  /open`, schema `DocumentOpenGrant` in packages/contract). The route is
  not registered or built in the API yet. Demo only: the drawn files,
  the in-browser audit through the store, the local address.

## Fleet: company cars and traffic fines (`src/fleet/`)

Spec: `docs/specs/2026-11-29-fleet.md` (sources, unverified items, limits).
Data: `packages/demo-data/src/wpg-fleet.ts` (cars, assignments, licences,
pure rules `driverAt`, `assignRefusal`, `serviceDue`) and `wpg-fleet-lines.ts`
(fines, tolls, costs). Slice `demo/fleet-state.ts`: one append-only
`fleetLog` (`fleet-log` / `fleet-unlog`); every rule lives in
`fleet/model.ts` (`world(d, s)` replays the log; a rule-breaking event is
skipped and listed in `ignored`). Routes: `#/fleet/vehicles`, `fines`,
`reminders`, `report`, `mine`; records are item pages (`vehicle`, `fine`,
`fleet-reminder`; fix block `FleetFix`). Registration and insurance are
company rows in the ONE expiry feed (kinds `vehicle-registration`,
`vehicle-insurance`, Vehicles tab). Visibility follows the driver at the
time, never the car; IT none. Pay by company makes a payable the GM signs
off (nothing is paid); recovery is a proposal flagged for counsel and
changes no pay data. Counter "Fleet" is its own (fleet areas are in
`NOT_A_DECISION`). Not built: live fines feed, add-a-car, real photos.

## Deeper recruiting (`src/recruiting/`, spec in docs/specs)

Demo scene, in memory (24c). Reached from People, Recruiting
(`#/people/recruiting[/board|interviews|offers|reports|requisitions|
pool|referrals]`); records open on the shared item page, types
`rec-requisition`, `rec-candidate`, `rec-interview`, `rec-offer`,
`rec-reminder` (the working panels are `recruiting/panels/`).
- **State:** one append-only log, action `{ type: "rec", op }`
  (`demo/recruiting-state.ts`, views folded in `recruiting/log.ts`).
  Stage and offer status of seeded records stay in `moveSteps`
  (`stage:`, `offer:`), so the old boards agree. Data:
  `packages/demo-data/src/wpr-recruiting.ts`.
- **Counts:** only session steps reach Home (tasks, notes); seeded late
  feedback sits under the page's own counter "Hiring". "Waiting for a
  decision" (HR 4) and open tasks (HR 13, GM 9) are unchanged
  (`tests/unit/recruiting.test.ts`).
- **Fairness and access:** no ranking by a model; "Order by weighted
  score" shows its basis; a person moves and decides, with a reason from
  a fixed list. Nationality, pay asked and contact: HR and GM only.
  Interviewers see the other scorecards only after filing their own. IT
  and employee see no candidate (the employee refers and sees only their
  own referrals).
- **Offers:** pay from grade and step, band check blocks pay outside the
  band, probation and notice from the engine, chain through the catalogue
  resolver with the hiring manager as subject (HR manager; GM above AED
  30,000.00 a month, a setting in the seed). Messages to candidates are
  prepared, "not sent". Posting outside the bank is a disabled seam.
- **Limits:** CV files are names; calendars are the staff schedules (six
  weeks) plus bookings made here; Emiratisation target and retention are
  settings, not findings; the lists' summary band is off (the template's
  band fails axe on every short list).

## Objectives and key results (OKRs, `src/okr/`; Claude's calls)

Spec: `docs/specs/2026-11-29-okr.md`. Status: demo scene.

- **Data** `packages/demo-data/src/okr.ts` (seed, spec section "Data"):
  cycles (Year 2026, Q3 closed with a saved review, Q4, Q1 2027), five
  company objectives, one department objective each (key results linked
  to Goals and KPIs, so they update by themselves), quarterly and personal
  ones. `data.okr` is the only way screens read it.
- **Slice** `demo/okr-state.ts`: one append-only `okrLog` (check-in,
  objective, key result, weight, align, nudge, carry, review, close),
  `okr-log` and `okr-unlog`. Everything else is worked out in
  `okr/model.ts`; maths in `math.ts`, the detector in `risk.ts`, who sees
  what in `access.ts` (all pure, unit-tested).
- **Rules.** Progress (start to target, up or down), weights relative,
  roll-up by weights, expected line linear per cycle, behind = more than
  10 points under it (compared as whole percents, as Goals does), stale =
  14 days, nudge due = 7, owner on leave. KPI-linked key results live in
  the year cycle so they read exactly as on the Goals page.
- **Visibility.** Company: everyone. Department: all but IT. Personal:
  the person, their line manager chain, HR, the GM. IT: company and its
  own only; the chairman: company and department only. `visibleView`
  cuts the picture before any screen draws it; hand-typed links and the
  item page obey it. Audit lines and bell notes never name a personal
  objective or a value.
- **Routes** `#/okr` (+ `cycle/<id>`, `objective/<id>`, `kr/<id>`, `tree`,
  `dashboard`, `departments`, `department/<id>`, `me`, `person/<id>`,
  `checkins`, `new`, `review/<cycle>`, `report`). Areas in
  `nav/areas/okr.ts` (Operations, group "Objectives (OKRs)"; Reports;
  Me). Own counter "OKRs" on Check-ins; never "Waiting for a decision".
- **Bell and item page.** `okr/notes.ts` (at risk, weekly check-in due,
  nudges); item type `okr` (`#/item/okr/<key result>`), fix = the check-in
  in place (`okr/ItemFix.tsx`).
- **Downloads.** `okr/doc.ts` builds one `PdfDoc` per report and review;
  `DownloadDoc` gives PDF, CSV and Excel; Hide amounts masks money.
- **Appraisals.** `okr/evidence.ts` `okrEvidence()` is a read selector with
  no rating field. Not wired into `people/appraisal` (another agent's).
- **Chairman.** One tile on Company status (`okr/summary.ts`).
- **Honest limits.** In-memory demo; the seed has nobody on leave today,
  so the "owner away" reason is unit-tested only; no Arabic.

## Employee clock-in (src/clock, demo/clock-state.ts)

Routes: `#/me/clock` (also the card on the employee Home and a one-tap
button on phones), `#/me/attendance` (month, hours, overtime, fixes),
`#/time-off/clock-log` (HR, the General manager, managers). Alerts open
`#/item/clock-alert/<late|missing|away|gap>:<employee>:<date>`.

- **What is captured, and what is not.** At clock-in and clock-out only:
  one still from the live front camera (time and site burned in) and
  one location fix. That is a record taken at the moment the person
  acts. It is NOT screen capture, NOT keystroke logging and NOT
  continuous location: the work-from-home decisions (no screenshots, no
  keystrokes, location once an hour only after notice and consent,
  category-level activity) are unchanged. Breaks take nothing.
- **Tenant setting** (`clockSetting`, to be registered in the tenant
  configuration registry of LEDGER 24m when its spec lands): off, photo,
  or photo and location; a retention period is required to turn it on;
  who may open a photo (HR only, HR and GM, HR and line manager). On
  for the demo company only; a real tenant starts OFF.
- **Live camera only.** `getUserMedia` on the front camera; no file
  input, no gallery. The video is `playsinline` and `muted` (iPhone
  Safari). Refused or no camera: the clock-in still records, with a
  reason from a list and a flag for HR.
- **No dead end.** Photo, place, notice, camera: any of them missing
  still clocks in. Clock-in never depends on the photo.
- **No identity claim.** The sheet says the photo is a record a person
  reviews and proves nothing about who someone is. No face matching.
- **Who sees what.** Employee: own. Manager: team in/late summaries and
  the site's name, never a distance or coordinates. HR: exceptions
  (away from site, no photo or place) and, by default, photos. IT:
  nothing. Every photo opening is audited (`time.clock-photo-viewed`).
  Photos never go into the store, the audit text, CSV, Excel or PDF:
  they sit behind `FileServicePort` (clock/ports.ts), whose browser
  adapter holds them in this tab's memory only. The real adapter is
  the encrypted file service, not the document viewer.
- **Time.** The demo uses the demo clock (a select under "Demo
  controls") and says so on the sheet; the real product uses the
  server's time. A capture made offline is marked "device time" until
  sent. Offline is simulated by the "Online" tick under Demo controls.
- **Notice wording is provisional** (not reviewed by counsel). Counsel
  questions: is a clock-in photo biometric or sensitive data; does
  consent hold when the employer requires it; which retention fits the
  purpose. Law references in docs/legal/register.md (L01 to L04).
- **Pay.** Clock data never reaches the October run (cut-off 22 Oct):
  extra time after a shift becomes a claim for the next open run and
  waits for a decision. Tests in `tests/unit/clock.test.ts` and
  `packages/demo-data/tests/clock.test.ts` hold the headline figures.
- **E2E.** `e2e/clock.spec.ts` starts Chromium with
  `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`
  and grants camera and geolocation at a set position; no real face.

## Workforce intelligence (29 Nov, demo scene)

Four modules under `#/intel/...`, spec in
docs/specs/2026-11-29-intel-workforce.md:
what-if (`whatif`), Emiratisation optimiser (`emiratisation`), structure
sandbox (`merge`, `merge-shared`), pay equity (`equity`), and their
switches (`settings`). HR and the General manager only; IT sees none.
Drafts and proposals live in the `intel` slice (demo/intel-state.ts) and
never touch live data, approvals or "Waiting for a decision" (stays 4).
The chairman's board renders no routes, so his totals-only view is only
reachable once that board gains navigation (unit-tested).

## People and culture intelligence (`src/intel/people/`; spec in docs/specs)

Ten modules, each a switch in Setup, "Culture modules"
(`#/intel/settings`); a module that is off leaves no area, link or search
hit (`Area.flag`, nav/registry.ts). Rules and seeds are in
`packages/demo-data/src/intel-people*.ts`; the slice is `state.ts` (its own
store, outside the demo reducer, so anonymous actions never reach the audit
trail). Nothing here says anything is compliant or lawful; the company
decides its own legal settings. Claude's calls:
- **Regulated exits** (Leavers > Exit steps; `#/intel/exit`): the Central
  Bank steps as we read Art 4.11, 10.4 (five business days from receiving
  the notice) and 10.5. HR flags who is regulated. The leaver is a
  resignation, so Art 4.11 shows "Not needed". A planned termination is a
  what-if in the slice: it adds no leaver and no settlement. Clearance sits
  beside the settlement date and warns; it never holds the settlement.
- **Knowledge at exit**: a guard refuses text that looks like a credential;
  voice is recorded in the browser after consent, only name and size kept.
- **Follow-up survey, pulse**: answers carry a group and a value only; a
  group under five is hidden, and one more is held back when a total is
  shown. The pulse opens on Fridays; "Demo: ask as if today were Friday".
- **Concerns** (`#/intel/report`, outside the shell; HR and the reviewer
  seat at `#/intel/concerns`): own store and port, key-only access, no
  audit, banner "Demo: anonymity is not implemented in this build".
- **Data room**: links expire on the demo's own day ("move the day on");
  every open is logged; pages are watermarked and open in the docs viewer.
- **ESG**: parity by grade band, hidden under five; the commuting estimate
  needs a factor and distances with sources (demo entries are labelled
  fictional).
- **Retention prompts**: indicators with their basis, no score; off for
  real tenants (profiling).
Demo keys for the seeded concerns are on the check page.

## Intelligence and operations pack (`#/intel`)

Spec: docs/specs/2026-11-29-intel-ops.md. Legal rows: docs/legal/
register.md L05 to L16. Demo scene: in-memory, no backend.

- **Modules and switches.** Ten modules (intel/ops/module.ts), each
  with a sector default and a register gate. `#/intel/settings` (HR):
  sector profile (bank, insurer, field business), a demo-company tick
  (off = a real tenant: gated modules start off), module switches. A
  module that is off leaves no area, search result or page; its route
  says "not on for your company". Kit and housing are off for a bank.
- **Calendar check.** Holidays, Ramadan (the record Shifts keeps; the
  cut is read from the rule pack) and a Friday window are the
  company's own entries; with none, nothing warns. Sits under the task
  deadline, the 1-on-1 date, gig dates and the roll-call drill date.
- **Bus factor, role review, contractors, ramp.** Prompts with a basis
  and a "Book" that makes a task; none changes a grade, pay or status.
- **1-on-1.** Private notes are cut in the selector: only the line
  manager reads them; not in audit text, exports or the employee view.
- **Roll-call.** People answer for themselves; no location. "Test:
  simulate 5 answers" is deterministic. Closing gives a PDF.
- **Overlays.** Kit and housing dates under Documents expiring; a
  "Kit and uniform" tab on a leaver's record (module on, items held).
- **Not claimed.** No compliance wording. Push, WhatsApp, SMS, Slack
  and Jira are named seams, not connected. Headline figures unchanged.
- **Tests.** tests/unit/intel-*.test.ts(x); e2e/intel-ops.spec.ts.

## Pay intelligence (eight ideas)

Spec: `docs/specs/2026-11-29-intel-pay.md`. Section `#/intel-pay/<page>`,
code in `apps/web/src/intel/pay/`, data and maths in
`packages/demo-data/src/intel-pay*.ts`. Status: demo scene (LEDGER 24c).

- **State.** One append-only log `ipLog` in the store (as OKRs); every
  figure is worked out from the seed and the log, an undo takes the
  entry off, and the audit line holds no amount. The module never writes
  the pay run: net 933,730.94, gross 938,680.94, file 908,430.94 with
  25,300.00 held, leaver settlement 191,702.27 and HR's "Waiting for a
  decision" (4) do not move.
- **Pages.** `liability` (ticker, forecast, earmark proposal),
  `wps` (file check with fix proposals), `holdback`, `recurring` and
  `finding/<id>`, `slider`, `lattice`, `dependants`, `travel`,
  `settings`. HR and the General manager: all. Employee: own pages
  under Me. Manager: the lattice, with no pay. Finance officer seat:
  the ticker and the finder as totals. IT: nothing (the page refuses
  as well as the shell).
- **Settings added** (spec section 10): `accrualMethod` (required, no
  default), `actuarialFigure`, `earmarkProposals` (off), `wpsApplies`
  (demo: no, a bank), `holdBack` (off; needs plan clause and date),
  `priceJumpBps`, `renewalLeadDays`, `perDiemDayCount`.
- **File check wording.** With `wpsApplies` = no the page, its findings
  and its files say "Bank file check" and use no WPS or SIF wording.
- **Shared edits** (all additive): `demo/route.ts`, `demo/state.tsx`,
  `demo/audit-actions.ts`, `views.tsx`, `nav/areas/index.ts`,
  `nav/seats.ts` (two area ids on `finance_officer`),
  `setup/home/summary.ts` (one line), `pay/variable/Statement.tsx`,
  `pay/variable/Commission.tsx` and `me/MyCommission.tsx` (hold-back
  lines and PDF sections), `packages/demo-data/src/index.ts`,
  `packages/demo-data/src/wpe-expiry.ts` (dependants into the one
  feed), `tests/unit/boundaries.test.ts` (one allowlist line),
  `e2e/leak-routes.json` (regenerated).
- **Not built.** Module registry `module.ts` (not on this branch); the
  shared item page (findings have their own page); a "Business travel"
  value in the shared attendance status; any connector (client
  payments, bank, travel requests, receipts); a finance ledger.
- **Tests.** `packages/demo-data/tests/intel-pay-*.test.ts` (figures tie
  to the engine), `tests/unit/intel-pay.test.ts` (settings, access,
  headline numbers, audit), `e2e/intel-pay.spec.ts`.

## Document intelligence (Documents read)

- **What it is.** Drop a document (a PDF, a zip of PDFs, a paste, a photo)
  on Expenses (My expenses), a PRO case, an IT request, Fleet fines,
  Documents, or People, Documents read. The reader fills a DRAFT; a
  second person signs it off. Spec: docs/specs/2026-11-29-document-
  intelligence.md. Status: demo scene.
- **Honest limit.** The demo reader parses the text layer of PDFs (plain
  and Flate streams) and says so on screen. Pictures, scans, encrypted
  files and fonts with no text map answer "I could not read this file:
  enter the details". It never reads by file name.
- **Samples.** "Try a sample" feeds real PDF bytes made by
  `packages/demo-data/src/docread-samples.ts` through the same path as a
  drop: six invoices (one duplicate, one with a wrong total), a fine
  notice and a visa copy made from the seeded fine and expiry row.
- **Counters.** None of this is an approval; "Waiting for a decision"
  stays 4. The area has its own count.
- **E2E.** `e2e/docread.spec.ts` (port 4332 with E2E_BASE_URL).

## Keeping the story (24ar)

- **What it does.** An entry made in the demo (a hire, a claim, a leave
  request, a decision) and its audit line are still there after a
  reload. They live in the browser tab: `sessionStorage`, key
  `mubinflow-demo-story-v<build>-<shape>`. A new tab, another browser or
  another person starts clean. Nothing is sent anywhere.
- **What is kept.** Every slice of the state, or none. Not kept: who is
  signed in (`localStorage` keeps that), the role in use, view state
  (`focusIssue`, `sourcesOpen`, `eidShown`), and the audit trail's "edit
  one entry" switch and last check: after a reload the chain checks
  clean and a presenter turns the switch on again.
- **How.** `src/demo/persist.ts`: read once before the first render,
  written 300 ms after the last change and at once when the page is
  hidden or closed. Money (bigint) is tagged in the copy. A copy from
  another build, of another shape, corrupt, or from a browser with
  blocked or full storage is dropped for the start state; the page
  never breaks.
- **Start again.** The person menu, "Reset the demo story", or open the
  address with `?reset=1` (the word is taken off the address).
  A plain reload keeps the story: a presenter who wants step 1 again
  must reset.
- **The line a client sees.** The top bar hint says "Your entries are
  kept in this browser tab only."
- **Tests.** `tests/unit/persist.test.ts`, `persist-provider.test.tsx`;
  e2e: `smoke.spec.ts` ("an entry survives a reload, and reset clears
  it").
