# Time extras: built (30 Nov 2026)

Branch `claude/build-time-extras` (merge of five slices a to e).

## Built and routes
- Comp-off and Bradford: `#/compoff`, absence screens.
- Shifts: `#/time-off/shifts/patterns/...` (templates, plan, preview),
  shift change requests on `/me/shifts` and the open page.
- WFH agent: `#/wfh-agent/me`, `#/wfh-agent/people`.
- Devices: `#/devices`, `#/devices/import`, `#/devices/match`.
- Billing: `#/billing`, `#/billing/drafts`, project pages.
- Contract: `time-devices`, `routes-time-devices`; API route and migration
  `2091_device_punches.sql`; adapters in `@payroll/time-client/devices`.

## Tests
- e2e (desktop and phone): shift-rotation, shifts, punch-devices, wfh-agent,
  compoff-bradford, billing. Locator fixes: aria-labels on the change and
  plan selects; billing person locator.
- Unit: apps/web tests/unit, time-client (75), contract (206), api
  device-punches (6).

## Remaining
- API match does not yet write an attendance row (needs a migration of the
  `attendance.source` check and a decision on who owns the row).
- Phone and desktop runs are single runs; some shifts specs were flaky once
  under load (a 300 ms persistence race; waits added).

## Golden text
Regenerated (GOLDEN_WRITE=1) after the merge. Diff against the previous
golden: 0 lines removed; added 601 (hr) and 568 (gm), new pages and
billing hours only. Headline figures unchanged and present (933,730.94;
938,680.94; 908,430.94; 191,702.27).
