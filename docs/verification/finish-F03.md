STATUS: DONE

# Finish F03: recruiting (branch claude/finish-f03)

Base: origin/claude/design-joined-c (checked out with `git checkout -B`,
`pnpm install --frozen-lockfile` ran clean).

## Folder table

Folder: `apps/web/src/recruiting` (one folder, with sub-folders `ats/`,
`cv/`, `rank/`, `panels/`).

| Folder | Class before | Class after | Pages looked at | Still old, and why |
| --- | --- | --- | --- | --- |
| recruiting | MIXED (11 CSS files held `var(--color-surface)`) | NEW (0 CSS files flagged) | Hub `#/people/recruiting`; Pipeline board `/board`; Offers `/offers`; Interviews `/interviews`; Pool and alumni match `/pool-match`; Referrals `/referrals`; candidate panel `#/item/rec-candidate/cand-013`; requisition panel `#/item/rec-requisition/req-002`. Each at 1440 x 900 and 390 x 844. | Nothing the script flags. See the notes below. |

Commits, one per sub-folder or group:

- `69a8711b` panels (`panels/*.module.css`, 9 files): field and slot
  backgrounds moved from `--color-surface` to `--color-surface-2`.
- `5b44171b` root styles (`recruiting.module.css`, `Pool.module.css`):
  the same token change.

`ats/`, `cv/` and `rank/` have no CSS file and no change.

## Notes

- The measure only flagged `background: var(--color-surface)` on form
  fields and slot buttons. There was no private card box in any
  stylesheet, so no kit `Card` replacement was needed. The fields and
  slots now use the inset token, which is the kit's role for inset
  surfaces. The kit has no input component, so this is the only option
  within the rules. Text, markup and behaviour are unchanged.
- Looked at on screen: no sideways scroll at 390 px on any page checked
  (`hscroll=0`), and the candidate and requisition panels read correctly
  at both widths.
- Out of scope, not edited: in the offers and interviews tables, the
  avatar sits directly against the candidate name with no gap (for
  example "LB Layla Barakat"). The gap comes from the shared list
  template, `apps/web/src/ui/templates/FilterList.tsx` and
  `templates.module.css` (`.list[data-avatar="true"] .cellMain`). That
  is a shared piece, so it is listed here for the owner of `ui/templates`.
- Strings, routes, switches and audit lines: no change. Only CSS
  declarations changed (`git diff origin/claude/design-joined-c --stat`:
  11 files, 12 insertions, 12 deletions, all in `.module.css` files).
- Unit tests were not changed, skipped or added. No goldens, baselines
  or allow-lists were touched. No screenshots were committed.

## Check exit codes (all in the foreground)

| Check | Command | Exit |
| --- | --- | --- |
| Typecheck (after panels commit) | `pnpm -r typecheck` | 0 |
| Line length (after panels commit) | `pnpm lines` | 0 |
| Typecheck (final) | `pnpm -r typecheck` | 0 |
| Line length (final) | `pnpm lines` | 0 |
| Unit batch 1, 18 files, 394 tests | `npx vitest run` on recruiting-named files and CSS gate files (`style-rules`, `tokens`, `type-scale`, `rtl-css`, `density`) | 0 |
| Unit batch 2, 26 files, 515 tests (final) | `npx vitest run` on all recruiting-related files, including `boundaries`, `kernel-registry`, `leak-routes`, `jobboards`, `internaljobs`, `hireplus-switch`, `talentx-switch` | 0 |
| Preview server | `node scripts/e2e-shard.mjs serve` | 0 |
| Preview server stop | `node scripts/e2e-shard.mjs stop` | 0 |

The e2e specs and the golden shard were not part of this brief and were
not run.

## Screenshots

Taken with Playwright, kept outside the repository (not committed) in
the session scratchpad. They were checked by eye.
