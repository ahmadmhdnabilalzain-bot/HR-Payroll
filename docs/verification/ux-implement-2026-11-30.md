# UX implement, 30 November 2026

Branch `claude/ux-implement`, from `claude/integration-wave8`.
Source: `docs/ux-review/fable-ux-review-2026-11-30.md` and
`docs/ux-review/findings/*.md`.

## Batches

1. Shared components: `ui/Card.tsx` (Card, Tile, Tiles),
   `ui/DataTable.tsx`, `ui/PageFrame.tsx`; unit tests in
   `tests/unit/ui-shared.test.tsx`. `PageHeader`, `Empty`,
   `RecordTabs`, `Paper`, `ChartKit`, `Status`, `Segmented` already
   existed and are reused, not duplicated.

## Decisions taken

- Navigation, the rail, search, the command palette and group tabs
  belong to `claude/qa-crm`: every NAV-* finding and quick wins 2 to
  5 and 33 are left alone.
- Area work ran as seven parallel worktrees (finance, purchase, crm,
  hiring, hrpay, insights, motion) and was merged here by the
  integrator session; each area writes its own
  `ux-implement-<area>-2026-11-30.md`.
- No e2e or golden files were changed; golden regeneration is left to
  the integrator.
