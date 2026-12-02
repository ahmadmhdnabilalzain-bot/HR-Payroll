STATUS: DONE

# fix-v: heavy 2 px text-colour rules replaced with hairlines

Branch: claude/fix-v-rules (base origin/claude/design-joined-c, 303a81bb)
Scope: CSS only. No text, markup, TSX, test, baseline or golden file changed.

## Rules changed

| File | Selector | Before | After |
| --- | --- | --- | --- |
| apps/web/src/payrun/PayRun.module.css | `.group` (line 1458) | `border-block-start: var(--rule-w, 2px) solid var(--color-text);` | `border-block-start: 1px solid var(--color-divider);` |
| apps/web/src/payrun/Sign.module.css | `.block` (line 25) | `border-block-start: var(--rule-w, 2px) solid var(--color-text);` | `border-block-start: 1px solid var(--color-divider-strong);` |
| apps/web/src/payrun/Sign.module.css | `.total` (line 80) | `border-block-start: var(--rule-w, 2px) solid var(--color-text);` | `border-block-start: 1px solid var(--color-divider-strong);` |
| apps/web/src/payrun/Sign.module.css | `.side` (line 198) | `border-block-start: var(--rule-w, 2px) solid var(--color-text);` | `border-block-start: 1px solid var(--color-divider-strong);` |
| apps/web/src/ui/templates/PaperDesk.module.css | `.stamp` (line 52) | `border: var(--rule-w, 2px) solid var(--color-text);` | `border: 1px solid var(--color-divider-strong);` |

Choice of token: `divider-strong` where the rule separates a totals row, a
card-like panel, a section or a boxed stamp; `divider` for a list group
(list items use the plain divider, as in home/Self.module.css and
ui/EverydayTiles.module.css).

## Route note

The brief names `#/payrun`. In this build that address renders "This page
does not exist". PayRun is routed at `#/pay-run` (the e2e specs use the same
address), so the screenshots use that route.

## Screenshots (not committed)

Taken from a local preview server on port 4180 (signed in with
`localStorage.setItem('signedIn','hr')`, then reloaded at `#/pay-run`).

- 1440 x 900: review step "Review October pay" renders. The "People who
  cannot be paid in the file (2)" card, the step tracker and the four stat
  tiles all draw correctly. Net pay 933,730.94, gross pay 938,680.94,
  deductions 4,950.00, 31 people paid, "2 stop pay" are as expected.
- 390 x 844: same page, reflowed to one column with the bottom tab bar. No
  sideways overflow (scrollWidth minus clientWidth = 0 px) and no page errors.

Not visually verified: the `.block`, `.total` and `.side` rules sit on the
sign-off step and the `.stamp` on the sign-off stamp. The `#/pay-run` review
screen does not show them, so they were not checked on screen. They are
checked only by the unit tests below.

## Checks (real exit codes)

| Command | Exit |
| --- | --- |
| `pnpm install --frozen-lockfile` | 0 |
| `E2E_PORT=4180 node scripts/e2e-shard.mjs serve` | 0 (server answered 200) |
| `pnpm -r typecheck` | 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` | 0 ("line length ok (max 80)") |
| `apps/web: npx vitest run tests/unit/rtl-css.test.ts tests/unit/style-rules.test.ts tests/unit/tokens.test.ts tests/unit/ui-conformance.test.ts` | 0 (4 files, 72 tests passed) |
| `E2E_PORT=4180 node scripts/e2e-shard.mjs stop` | 0 (port closed) |

## Not done

- No e2e spec was run. This change is CSS only; the checks above are the
  ones the brief asked for.
- The brief said to read docs/briefs/WORKER-RULES.md and RESTYLE.md on this
  branch. Neither file is on origin/claude/design-joined-c. The rules were
  read from the checkout the session started in, before switching branch.
