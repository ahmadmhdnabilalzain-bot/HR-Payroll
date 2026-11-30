# MubinFlow mobile app (apps/mobile)

An Expo app (React Native) that runs on iOS, Android and the web. It
uses a mock client with fictional data. See `RELEASE.md` for the store
steps.

## Layout

- `src/core`: pure logic with no UI and no real clock. Easy to test.
- `src/core/mock`: the mock client and fictional demo data.
- `src/ui`: shared building blocks (buttons, lists, sheets).
- `src/screens`: one folder or file per screen.
- `src/app`: the root `App` component. It takes a `clock` prop.
- `src/platform`: code that touches the device, such as the system
  clock. Only this folder and `index.tsx` read the real time.
- `assets`: icons and splash images (placeholders for now).

## Run

From the repository root:

- `pnpm --filter @payroll/mobile web` starts the web version.
- `pnpm --filter @payroll/mobile test` runs unit tests and smoke test.
- `pnpm --filter @payroll/mobile typecheck` checks the types.

## From mock to real

The screens call a client interface in `src/core/api.ts`. Today the mock
client in `src/core/mock` answers from demo data. Later, a client that
calls `packages/api` replaces it behind the same interface. Screens and
tests should not need to change.
