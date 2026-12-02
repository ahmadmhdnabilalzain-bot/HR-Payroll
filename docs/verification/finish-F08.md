STATUS: DONE

Restyle finisher F08. Base: origin/claude/design-joined-c (701e6ee6). Branch: claude/finish-f08.
Measure: modaudit.py from origin/claude/controller-briefs, run from the repo root.

| Folder | Class before | Class after (script) | Pages looked at | Still old, and why |
|---|---|---|---|---|
| shifts | MIXED (3 CSS files) | NEW | Roster, Open shifts and swaps, Coverage, Patterns and rules (1440 and 390 shot; all viewed, 1440 close up for Open shifts and Patterns) | - |
| assist | MIXED (2 CSS files) | NEW | Assistant `#/assist/ask` and Assistant rules `#/assist/rules` (1440 and 390 viewed) | Scan receipt `#/assist/scan` is gated here for this demo user ("This page is for managers"), so the scan page itself was not seen. Its CSS (scan.module.css) changed only in the control surface. |
| helpdesk | MIXED (2 CSS files) | NEW | Tickets `#/helpdesk/tickets`, one ticket `#/helpdesk/tickets/tk-s15` (1440 and 390 viewed), Articles, Reports, My requests (1440 and 390 viewed in contact sheets) | - |
| me | MIXED (2 CSS files) | NEW | Policy answers `#/me/policies` and Request something `#/me/ask` (1440 viewed, 390 viewed), Help `#/me/help` (both widths, contact sheet) | - |
| meetings | MIXED (2 CSS files) | NEW | Meetings `#/meetings` (1440 and 390 viewed) | - |
| notify | MIXED (2 CSS files) | NEW | Chat cards `#/notify-cards` (1440 and 390 viewed; preview card viewed close up) | - |
| okr | MIXED (2 CSS files) | NEW | Objectives and key results `#/okr` (1440 and 390 viewed; objective cards are now flat cards inside the section card) | - |
| ops | MIXED (2 CSS files) | NEW | Team today `#/time-off/team-today` (1440 and 390 viewed) | - |
| otherpay | MIXED (2 CSS files) | NEW | Other payments `#/otherpay` (1440 and 390 viewed) | - |
| stock | MIXED (2 CSS files) | NEW | Stock overview `#/stock` (1440 and 390 viewed) | - |
| absence | MIXED (1 CSS file) | NEW | Absences `#/absence` (1440 and 390 viewed) | Not in this folder: the 2px dark top rule on the empty "Leave records" block comes from ui/templates/guide.module.css (shared). Reported only. |

Decisions made in this pass:
- Card wrap: a private card box (a list, a panel, a message, a tile) is replaced by a kit Card around the same markup, and the old rule is deleted. Nested boxes use `variant="flat"` or `informational`.
- Form controls (input, select, textarea, chip, switch, pick, search, control, table header, cell) had `background: var(--color-surface)`. They are not cards; they now use `--color-raised` (white in the light themes, a menu surface in the dark ones).
- Hairlines between rows used `--card-line`; they now use `--color-divider` (the kit's flat-card line).
- Shadow-as-outline (focus, flag and hover marks in shifts) became `outline` with a negative offset.
- Dead rules (unused `.tile`, `.row`, `.note` in otherpay and stock) were deleted, not restyled.
- Assistant page: added top margin so the title clears the tab strip (the page has no breadcrumb).

Unit tests (real exit codes, foreground, each batch under 8 min):
- shifts (shifts, shift-change, rotation, audit-coverage, desk-cover): exit 0, 79 tests
- assist (assist-rules, assist-ai-ui, assist-ai-model, assist-receipt, assist-draft, style-rules): exit 0, 89 tests
- helpdesk (helpdesk-boundary, -core, -kb-setup-render, -report-data, -reports-render, -server, -tickets-render, pro-desk): exit 0, 197 tests
- meetings (6 files): exit 0, 82 tests
- notify (6 files): exit 0, 74 tests
- okr, me (12 files, including desk-render, ask-line, policies-h15): exit 0, 196 tests
- otherpay (7 files): exit 0, 113 tests
- stock (14 files): exit 0, 196 tests
- absence (13 files): exit 0, 154 tests
- ops (18 files): exit 0, 181 tests
- absence and okr re-run after the last edits (okr-math, okr-access, okr-model, absence-render, absence): exit 0, 78 tests

Not run: the whole web suite, the golden shard, the link walk, e2e specs (not in this brief).
No test, golden file, allow-list or conformance baseline was changed.

Exit codes (real, foreground), final run: `pnpm -r typecheck` = 0; `pnpm lines` = 0.
Screenshots were taken to a scratch folder and are not committed. The preview server ran on port 4801 (E2E_PORT) and was stopped.

Outside the folders (not edited, reported only): ui/templates/guide.module.css puts a 2px dark top rule on the empty block in Absences (`#/absence`, "Leave records").
