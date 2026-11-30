# Slice b checkpoint (2026-11-30)

Branch `claude/build-time-extras-shifts`. See `b-shifts-2026-11-30.md` for what is built.

## DONE
- Generator, templates, plan, ops, UI (Patterns tab, My shifts, Open shifts tab), change requests,
  item page via `shift-swap`, bell notes, `rot` i18n (en, ar), state fields (optional).
- Unit tests green: rotation, shift-change, shifts, kernel-registry, module-state, arabic-*, boundaries.
- `pnpm lines` ok, `tsc --noEmit` ok. Spec added to the `time` shard.

## REMAINING
1. Fix e2e `e2e/shift-rotation.spec.ts`: 6 of 7 fail on desktop (1 passes). Failures are locator
   timeouts: `getByLabel("Day", { exact: true })`, `"For"`, probably `"Template"`/`"Team"`/`"Name"` too.
   Likely cause: each `<label>` wraps a `<span>` plus the `<select>`, so the accessible name includes the
   option text and an exact match fails. Use non-exact or regex labels, or `page.locator("label",
   { hasText: "Day" }).locator("select")`. Check error-context.md in `apps/web/test-results/`.
2. Rerun desktop, then phone (`--project=phone`).
3. Commit the fixes.

## Exact next step
Edit the label locators in `apps/web/e2e/shift-rotation.spec.ts`, rebuild (`flock /tmp/heavy.lock pnpm
exec vite build` in apps/web), restart preview on port 4182 if needed, rerun.

## Test commands (from apps/web)
- `npx vitest run tests/unit/rotation.test.ts tests/unit/shift-change.test.ts tests/unit/shifts.test.ts`
- `E2E_BASE_URL=http://localhost:4182 flock /tmp/heavy.lock npx playwright test e2e/shift-rotation.spec.ts
  --workers=1 --trace off --project=desktop`

## Failing tests
The six e2e tests above. No unit failures. `e2e:shard verify` exits 1 for older reasons
(`waiting-count.spec.ts` unsharded).

## Decisions
- Optional state fields keep the start-state fixture hash unchanged.
- Change requests reuse item kind `shift-swap` (ids `shch-N`); no registry edits.
- Nobody signs off a request they made or one about their own day; those go to HR.
- Rotation writes ordinary tracked roster edits for unpublished future weeks only.
