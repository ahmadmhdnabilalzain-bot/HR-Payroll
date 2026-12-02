STATUS: DONE

# Finish F05: reports folder restyle (branch claude/finish-f05)

Base: `origin/claude/design-joined-c`. Brief: `docs/briefs/FINISH.md` on
`claude/controller-briefs`. Folder: `apps/web/src/reports`. No pull request,
no deploy, no sub-agents, no send_message.

## Measure (modaudit.py, top-level folder `reports`)

| Folder | Class before | Class after | Old CSS files before | Old CSS files after |
|---|---|---|---|---|
| `reports` (whole folder, the unit the script measures) | MIXED | NEW | 9 | 0 |

The script works at top-level folder level, so the sub-folders below are
the work split (one commit each), not separate script rows.

| Sub-folder (commit) | Old CSS files before | What changed | Pages looked at (1440 / 390) | Still old and why |
|---|---|---|---|---|
| `ask` (`Ask.module.css`, `AskBox.tsx`) | 1 (`.input`, `.example`) | Input uses the shared template field class; example chips drop the private fill | `#/reports/ask` (both) | none |
| `builder` (`builder.module.css`, `feed.module.css`, `statutory.module.css`, `viewsPanel.module.css`, `Builder.tsx`, `Feed.tsx`) | 4 | Sub-tabs and BI-feed sub-tabs use the kit segmented control (`b.seg`, `b.segWrap`, `b.segItem`); private fills on fields, small buttons, picks and table headers removed; the box-shadow ring removed | `#/reports/builder` (both), `#/reports/feed` (both), `#/reports/statutory` (1440) | none |
| `checks` (`checks.module.css`) | 1 | Sticky table header uses the kit table tint | `#/reports/anomalies` (1440), `#/reports/templates` (1440) | none |
| `inspection` (`audit.module.css`) | 1 (5 rules) | Pack lists, table region, empty notice, month chips and date field take the card's own surface (the sections are already kit Cards) | `#/reports/inspection` (both), `#/reports/error-remedies` (1440) | none |
| `planning` (`planning.module.css`) | 1 | Department link chips take the card's own surface | `#/reports/comp-plan` (1440), `#/reports/cost-budget` (1440) | none |
| `reports` root (`ReportFilter.module.css`, `ReportFilter.tsx`) | 1 | Filter segments use the kit segmented control | `#/reports/files` (both) | none |

Screenshots (not committed, per the brief) are in
`/tmp/claude-0/-home-user-HR-Payroll/b6c8629e-1467-5554-ac56-0d30e44a8d3e/scratchpad/shots/`.

Not looked at by eye: Arabic (RTL) and the dark theme; `comp-plan`,
`anomalies`, `templates` at 390 px (captured, not reviewed).

## Layout fixes found on screen (after the first pass)

- Report builder data-source sub-tabs clipped their last label at 390 px:
  the sub-tabs now wrap inside the segmented control (`b.segWrap`). The BI
  feed sub-tabs got the same treatment.
- Report builder column rows: Up and Down buttons touched the next row; the
  rows now have one step of vertical padding.

## Figures and words

- No wording, label, heading or number changed. No golden file touched.
- No money display changed; money still goes through the same components.
- Headline figures seen on screen unchanged (salary file 908,430.94; gross
  938,680.94; net 933,730.94; inspection pack 31 people).

## Tests and checks (real exit codes)

| Check | Result |
|---|---|
| `pnpm -r typecheck` (run after each commit) | exit 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` | exit 0 ("line length ok (max 80)") |
| `npx vitest run` ask-report.test.ts | exit 0 (8 passed) |
| `npx vitest run` builder-*.test.{ts,tsx} (11 files) | exit 0 (151 passed) |
| `npx vitest run` checks-wp.test.ts | exit 0 (9 passed) |
| `npx vitest run` audit-room-wp22, report-page-framed, reports-wp7, report-cells-typed, pdf-official | exit 0 (30 passed) |
| `npx vitest run` planning-wp25, ask-line, asks | exit 0 (21 passed) |
| Final batch of all of the above plus boundaries, sec5-secrets (12 files) | exit 0 (108 passed) |
| `npx vitest run tests/unit/ui-conformance.test.ts` | exit 1: 2 failed. Same on the base commit (exit 1). Cause is outside my folders: `setup/migration/Fields.tsx:69` has a new suspense site, and the baseline has a stale `suspense` entry. Not changed. |
| `node scripts/e2e-shard.mjs serve` (port 4290) | exit 0 |
| e2e `phone-no-sideways.spec.ts` (phone) | exit 0 (24 passed) |
| e2e `report-builder.spec.ts` (desktop + phone) | exit 1: 3 passed, 3 failed. The same 3 fail on the base commit (axe `landmark-unique` on desktop; phone `Demo` locator hidden). Pre-existing. |
| e2e `audit-room.spec.ts`, `planning-wp25.spec.ts` (desktop + phone) | exit 1: 4 failed (axe `landmark-unique`, `heading-order`). The same 4 fail on the base commit. Pre-existing. |
| e2e `checks-wp.spec.ts` | passed (in the 9 passed of the same run) |
| 390 px sideways scroll (manual check, `scrollWidth` vs `clientWidth`) | 390 = 390 on all 11 routes shot |
| 1440 px sideways scroll (manual check) | 1440 = 1440 on all 11 routes shot |

Not run: the whole web unit suite, the link walk, the golden shard, and the
full no-dead-clicks walk (the brief forbids them). The conformance rows in
`ui-conformance.baseline.json` and `docs/verification/ui-conformance.latest.json`
were not updated (no conformance command was run for these screens).

## Still wrong, not in this change

- The axe `landmark-unique` and `heading-order` failures come from the
  `Labelled` wrapper (`reports/Labelled.tsx`) and the report cards, which
  give the same name to two landmarks. They are the same on the base commit
  and need a markup decision, so they were not changed (look only).
- `reports/screens/Files.tsx` (outside my folders): on a phone the status
  text of a salary file row is cut at the card edge ("Draft, waiting for sig").
  Not my file; needs a fix in the screens owner's folder.
- Inspection pack (kit `StatTile`, outside my folders): the flat tile value
  "Waiting for sign-off" breaks at the hyphen ("sign-" / "off") at 1440 px.
- `reports/Guard.tsx` still uses classes that `Reports.module.css` does not
  define (from the earlier rollout notes). Not touched.

## Commits

One commit per sub-folder, pushed after each: ask, builder (plus the layout
fix commit), checks, inspection, planning, ReportFilter. Last commit: see
`git log` on `claude/finish-f05`.
