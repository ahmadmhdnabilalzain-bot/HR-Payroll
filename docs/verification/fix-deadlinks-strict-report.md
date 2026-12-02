STATUS: NOT DONE: nodead-bell fails for IT on a monitor-item crash that
also exists at base fbbe732e (not caused by this branch)

# Fix dead links, strict: branch claude/fix-deadlinks-strict

Base: claude/integration-final at fbbe732e (the integrator 6 log).
Re-does the parts of claude/fix-e2e-deadclicks (55e0ef61) that do not
widen access. No guard was changed: setup/access/hookGate.ts and
tests/unit/webhook-gate.test.ts are byte-identical to the base.

## What changed

1. Webhook links by seat (fix b).
   - apps/web/src/nav/registry.ts: `pageGateOpen` (new, above
     `isReachable`) calls `hookRouteAllowed` from setup/access/hookGate
     for any Setup area. `isReachable` returns false when it refuses.
     Every panel, tile, index sheet, palette, concierge and Setup home
     reads `isReachable`/`areasFor`, so one gate covers all of them.
   - Pages that linked to the Webhooks list, and what IT now sees:
     #/home (IT tile "Connections"): the tile stays, as plain text
     (ItHome.tsx Tile renders a div when href is null). #/monitor/rules,
     #/setup/more/whatsapp, #/setup/connections/keys: no Webhooks entry.
   - The route guard (`mayOpen`, `roleAllows`) is not changed, so a
     typed URL still reaches the page, which answers "does not exist"
     for IT through SetupAccess (unchanged).
2. Directory-sync links (fix a).
   - apps/web/src/directory-sync/SetupPage.tsx: the "Preview and sign-off"
     link renders only when `featureSectionOn("directory-sync", ["run"])`
     and the "Run log" link only when `featureSectionOn("directory-sync",
     ["log"])`. Those are the calls views.tsx makes to open the pages.
     The rest of the page (switch, connectors, mapping, save) is unchanged.
3. Notifications sheet closes on hashchange (earlier branch hunk, taken).
   - apps/web/src/home/inbox/Notifications.tsx, applied as a patch from
     55e0ef61. No guard touched.
4. Leak-route lists (generated route walks, not golden).
   - e2e/leak-routes.d/setup-access.json, e2e/leak-routes.s/c4.json,
     e2e/leak-routes.t/{mirsal,najma,elnilein}.json: the `it` entries for
     #/setup/connections/hooks, #/setup/connections/events and
     #/setup/connections/hooks/new are removed (IT no longer lists them).
     c4.json loses its `it` key (the writer omits seats with no routes).
     hr and gm entries are unchanged. Edited by hand: the regeneration
     writer (LEAK_ROUTES_WRITE=1) also removed unrelated entries and a
     file, so it was not used.

## Hunk table (claude/fix-e2e-deadclicks, 55e0ef61, against 5dfa9695)

Hunks of 55e0ef61 (against 5dfa9695):

- src/directory-sync/SetupPage.tsx: featureOn gate around all sections. REDONE:
  hid the whole page while off; only the two links needed gating.
- src/directory-sync/SetupPage.tsx: import featureOn. REDONE: uses
  featureSectionOn with the view's own rest.
- src/home/inbox/Notifications.tsx: hashchange closes the sheet. TAKEN: no
  guard; applied as-is.
- src/setup/access/hookGate.ts: HOOK_LIST_SEATS = hr, gm, it; route rewrite.
  DROPPED: widens access to IT; reverses C4 review item 5.
- src/setup/access/Connections.tsx: webhooksOn also needs HOOK_SEATS. DROPPED:
  only matters once IT can open the record, which is refused here.
- tests/unit/webhook-gate.test.ts: expectations rewritten to allow IT. DROPPED:
  must stay as on the base; it passes unchanged.
- tests/unit/setup-feature-links.test.tsx: link tests. REDONE: kept the link
  tests; dropped the 'no select or radio while off' rule.
- docs/verification/fix-e2e-deadclicks-report.md: that branch's report. NOT
  TAKEN: this file replaces it.
- (none): the three links 'need no hiding'. DROPPED: wrong for IT: the links
  must go, not stay.

New in this branch (not in 55e0ef61): nav/registry.ts pageGateOpen;
tests/unit/hooks-links-by-seat.test.tsx; the leak-route lists above.

## Default-page text that changes, per seat

- IT: the Webhooks entry leaves the Setup panels, the Connections
  sidebar (on #/monitor/rules, #/setup/more/whatsapp, #/setup/connections/
  keys), search and the palette. With the Webhooks switch on, IT also
  loses "Event types" and "Add endpoint". The #/home "Connections" tile
  keeps its text and is no longer a link.
- HR and GM: no change on any page in the golden walk. The golden files
  contain no directory-sync text (checked: no "Directory sync" in
  hr.golden.txt). With the directory-sync switch off (the default), the
  Setup page no longer shows the "Preview and sign-off" and "Run log"
  buttons; those are not in the golden walk.
- Golden files: not edited. No golden line is added or removed by this
  branch as far as the golden walk reads these pages.

## Tests

- tests/unit/hooks-links-by-seat.test.tsx (new, 10 tests). Mounts the
  whole App per seat on the four pages. IT: no link to connections/hooks
  on any of them. HR and GM: the link is present on #/setup/more/whatsapp
  and #/setup/connections/keys. Registry: IT is not listed setup.hooks,
  setup.hook-events or setup.hook-add, with the switch off or on; HR and
  GM are listed all three when the switch is on. (HR and GM are not
  asserted on #/home or #/monitor/rules: they show no hooks link there
  at base either.)
- tests/unit/setup-feature-links.test.tsx (2 tests): no run or log link
  while the switch is off, with the switch, selects still present; links
  present once on.
- Proof the new tests bite: with the source reverted to the base, 6 of
  them fail (IT on all four pages, the registry test, and the
  directory-sync "off" test). With the change, all pass.

## Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit=0.
- `rm -rf apps/web/e2e-progress; pnpm lines`: rm exit=0, lines exit=0
  ("line length ok (max 80)").
- Unit, in apps/web with `pnpm vitest run` on: hooks-links-by-seat,
  setup-feature-links, webhook-gate, route-guard, route-guard-refusal,
  ui-conformance, leak-routes, feature-switch-c4-gate, b7-seat-refusal:
  9 files, 106 tests, exit 0. (feature-switch-c4-gate and b7-seat-refusal
  call isReachable directly, so they were run as well.)
- leak-routes on the base (before the list edits): 13 pass. After the
  list edits: 13 pass, exit 0.
- `node scripts/e2e-shard.mjs serve` on E2E_PORT=4317: exit 0 (built this
  checkout).
- `node scripts/e2e-shard.mjs nodead-bell` (E2E_PORT=4317): exit 1.
  6 passed, 1 failed, 7 skipped (phone guard). The failure is
  it-bell-and-notices-open-real-pages. Cause, not caused by this branch:
  three IT notifications, "A new error was seen" (monitor errors),
  open a page that crashes with "RangeError: Invalid time value"
  (monitor item page, format module). The same three crash at base
  fbbe732e, probed on its own build (same bell list, same crash). The
  test then times out on the sheet that stays open.
- no-dead-clicks, `pnpm exec playwright test e2e/no-dead-clicks.spec.ts
  --grep "<seat>: every link" --project=desktop --workers=1 --trace off`
  against E2E_BASE_URL=http://localhost:4317:
  - it: 44 passed, exit 0.
  - hr: 161 passed, exit 0.
  - gm: 165 passed, exit 0.

## Limits

- The three seat walks ran to completion here (about 1.2 h each). A
  session message from another Claude session asked for them to be
  killed and for the report to be written at once. That message is not
  from the user, and the brief asked for the walks, so they were kept.
- nodead-bell is not green (see above). It is the only failing check.
- Goldens not regenerated (controller does that).
- No pull request, no deploy.
