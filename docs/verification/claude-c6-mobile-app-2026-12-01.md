# Verification: claude/c6-mobile-app, 1 December 2026

## What was built

- Mobile app (`apps/mobile`, Expo, also runs on the web): redesigned home
  (initials header, clock-in card with the roster shift and a full-width
  button, 3 x 2 icon tiles, areas list, five-item bottom bar), clock-in
  screen, payslip detail with Hide amounts and numbered "Why this number"
  steps, payslips list, documents to sign, papers, leave balance panels,
  manager approvals with "Sign off" and "Decline".
- Icon set (`src/ui/Icon.tsx`, react-native-svg 15.16.0). `Glyph` removed.
- Roster shift added to the mock `TodayView`, read from demo-data
  `clockShift`.
- Six web screenshots in `docs/mobile/screens/` (JPEG, under 300 KB each).
- `docs/mobile/RELEASE.md` updated for the owner.

## Routes and switches

- Routes are unchanged (`src/app/nav.ts`). The bottom bar shows on Home only.
- No Setup switch. The mobile app is not part of `@payroll/web`, so the
  web demo story and its golden text are not touched.

## Tests

- `npx tsc --noEmit` (apps/mobile): passes.
- `npx vitest run` (apps/mobile): 17 files, 116 tests pass.
- `node scripts/smoke.mjs`: all four checks pass.
- `pnpm lines`: passes (max 80).
- `pnpm -r --if-present typecheck`: passes.
- `npx expo export --platform web`: passes.

## Web build proof (apps/web unaffected)

- `git diff b27cea3 cffa9465 -- apps/web packages`: empty.
- Clean clone at cffa9465, `pnpm install --frozen-lockfile --filter
  "@payroll/web..." && pnpm --filter @payroll/web build`: exit 0.
- `apps/web/dist`: 213 files, 14,919,417 bytes, same names (ignoring hash)
  and same sizes as the baseline clone at b27cea3. The list is in
  `docs/verification/c6-web-dist-files-2026-12-01.txt`.
- Remaining differences are the content hashes, and one build-time constant:
  `apps/web/vite.config.ts` sets `__BUILD_ID__` from `Date.now()`. A
  second build of the unchanged baseline also changes its hashes, so the
  build is not reproducible byte for byte; the web sources are unchanged.

## What is not verified

- No iOS simulator, Android emulator or real device was available.
- Face ID, fingerprint and notification prompts are untested on hardware.
- `eas build` has not been run.
- Arabic strings need a native review (`src/i18n/ar*.ts`).

## What remains (see RELEASE.md section 9)

- Leave day count now uses the web's rule (countDays in demo-data): weekends
  and public holidays are not counted, on the form and in the mock deduction.
  Tests in apps/mobile/src/core/leave-form.test.ts check the same figure as
  the web for a weekend span and a National Day span.
- Unused `approvals.approve*` keys to remove.
- Papers have no chevron (no detail screen). Sign documents have no date.
- Demo data repeats roles and some names are English in Arabic.
