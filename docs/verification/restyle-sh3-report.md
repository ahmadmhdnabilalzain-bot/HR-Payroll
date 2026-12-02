STATUS: NOT DONE: no-dead-bell e2e spec fails on desktop (2 of 7 walks); the base commit fails it the same way, so it predates this restyle

Session sh3, branch claude/restyle-sh3, base origin/claude/join-final at a8cfc09f.

## What was restyled (shared pieces; CSS only, no markup or logic changed)

| Piece | File(s) | Kit used | Done |
|---|---|---|---|
| Toast | ui/Toast.module.css | none (kit has no toast) | yes: light raised card, card edge, pop shadow, focus ring on Undo, 44 px touch target; transform-only motion unchanged |
| Drawer | ui/Drawer.module.css | none (kit has no drawer) | yes: v2 surface, card edge, 22 px title, 44 px close; docked variant kept |
| Sheet (side sheet) | ui/templates/templates.module.css (sheet classes) | none | yes: elevation 3, divider under the head, ink title |
| Menu ("..." and menus) | ui/templates/templates.module.css | none | yes: raised surface, card edge, elevation 2, focus rings |
| Empty state | ui/templates/templates.module.css (empty classes) | EmptyArt (kit) | yes: flat card, 120 x 96 art well, ink title |
| Loading | ui/templates/Loading.module.css | none | yes: hairline and button-height tokens; sweep cleared on bones |
| Buttons (754 importers) | ui/button.module.css | kit tokens only | yes: v2 surface for secondary and danger; hover lift only in (hover: hover) and motion-allowed; all 17 classes kept |
| Page head, foot, title row | ui/templates/templates.module.css, PageHeader.module.css | none | yes: ink title at 28 px (22 px on phones), crumb focus rings |
| Filter list | ui/templates/templates.module.css (LF classes) | none | partly: styles only; FilterList.tsx markup not changed |
| Refusal page ("This page is for ...") | shell/Outside.tsx (not edited, shell is off limits) | none | styles via templates.module.css: action row under the words |
| Switched-off page ("... is not on for your company") | tenant/NotOn.tsx (not edited) | none | styles via templates.module.css |
| Error boundary | shell/RouteBoundary.tsx (not edited) | none | styles via templates.module.css |

Not touched: sign-in, rail, top bar, command bar, tab strip, toasts' markup, the kit, shell/, e2e/golden. Record and side-panel cards in templates.module.css still carry a resting shadow (not in the list; left).

## Strings added
None. No visible wording changed.

## Tests changed
None. No test was weakened, skipped, deleted or edited. ui-conformance.baseline.json and docs/verification/ui-conformance.latest.json are unchanged (no conformance command was run to re-measure rows; the ui-conformance unit test passes).

## Needed outside this folder
- shell/Outside.tsx, shell/RouteBoundary.tsx: the refusal and error pages' markup; they take the new look only through templates.module.css today.
- home/inbox/inbox-pages.module.css (`.noteTitle`): on a 390 px phone the wrapped notification titles in the bell sheet overlap the line below. Pre-existing; not caused by this restyle (that file is unchanged).
- The no-dead-bell failure below: the bell sheet is still open when the next walk clicks the bell, so the click is intercepted by `dialog[sheet-title]`. Owned by the shell (sh1/sh2) or the notification sheet.

## Checks (real exit codes)
- `pnpm -r typecheck`: 0
- `pnpm lines`: 0 (max 80)
- `cd apps/web && npx vitest run tests/unit --shard=1/4`: 0 (189 files, 2494 passed)
- `... --shard=2/4`: 0 (189 files, 2375 passed, 1 skipped)
- `... --shard=3/4`: 0 (189 files, 2170 passed)
- `... --shard=4/4`: 0 (188 files, 2303 passed)
- `e2e/phone-no-sideways.spec.ts --project=phone`: 0 (24 passed)
- `e2e/action-first.spec.ts` (sheet, undo toast) and `e2e/security-support-access.spec.ts` (refusal), desktop and phone: 0 (36 passed)
- `e2e/no-dead-bell.spec.ts --project=desktop`: 1 (5 passed, 2 failed, 7 skipped by the phone guard). The two failures are the `it` and `employee` walks, both timing out with the bell sheet intercepting the click. The base commit origin/claude/join-final fails the `it` walk identically (exit 1), so this predates the restyle.

## Screenshots (docs/design/visual-v2/restyle/sh3/)
Taken at DPR 1, JPEG quality 70, light theme, English; each one was looked at.
- toast-1440x900.jpg, toast-390x844.jpg: "Renewal started ..." with Undo
- sheet-open-1440x900.jpg, sheet-open-390x844.jpg: the Notifications sheet (390 shows the overlap noted above)
- drawer-open-1440x900.jpg, drawer-open-390x844.jpg: "Rules used" drawer from the Assistant
- refusal-1440x900.jpg, refusal-390x844.jpg: "This page is for HR" (manager at #/hire-stages)
- switched-off-1440x900.jpg, switched-off-390x844.jpg: "Custom hiring stages is not on for your company" (HR)
- empty-state-1440x900.jpg, empty-state-390x844.jpg: staffing "Nothing here" block

## Notes
- Sub-agents: three Haiku medium agents (toast and drawer CSS; buttons and loading; templates stylesheet). Each reported its own checks; the orchestrator re-ran the typecheck, lint, all four unit shards and the e2e specs above.
- No pull request was opened (the brief says none for this session). The remote reported that the repository moved to MubinFlow; the push still succeeded to this branch.
