STATUS: NOT DONE: no-dead-clicks did not finish (timeout, 8 shard failures not traced) and the geofence review on-state was not captured

Branch claude/restyle-r4b, base a8cfc09f. Folders: apps/web/src/locationtrail (done, commit 27f68cb8), apps/web/src/clock WorkSites.tsx, GeofenceReview.tsx, GeoGate.tsx (done, commit 0715de56).

| Screen (page address) | File | Kit template / components used | Done |
|---|---|---|---|
| #/trail/setup | locationtrail/Setup.tsx | PageHead; Card (container); SectionHeader; StatusChip; StatTile flat | yes |
| #/trail/people | locationtrail/People.tsx | FilterList inside Card pad sm | yes |
| #/trail/person/<id> | locationtrail/People.tsx (Person) + Parts.tsx | PageHead; TrailList (Card, SectionHeader, StatTile flat, Timeline) | yes |
| #/trail/consent | locationtrail/Consent.tsx | Card (container); SectionHeader; StatusChip; list of flat Cards | yes |
| #/trail/me | locationtrail/Mine.tsx | Indicator (Card tinted, StatusChip); Card (container) | yes |
| Privacy note (on setup, consent, me) | locationtrail/Parts.tsx | Card informational; SectionHeader | yes |
| #/time-off/work-sites | clock/WorkSites.tsx | Card; SectionHeader; StatusChip; IconChip; Card informational | yes |
| #/time-off/geofence-review | clock/GeofenceReview.tsx | Card container; shared Button | yes |
| GeoGate | clock/GeoGate.tsx | none (no markup; NotOn page) | nothing to restyle |
| TrailView, module.ui.tsx | locationtrail | none (routing only) | nothing to restyle |

Strings added: none. Changed visible text: none.

Tests changed: none. Unit tests pass unchanged.

Needed outside my folders:
- clock.module.css: WorkSites and GeofenceReview use its page, stack, row, field and muted classes for layout and the select. They are not owned by this folder, so I left them. Its classes are the only spacing source for those pages.
- ui-conformance rows: not updated; I did not run pnpm ui:conformance. The trail routes have no row in docs/verification/ui-conformance.latest.json.

Exit codes:
- pnpm -r typecheck: 0
- pnpm lines: 0
- vitest (10 files, 220 tests, owned folders): 0
- e2e location-trail.spec.ts desktop: 3 of 3 passed; phone: 3 of 3 passed
- e2e clock-geofence.spec.ts desktop: 1 passed, 4 failed; phone: 1 passed, 4 failed. Failures: switch-off story (text "Provisional wording" is not in src), 180 m refusal (geo-refuse testid is in clock module/FeatureRow), reason rule and register filter ("Rule for" select, also outside my files). Not yet proven to fail on the base commit by running it there; the missing strings suggest they do.
- e2e phone-no-sideways.spec.ts phone: 0 (24 passed)
- e2e no-dead-clicks.spec.ts desktop: incomplete. Self-tests passed. The full run hit the timeout (exit 124) at about 180 of the shards. Shard failures seen: dedbasis/dimport/directory-sync/doc/docgaps/docread/einvoice (HR and GM), intel, leaveadv/loanask/mailmerge/me, parttime/payables/payelements, people 1/2 and 2/2. None of the failure details were captured in the log, and I did not check whether any touch a trail or sites route. The owned-page shards were not confirmed to have run.

Ports: first e2e runs used BASE_URL, which the config ignores, so Playwright started its own preview on 4173. That server was stopped. Later runs used E2E_BASE_URL=http://localhost:4311.

Screenshots (1440x900 and 390x844, JPEG 70) in docs/design/visual-v2/restyle/r4b/:
- trail-setup-desk.jpg, trail-setup-phone.jpg
- trail-people-desk.jpg, trail-people-phone.jpg
- trail-consent-desk.jpg, trail-consent-phone.jpg
- trail-me-desk.jpg, trail-me-phone.jpg
- work-sites-desk.jpg, work-sites-phone.jpg
- geofence-review-desk.jpg, geofence-review-phone.jpg: these show the gate ("not on for your company"), not the restyled review list. The switch was not turned on in that run.

Looked at: trail-setup-desk, work-sites-desk, trail-me-phone, geofence-review-desk. Layouts are clean, no sideways scroll on any shot. The geofence review on-state is unverified.

Remaining:
1. Capture the geofence review list on-state (turn geofence on as HR, then a flagged clock-in).
2. Finish the no-dead-clicks run without the timeout, and check the failures for owned pages.
3. Run the four clock-geofence failures on the base commit to confirm they predate this branch.
