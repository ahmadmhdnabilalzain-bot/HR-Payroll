STATUS: NOT DONE: 8 of 13 folders are NEW; session is MIXED (its dialog has no page shell), welcome is a page I left alone (its opening film is bespoke), and api, pdf, prefs and settle-difc render no page of their own.

# Finisher F16 report (restyle, folders under apps/web/src)

Branch: `claude/finish-f16`, base `origin/claude/design-joined-c` (701e6ee6). No pull request, no deploy, no sub-agents, no send_message.

## Folders

Class before and after come from `modaudit.py` (run from the repo root). Before, every folder was OLD.

| Folder | Before | After | Pages or dialogs looked at | Still old, and why |
|---|---|---|---|---|
| labour | OLD | NEW | `/?tenant=mirsal#/labour/crews` (1440 and 390), `#/labour/trades` (1440, 390 crew list) | Nothing. The crew and trade blocks are kit Card with SectionHeader; `.card`, `.section`, `.h2` removed. |
| netchange | OLD | NEW | Not captured. The pill sits on `#/pay-run/review` (24 pills counted); its sheet is unit-tested only | Nothing in CSS. The pill now uses the inset surface token; the breakdown list is a kit Card container. |
| payfx | OLD | NEW | `#/pay-run/review`, "Agreed for the November 2026 run" panel (1440) | Phone not looked at. The not-paid note is a StatusPill (template). |
| session | OLD | MIXED | Sign-in timeout dialog (`?sessionIdleSeconds=2&sessionCountdownSeconds=8`), 1440 and 390 | Kit Card inside the dialog, but no `ui/templates` page shell, so the script stays MIXED. The dialog has no page shell; I did not add a template just to pass the script. Behaviour unchanged. |
| api | OLD | OLD | none | Renders no page: mock handlers, contract and client code. Left alone. |
| auditdiff | OLD | NEW | `#/reports/audit`, scrolled to "What changed" (1440) | Phone not looked at for this block. |
| commissions | OLD | NEW | `#/commissions/statements` (1440, 390) | Nothing. Pages are template-driven; the Not a payroll label is a StatusChip; the item-page statement block is a kit Card. |
| pdf | OLD | OLD | none | Renders a download button and menu (`DownloadPdf`), not a page. Left alone; the button already uses the kit button classes. |
| prefs | OLD | OLD | none | Renders the Comfortable / Compact switch (a control in the display menu), not a page. Left alone. |
| regulated-roles | OLD | NEW | `#/regulated-roles/register` (1440, 390) | Nothing. Status is a StatusChip; the record block is a kit Card. |
| settle-difc | OLD | OLD | none | Renders settlement rows and a note inside other screens (pay settlements, exit). Not a page; left alone. |
| tenant | OLD | NEW | `NotOn` page: not reached in the browser, see below | The way-back link sits in a kit Card. Unit tests pass; the page is not visually checked. |
| welcome | OLD | OLD | none | The opening film (`Welcome.tsx`, `stage.ts`) is a bespoke scene choreography; `StaticStory` is its still for phones. Putting kit cards into it changes the film, so I did not. Needs an owner decision. |

## What changed in each folder

- labour: Crews, the crew card and Trades use kit `Card` (`as="section"`, `labelledBy`) and `SectionHeader level={2}`; private `.section`, `.h2`, `.card` removed; the select uses `--color-surface-2`. Name and site line sit on their own row (`.cell small`).
- netchange: pill background `--color-surface` to `--color-surface-2`; breakdown list wrapped in kit `Card variant="flat" container`.
- payfx: next-run, this-run, slip and journal panels are kit `Card` with `SectionHeader level={3}` inside a `div data-testid` wrapper (Card has no test-id prop); `.title` removed; `.list` loses its private background; not-paid note is `StatusPill tone="warn"`.
- session: IdleDialog keeps every handler, focus rule, Escape rule and live region; its content is a kit `Card container pad="lg"`. `.dialog` is now a transparent frame with `padding: 0`; the scrim is `::backdrop` with the scrim colour (no `box-shadow`); `.title`, `.body`, `.time`, `.actions` kept for typography and layout.
- auditdiff: block is a kit `Card` with `SectionHeader`; outer `section` became `div` (no duplicate labelled region); `.title` removed.
- commissions: `NotPayroll` is a `StatusChip tone="neutral"` inside the same `data-state="not-payroll"` span; `commissions.module.css` rewritten to only `.cell small`; statement block in `StatementFix` is a kit `Card container` with an accessible name; clawback and statement name cells use `.cell`.
- regulated-roles: register status is `StatusChip` (on file = positive, expires = attention, missing = critical; words unchanged); record block in `RoleFix` is a kit `Card container`; new `regulated-roles.module.css` with `.cell small`.
- tenant: `NotOn` way-back paragraph wrapped in a kit `Card container pad="md"`.

## Strings added

None. No visible text changed, no word files touched, no golden files touched.

## Tests changed

None. No test was edited, skipped, deleted or allow-listed.

## Checks (foreground, real exit codes)

| Check | Exit |
|---|---|
| `pnpm -r typecheck` (start of work, and final) | 0, 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` (per folder, and final) | 0, 0 |
| `npx vitest run` labour (3 files), netchange, auditdiff (3), session (4 incl. module-state), commissions (5), regulated-roles (5 incl. boundaries and module-state) | 0 (17 files, 239 tests, batch a) |
| payfx, all 25 named files, in two batches | 0 (23 + 2 in batch a) |
| tenant (9 files, 1 test skipped as it was before this work) | 0 (105 passed, 1 skipped) |
| `pnpm exec tsc -p apps/web --noEmit` (during work) | 0 |

Folders api, pdf, prefs, settle-difc, welcome: no code changed, so no test run for them.

Preview server: `E2E_PORT=4790 node scripts/e2e-shard.mjs serve`, stopped after the looks. Screenshots are in the scratchpad and are not committed.

## Looks (what I saw and fixed)

- Crew and commission rows showed the second line run on from the name ("Yard fabricationIndustrial Area"). Fixed with a `.cell small { display: block }` class in the folder's own CSS (labour, commissions, regulated-roles).
- Not seen yet: the module-not-on (NotOn) page (no route found in the time spent; `#/pay/commission` in the mirsal and najma tenants gave "This page does not exist"); netchange pill and sheet; payfx on the phone; auditdiff "What changed" on the phone.
- No sideways scroll at 390 on any screen I shot (scrollWidth minus clientWidth = 0).

## Outside my folders (not edited)

- `ui/templates` FilterList and ReportPage cells do not stack `<small>` under the name; the folder-local `.cell` class is the workaround here. The shared fix belongs to `ui/templates`.
- `desk/ui` `Page`/`Strip`/`Basis` used by labour's Crew card and Trades; not restyled by me.
- `pay/variable/rows` `VarList`/`VarRow` used by commissions' StatementFix and regulated-roles' RoleFix; not restyled by me.
- `asks/asks.module.css` `.stack` and `.actions` used by both blocks above.

## Needs an owner decision

- welcome: whether the opening film should take kit cards at all, given it is an animated choreography (WebGL on laptops, still on phones).
- session: whether the dialog should count as "NEW" by adding a page shell from `ui/templates`; I did not invent one.
