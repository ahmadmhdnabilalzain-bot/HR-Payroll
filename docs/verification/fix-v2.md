STATUS: DONE

# Fix v2 rules: hairline dividers (CSS only)

Branch: `claude/fix-v2-rules`, based on `origin/claude/design-joined-c`
(base commit `be662975`). Code commit: `2fec8beb`.

## Rules changed

Eleven `border-block-start` or `border-block-end` declarations in eight
CSS modules. Each old value was `2px solid var(--color-text)` (or
`var(--rule-w, 2px) solid var(--color-text)` in PeopleWorkspace). Each is
now `1px solid var(--color-divider-strong)`.

| File | Lines |
| --- | --- |
| `apps/web/src/ui/templates/templates.module.css` | 1853, 2366 |
| `apps/web/src/ui/Spine.module.css` | 25 |
| `apps/web/src/crm/crm-reports.module.css` | 70 |
| `apps/web/src/assets/assets.module.css` | 180 |
| `apps/web/src/nav/IndexSheet.module.css` | 16, 95, 198 |
| `apps/web/src/reports/builder/builder.module.css` | 197 |
| `apps/web/src/people/Payslip.module.css` | 226 |
| `apps/web/src/people/PeopleWorkspace.module.css` | 239 |

Not touched: every `outline:` rule (focus rings), and every
`border: 2px solid var(--color-text)` shorthand (selected items).
No markup, TSX, text, tests, baselines or golden files changed.

`git diff --stat`: 8 files changed, 11 insertions(+), 11 deletions(-).

## Checks (real exit codes)

| Check | Exit |
| --- | --- |
| `pnpm -r typecheck` | 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` (`line length ok (max 80)`) | 0 |
| `pnpm vitest run tests/unit/rtl-css.test.ts tests/unit/style-rules.test.ts tests/unit/tokens.test.ts tests/unit/ui-conformance.test.ts` (from `apps/web`) | 0 (4 files, 72 tests passed) |
| `E2E_PORT=4321 node scripts/e2e-shard.mjs serve` | 0 (answered HTTP 200) |
| `E2E_PORT=4321 node scripts/e2e-shard.mjs stop` | 0 (`server stopped`; later probe returned HTTP 000) |

The preview server ran on port 4321, not 4173.

## What I saw

Signed in as HR (`localStorage signedIn=hr`, then reload). Opened
`#/people` and `#/reports/builder` at 1440 x 900 and 390 x 844, at
device scale factor 1, and looked at each screenshot.

- No page errors in any of the four loads.
- No horizontal page scroll: `scrollWidth` equalled `clientWidth` (1440 and 390) on both pages.
- People at 1440: list, record card, tabs and actions laid out as before.
- Report builder at 1440: data-source, columns and group-by cards laid out as before.
- People at 390: list and bottom navigation fit; no clipped labels.
- Report builder at 390: header, data-source box and columns reflow as before.

Limit of this check: at 1x the screenshots do not let me judge the
1px-against-2px weight of the dividers by eye, and I did not crop or
zoom into the edited rules. The evidence that they changed is the diff
and the passing tests, not the screenshots. Screenshots were kept
outside the repository and are not committed.

## Not done

Nothing in scope. No pull request, no deploy.
