STATUS: NOT DONE: 3 of 5 failing tests are blocked by code outside my folders (shell/GroupTabs and ui/templates/FilterList); 2 are fixed and pass on desktop and phone.

Branch: claude/flowfix-w3 (base origin/claude/design-joined-c). Worker W3.
Build served on E2E_PORT 4190 from this checkout (`node scripts/e2e-shard.mjs serve`), rebuilt after the code changes.

## Results per failing test

| # | Test | What the restyle changed | What I put back (file) | Desktop now | Phone now |
|---|---|---|---|---|---|
| 1 | e2e/pos.spec.ts "pos: every page reads; hide amounts leaves no figure" | The runner read this as money showing. It is not: with Hide amounts on, no money figure is on any of the 12 POS pages (checked with `findMoney` on each page, desktop). The failure is a dead-click check on `#/pos`: the shell's hidden "More" measuring copy (`aria-hidden`, `visibility: hidden`) renders its tab as a `span` with `cursor: pointer`, so the check finds `span`, `span`, `svg`, `path`. | None. Cause is in `apps/web/src/shell/GroupTabs.tsx` and `GroupTabs.module.css` (not editable by me). Fix for the controller: in `GroupTabs.module.css` add `.measure, .measure * { cursor: default; }` (the `.moreTab` rule sets its own pointer, so the child rule must be explicit). | FAILS: blocked by shell | FAILS: same cause, same 4 elements (the phone run has no money check) |
| 2 | e2e/er-sick-misconduct.spec.ts "sick leave misconduct: raise, evidence, statement, finding, sign-off" | Each warnings `Block` was a `<section>` named by its title (`aria-label="Statement"`), so `getByLabel(/Statement/)` matched the section and the field. | `apps/web/src/warnings/Block.tsx`: the section has no accessible name; its kit heading names it. The textarea keeps its label. Commit 216079e9. | PASSES | Spec is desktop-only for this title (phone skipped by the spec) |
| 3 | e2e/privacy-removal.spec.ts:42 "removal-on-chain-anonymises" | On the phone, the FilterList segments ("Answered", "Open", ...) sit inside the Filter popover, which is closed, so the "Answered" button is not reachable. | None. Cause is `apps/web/src/ui/templates/FilterList.tsx` and `templates.module.css` (`.filterBtn` / `.filterSheet` hide the chips on phone). Controller decision needed: keep the segment chips in a visible row on phone (the old look did), or have the spec open the Filter sheet first. | PASSES | FAILS: blocked by ui/templates (locator.click timeout on "Answered") |
| 4 | e2e/verify-wp27.spec.ts:13 "letter-code-check-and-withdraw" | The FilterList row link now wraps only the first cell (person and kind), so no link is named by the letter code (the old whole-row link was). | `apps/web/src/people/verify/Codes.tsx` and `verify.module.css`: the code cell is a link to the same letter (44 px tall, underline on hover only). Commit 1100e944. | PASSES | PASSES |
| 5 | e2e/verify-wp27.spec.ts:39 "intake-lists-sample-and-takes-in-a-scan" | "Not filed yet" is a FilterList segment; on the phone it is only in the closed Filter popover. | None. Same cause as row 3: `apps/web/src/ui/templates/FilterList.tsx`. | PASSES | FAILS: `getByText("Not filed yet")` resolves only to the closed-sheet buttons (14 matches, none visible) |

## Privacy check (row 1)
Desktop, Hide amounts on, every POS page the spec lists (#/pos, till, sales, sale and shift and return records, shifts, returns, products, new product, setup): `findMoney` over body text, input values and aria-labels found no figure on any page. No change to money code was needed.

## Files changed (all in my folders)
- apps/web/src/warnings/Block.tsx
- apps/web/src/people/verify/Codes.tsx
- apps/web/src/people/verify/verify.module.css
- docs/verification/flowfix-W3.md (this file)

No spec, helper, golden, allow-list, baseline, unit test or wording was changed. No string added or removed.

## Blocked, outside my folders (for the controller)
1. apps/web/src/shell/GroupTabs.module.css: give the hidden measuring copy `cursor: default` (see row 1). Fixes item 1 on both projects if nothing else is on #/pos.
2. apps/web/src/ui/templates/FilterList.tsx and templates.module.css: on a phone the segment chips live only inside the closed Filter popover. Rows 3 and 5 need the chips visible on phone (a horizontal row like the old one), or the specs need to open the Filter sheet. Either is a template decision, so I did not make it.

## Tests and checks (real exit codes)
- `pnpm -r typecheck` > /tmp/w3-tc.log: exit 0
- `pnpm lines` (from repo root, runs scripts/check-line-length.mjs): exit 0, "line length ok (max 80)"
- `cd apps/web && pnpm exec vitest run tests/unit/warnings-render.test.tsx tests/unit/warnings-sick-raise.test.tsx tests/unit/warnings.test.ts tests/unit/warnings-sick-misconduct.test.ts tests/unit/verify-wp27.test.ts`: exit 0, 5 files, 70 tests passed
- e2e, each run alone with `--trace off --workers=1` and E2E_BASE_URL=http://localhost:4190:
  - er-sick-misconduct.spec.ts, whole file, desktop: exit 0 (1 passed); phone: exit 0 (1 skipped by the spec)
  - verify-wp27.spec.ts, whole file, desktop: exit 0 (2 passed); phone: exit 1 (intake test fails, row 5; letter test passes)
  - privacy-removal.spec.ts "removal-on-chain-anonymises": desktop exit 0; phone exit 1 (row 3)
  - pos.spec.ts "hide amounts leaves no figure": desktop exit 1; phone exit 1 (both row 1, shell cause)
- Not run: whole-shard runs, the link walk, golden, `pnpm e2e:shard verify` (no new spec was added).
- No e2e spec file was edited, so the phone-no-sideways and no-dead-clicks self-tests were not run; the pos dead-click failure above is the only one seen there.
