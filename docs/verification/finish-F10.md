STATUS: NOT DONE: all 11 folders now classify NEW, but two unit tests in ui-conformance.test.ts fail on the base commit too (outside my folders), and four screens were checked only in their off/locked state (see below).

# Finish F10 report (restyle finisher)

Branch: claude/finish-f10 (base origin/claude/design-joined-c @ 701e6ee6)
Measure: `modaudit.py` (controller-briefs), before and after.

## Folders

| Folder | Class before | Class after | Pages looked at (1440 / 390) | Still old or unchecked |
|---|---|---|---|---|
| clock | MIXED | NEW | /#/me/clock: manager-gated for the HR demo user, so the screen itself was not seen (desktop and phone). Phone clock bar not seen. | Phone clock bar (`.phone`) changed to raised surface, no shadow: unverified visually |
| contracts | MIXED | NEW | /#/contracts (desktop) | phone not looked at |
| dataimport | MIXED | NEW | /#/dimport (desktop) | Flow.tsx count cards and totals (batch page) not seen |
| dayrules | MIXED | NEW | /#/dayrules (desktop, phone), /#/dayrules/days (both) | none |
| dedbasis | MIXED | NEW | /#/dedbasis (desktop) | phone not looked at |
| demo-connectors | MIXED | NEW | /#/demo-connectors: "not on for your company" (switch off by default) | Switch toggle not reachable here; its colours changed |
| devices | MIXED | NEW | /#/devices (desktop) | Import tab sample box (now in an informational Card) not seen |
| directory-sync | MIXED | NEW | /#/directory-sync: "not on" page (switch off) | Page itself not reachable here |
| docgaps | MIXED | NEW | /#/docgaps (desktop) | phone not looked at |
| docread | MIXED | NEW | /#/docread (desktop, phone) | Pane (PagePane) only shown with a file |
| docs | MIXED | NEW | /#/doc finder, one document /#/doc/passport/exp-005-passport (desktop) | phone not looked at |

Note: the "NEW" result is from the script (kit imports, ui/templates, no `box-shadow`, `--card-line`, `--elev-*` or `var(--color-surface)` in any CSS file). Several pages are "not on" or manager-gated in the demo, so their real layout is unverified.

## What changed (per folder commit)

- Private card boxes replaced by kit `Card` (`informational` for display-only, `container` where the box holds real controls, `tinted` + `accent` for the selected choice): dayrules (choice options, overtime windows), dataimport (count cards, totals block), devices (sample box), docread (page pane, no-page placeholder), docs (viewer stage).
- Dead override removed: dedbasis `.listCard [data-compact] { box-shadow: none }` matched nothing (the shared empty state has no shadow).
- Dead rule removed: clock `.card` (no TSX reads `s.card`).
- Form fills: `--color-surface` replaced with `--color-raised` (the same token the kit's menus use). Switch on-state text: `--color-surface` replaced with `--color-on-accent`.
- Hairline tokens: `--card-line` replaced with `--color-divider` (contracts tabs and list rules).
- Clock phone bar: raised surface and hairline edge, shadow removed (a fixed app bar, not a card).
- Dropzone (docread `.drop`) keeps its dashed frame, background removed.
- Line-like rows: dataimport `.line` became hairline rows inside a Card.

Text, actions, guards, switches, audit lines and money masking are unchanged. No strings were added or removed.

## Tests

- Unit tests changed: none. No test was edited, skipped, or deleted.
- Golden files, baselines and allow-lists: untouched.

## Exit codes (run after all edits)

| Check | Exit |
|---|---|
| `pnpm -r typecheck` | 0 |
| `pnpm lines` | 0 |
| vitest batch 1 (clock, contracts, 21 files) | 0 (282 tests) |
| vitest batch 2 (dataimport, demo-connectors, devices, directory-sync, 20 files) | 0 (252 tests) |
| vitest batch 3 (docgaps, docread, docs, dedbasis, 29 files) | 1: 363 passed, 2 failed |
| vitest dayrules (2 files) run before its commit | 0 (17 tests) |
| vitest dedbasis (2 files) run before its commit | 0 (17 tests) |

Batch 3 failures are both in `tests/unit/ui-conformance.test.ts`:
- "no new loading state without the Skeleton": `setup/migration/Fields.tsx:69` is not in the baseline.
- "the baseline only shrinks": one baseline `suspense` entry no longer matches.

Both fail identically on origin/claude/design-joined-c (checked in a temporary worktree, now removed). Neither file is in my folders and I did not edit the baseline. The controller should fix or rebaseline that test on its side.

## Screens checked

Screenshots were viewed but not committed (kept in the session scratchpad). The preview server ran on E2E_PORT 4311 and was stopped afterwards.

No horizontal overflow (scrollWidth = clientWidth) on any page checked at 390 px. No page errors.

## Not done or unverified

- Clock: `/#/me/clock` is for employees; the HR demo user gets a manager-only message. The phone clock bar change is unverified.
- Demo connectors and directory sync: the switches are off, so only the "not on" pages were seen. The restyled controls (switch colours, sync selects) were not seen.
- dataimport "Batches" card: a dark top edge is visible on the guide block inside the card. It looks like the shared Guide's styling, not something I added, but I did not confirm it against the base.
- Not looked at: contracts phone, dedbasis phone, docgaps phone, docs phone, dataimport batch page and its totals block, devices Import tab.
- Arabic (RTL) was not checked on any page.
- Dark theme was not checked.
- E2E specs were not run (brief: only the unit tests and foreground checks).
- The `ui-conformance` failures above remain open.
