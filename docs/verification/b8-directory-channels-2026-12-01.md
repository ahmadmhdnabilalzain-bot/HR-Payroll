# B8 directory sync, chat and messaging notices, signature providers
Branch: claude/b8-directory-channels · 1 December 2026
Status: built, typechecked, unit-tested. Not e2e-tested. Not on the golden walk.

## What was built

### 1. Directory sync (P1), module `directory-sync`
- Engine: `packages/engine/src/directory/` (types, mapping, planner,
  connectors, index). Two Demo connectors, labelled exactly
  'Directory A (Demo connector)' and 'Directory B (Demo connector)'.
- Web: `apps/web/src/directory-sync/`.
- Routes: `#/directory-sync/setup` (switch, mapping and conflict rules),
  `/run` (preview, IT sign-off, apply, dry run), `/log` (append-only).
- Nav: `setup.directory-sync`, `setup.directory-sync-run`,
  `setup.directory-sync-log`.
- Switch: `dirLog` setting, OFF by default.
- Preview: create, update, disable, conflicts and flags. Leavers produce
  a proposed disable only. Nothing is deleted; there is no delete path.
- Flags: a directory account disabled while HR shows the person active is
  flagged to HR through the inbox and To-do rows.
- Preview rows carry identity fields only (unit-tested: no money field).

### 2. Chat and messaging notices, module `notice-channels`
- Engine: `packages/engine/src/notices/` (channels, address, body guard,
  quiet hours, routing, sign-off reply, opt-in, prepare).
- Four Demo connectors: 'Chat tool A', 'Chat tool B',
  'Messaging app (Demo connector)', 'SMS (Demo connector)'.
- Routes: `#/notice-channels` (own opt-in), `/setup`, `/log`.
- Switch: `notice-channels`, OFF by default.
- Per-person opt-in with confirmation (HR cannot switch it on for someone).
- Routing table per notice kind; quiet hours (company and person, held
  until the window ends, released by a status read).
- Body guard rejects separators, decimals, currency words and amount
  parameters (unit-tested). The payslip notice carries a protected link
  only.
- Sign-off request answered by reply 1 (sign off) or 2 (decline), through
  the same chain rule (`whyNotSign`) and leave-advance reducer as on-screen
  sign-off, with the same audit line.

### 3. Digital signature providers, module `esign-provider`
- Engine: `packages/engine/src/esign-provider/` (port types, fallback,
  certificate record, Demo provider). Provider label 'Demo signature
  provider'.
- Web: `apps/web/src/esign-provider/`.
- Routes: `#/esign-provider/setup` (registry and switch), `/send`,
  `/status`, `/status/<docId>` (signed file, certificate record, history).
- Switch: a setting entry in the module's own log, OFF by default.
- Built-in signing stays the default and the fallback (pure `routeFor`,
  unit-tested).

## Registration
- `packages/engine/src/index.ts`: added exports for `./directory/index`,
  `./esign-provider`, `./notices`.
- The `addDays` helper in notices was renamed `shiftDays` to avoid a clash
  with the engine's existing export.
- i18n: `en` and `ar` namespace files `directorySync`, `esignProvider`,
  `noticeChannels`, each with its catalogue augmentation.

## Tests run (final tree)
- `pnpm lines`: line length ok (max 80).
- `pnpm -r typecheck`: passes.
- Engine, new tests (`directory-sync`, `esign-provider`,
  `notices-channels`): 65 passed.
- Full web unit suite (591 files): 590 passed. One failed:
  `ui-conformance.test.ts > the audit covers every routed screen`. The
  committed `docs/verification/ui-conformance.latest.json` has no rows for
  the nine new routes. The audit was run for those routes only, into a
  scratch file: 9 of 9 conform after the log page's off state gained its
  page header. The full audit (`pnpm ui:conformance --json
  docs/verification/ui-conformance.latest.json`) must be re-run by the
  controller; I did not overwrite the committed file with a partial run.
- Kernel registry, setup home, leak routes (three tenant route lists
  regenerated with `LEAK_ROUTES_WRITE=1`), module wiring map, Arabic parity,
  tenant word rules, boundaries and the Arabic review-flag test: passing.

## Not done / caveats
- No e2e spec was written and no e2e shard was run.
- The ui-conformance ratchet is red until the full audit is re-run (above). The golden walk was not
  run, so no golden line was added or changed by this branch.
- New Setup entries add visible text to Setup pages; the controller must
  check the golden walk before merge.
- Directory sync: IT can sign off and apply, so IT is not read-only on Run
  and Log. Per-row exclusion by IT is not built. The HR people record has no
  banner; flags reach the inbox and To-do rows. The mapping sits on the
  Setup page, not a separate page.
- Chat and SMS: replies are entered by HR on the log page; there is no
  inbound webhook. Sign-off covers leave advances only. The wire line is
  computed but not shown.
- Signature providers: the fingerprint is a fixed fixture, not a hash. The
  'unavailable' fallback exists but the demo never reports it. Signers come
  from the esign documents, not `setup/signing`. No link was added from the
  existing document view.
- Arabic text in all three modules was written by Claude and needs a native
  speaker's review (marked in the files).
- No real service is called anywhere; every connector and provider is a
  labelled Demo connector.
