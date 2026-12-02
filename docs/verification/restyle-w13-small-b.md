STATUS: DONE

Branch: claude/restyle-w13-small-b. Base: a8cfc09f (claude/restyle-w13 and claude/join-final both at this commit when checked; no merge needed).

| Screen (address) | File | Kit template and components | Done |
|---|---|---|---|
| #/dedbasis | apps/web/src/dedbasis/Page.tsx | PageHead (shared head), Card (container) per deduction type and for the run list, SectionHeader, StatTile flat for the two totals, Empty compact (shared) | yes |
| #/attpay | apps/web/src/attpay/Page.tsx | PageHead, Card (container) per policy and for the run list, SectionHeader, StatTile flat for the totals | yes |
| #/gratacc | apps/web/src/gratacc/Report.tsx, Posting.tsx | ReportPage with `framed` (figure as StatTile, table in a kit Card), SectionHeader and StatTile flat in the posting panel | yes |
| #/runkey | apps/web/src/runkey/Page.tsx | PageHead, three Card (container) blocks, SectionHeader | yes |

Strings added: none. No visible wording changed.

Tests changed: none existing. Added apps/web/tests/unit/gratacc-render.test.tsx (3 tests: framed render, Hide amounts masks the table, IT sees no pay figures). Existing unit tests passed unchanged.

Outside my folders (not edited):
- ui/templates Empty has a resting shadow (`box-shadow: var(--elev-1)` on .emptyState). I override it inside my own screens only (`.listCard [data-compact]`, `.card [data-compact]`); the shared template should drop the resting shadow.
- ui/kit does not export EmptyArt or an Empty state from index.ts; the pages keep the shared Empty template.
- attpay "No one listed" line stays a bare muted paragraph (converting to Empty would add visible text).

Checks (exit codes):
- pnpm -r typecheck: 0 (last run after all four folders)
- pnpm lines: 0
- vitest dedbasis + dedbasis-render: 0 (17 passed)
- vitest attpay + attpay-render: 0 (15 passed)
- vitest gratacc + gratacc-render: 0 (15 passed)
- vitest runkey + runkey-hook: 0 (11 passed; with gratacc/dedbasis 36 passed)
- vitest rtl-css, tokens, ui-conformance, kit-container, kit-informational: 0 (86 passed)
- ui-conformance on the four screens: 0. Measured values match the committed latest.json rows, so no conformance rows were changed.
- e2e (preview server on E2E_PORT 4631): deduction-basis and attendance-pay desktop 6/6 passed; phone (deduction-basis, attendance-pay, phone-no-sideways) 29 passed, 1 skipped.
- e2e payroll-depth-b, repeat-safe-run, no-dead-clicks desktop: STILL RUNNING when this report was written; no result yet. no-dead-clicks showed 17 passing rows before the hand-off. Not claimed as passed.

Screenshots (docs/design/visual-v2/restyle/w13/): dedbasis-1440x900.jpg (76 KB), dedbasis-390x844.jpg (40 KB), attpay-1440x900.jpg (83 KB), attpay-390x844.jpg (39 KB), gratacc-1440x900.jpg (83 KB), gratacc-390x844.jpg (32 KB), runkey-1440x900.jpg (72 KB), runkey-390x844.jpg (37 KB). All viewed.

Commits:
- a8029040 w13 dedbasis: restyle to Visual v2
- 42da636d w13 attpay: restyle to Visual v2
- 9b646bc0 w13 gratacc: restyle to Visual v2
- 31eeee8b w13 runkey: restyle to Visual v2

Money: every figure still goes through Money and the existing masking helper. No logic, guards, audit lines or permissions changed.
