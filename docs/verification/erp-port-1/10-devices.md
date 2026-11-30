# Item 10: device protocol and grouping

## Ported
- `import/erp/server/devices/protocol.ts` -> `packages/engine/src/devicewire/`
  `time.ts`, `parse.ts` (punch batch), `enrol.ts` (enrolment lines),
  `commands.ts` (command results, info, queue reply, upload ack, time
  reply, log request, secret compare, key from query).
- `import/erp/server/devices/grouping.ts` -> `devicewire/grouping.ts`
  (shifts, double taps, direction, code matching, online and alert).
- Tests: `tests/devicewire-protocol.test.ts` (30) and
  `tests/devicewire-grouping.test.ts` (21): 51 passing, ERP scenarios
  one to one plus pack, offset and message-parity tests.
- Wording: `messages.ts` (EN), `messages.ar.ts` (AR, needs native review).

## Changes from the ERP
- No vendor, brand or protocol name anywhere; the format is "the
  generic punch-push line format". PIN becomes `code`, ATTLOG status
  and verify become `statusCode` and `verifyCode`.
- Times are epoch seconds with an explicit offset (minutes); no `Date`,
  no clock. The fixed UAE offset in grouping is now a parameter.
- Reject reasons are stable codes plus params, not English.
- Skipped as device-specific and identifying: the option-block
  handshake (stamps, delays, transfer flags), the packed device time
  encoding and the set-time command, endpoint paths.

## Rule pack
`rules/devicewire-pack.ts`, id `devicewire`, all `convention` (source
ENGINE_CONVENTION): code length 24, minimum year 2000, future tolerance
10 min, rejected kept 20, admin and biometric tag words, shift window
16 h, exit window 20 h, double tap 60 s, online 5 min, alert 30 min,
work hours 6 to 20, quiet weekday 0 (Sunday). `params.ts` loads and
range-checks; an unsourced value needs an explicit override.

## Wiring
`apps/web/src/devices/push-feed.ts` (new): `pushAdapter()` is a
`DeviceAdapter` for the existing Import and Match flow, plus
`feedAdapters` / `feedAdapterById`. `Import.tsx` has a small edit (list
and lookup through those helpers). `PUSH_FEED_ENABLED = false`, so
today's adapters, screens and numbers are unchanged. Test:
`apps/web/tests/unit/devices-push.test.ts` (5); existing
`devices.test.ts` still passes (10).

## For the controller
- Engine area name: `devicewire` (subpath `@payroll/engine/devicewire`).
- No new module id, nav area, state slice or audit action.
- Not done: the flag is a constant, not yet a company device setting
  (a state field would touch the module-state test); no Register
  option or Arabic label for the adapter; `formatName` shows the id.
- No new dependencies.
