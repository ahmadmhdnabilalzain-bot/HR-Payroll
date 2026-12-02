STATUS: NOT DONE: the full desktop no-dead-clicks walk did not finish (stopped at its time limit after 137 passes and 7 failures, all on pages outside this folder set); the owned-page specs, the phone checks and the dead-click self-tests pass

Restyle r6b (Visual v2): folders filedrop, verifyorders, videomeet. Base a8cfc09f. Branch claude/restyle-r6b. 3 of 3 folders restyled.

## Screens

| Screen (page address) | File | Kit template and components | Done |
| --- | --- | --- | --- |
| `#/filedrop/destinations` | `apps/web/src/filedrop/Destinations.tsx` | PageHead (templates); Card, SectionHeader, StatusChip; `filedrop.module.css` | yes |
| `#/filedrop/schedules` | `apps/web/src/filedrop/Schedules.tsx` | PageHead (templates); Card, SectionHeader, StatusChip | yes |
| `#/filedrop/log` | `apps/web/src/filedrop/DeliveryLog.tsx` | PageHead, Empty (templates); Card, SectionHeader, StatusChip | yes |
| `#/verify-orders` | `apps/web/src/verifyorders/OrdersList.tsx`, `Status.tsx` | PageHead, Guide (templates); Card, SectionHeader, StatusChip; `verifyorders.module.css` (stretched-link rows) | yes |
| `#/verify-orders/<id>` | `apps/web/src/verifyorders/OrderPage.tsx` | PageHead (templates); Card, SectionHeader, StatusChip | yes |
| Interview video link (no route of its own; on `#/people/recruiting/slots` and the interview panels) | `apps/web/src/videomeet/VideoBlock.tsx`, `VideoBookLink.tsx`; `videomeet.module.css` | Card (flat, nested), SectionHeader | yes |

Forms keep the shared template form classes (`tp.form`, `tp.field`, `tp.formActions`): the kit has no form-field component.

## Commits

- `b31515e5` filedrop
- `0b9f92b0` verifyorders
- `9a7bced3` videomeet
- follow-up commit: two spacing fixes found in the review (table top space in the delivery log; order-row title centred on the chip), this report and the screenshots

## Strings

None added, none changed. The diff only re-wraps existing `say()` calls. No new text in `text-changes.md`.

## Tests changed

None. No test was weakened, skipped, deleted or given an allow-list entry. No unit test looked for old class names or markup.

## Honest affordance

- Cards that only show information are `informational` (`data-static`).
- Cards that hold controls are `container` (`data-static-self`).
- The order list rows are links through the stretched-link pattern; nothing else in the row is a target.
- The filedrop log outcome, the destinations' key state and the schedules' on or off state are `StatusChip`s: icon and word, never colour alone.

## Outside these folders (not edited)

- The interview video block is rendered by `apps/web/src/recruiting/ats/Slots.tsx` and `recruiting/panels/InterviewPanel.tsx` (and `SlotBook.tsx` for the book-link button). It is now a flat card with a `container` flag. The recruiting owner should look at those screens.
- No-dead-clicks walk, desktop, on other owners' pages (not in this folder set): `#/docread` (Drafts empty card), `#/intel/*` (8 dead), `#/people/growth/appraisals/*` (2 dead), `#/people/safety/iloe` (38 dead), `#/payelements` (1 dead), `#/mailmerge` (1 dead), and one "Channel closed" browser crash on a `stock` walk. Not checked against the base commit; my commits do not touch those routes.

## Conformance files

`apps/web/tests/unit/ui-conformance.baseline.json` and `docs/verification/ui-conformance.latest.json` have no rows for these screens, so neither file was changed. The ui-conformance unit test passes.

## Exit codes and runs

- `pnpm -r typecheck`: exit 0
- `pnpm lines`: exit 0 (line length ok, max 80)
- `vitest run` on the five owned-folder unit files: 88 passed (5 files); with `tokens.test.ts` and `ui-conformance.test.ts` added: 105 passed (7 files)
- `vitest run` on the kit card, container, informational and ui-kit tests: 31 passed (4 files)
- `scripts/csp-check.mjs`: exit 0 (zero CSP violations, roles hr and gm, 17 routes each). It ran alongside the background walk, so it was not run in isolation.
- Desktop e2e, `b7-finance-filedrop`, `verify-orders`, `video-interviews`: 6 passed (first run), 6 passed after the CSS fix
- Phone e2e, the same three plus `phone-no-sideways` (375 and 390 px, en and ar): 30 passed (first run); 13 passed on the subset after the CSS fix
- Desktop `no-dead-clicks` self-tests: 3 passed
- Desktop `no-dead-clicks` full spec: NOT complete. My run stopped at its time limit (exit 124, then killed at 3300 s). 137 passed, 7 failed, all on pages listed above; none on filedrop, verifyorders or videomeet.
- Arabic check (`verify-order-detail` on desktop): `dir=rtl`, zero sideways scroll.

Build: `vite build` ran cleanly; the e2e ran against a `vite preview` of this checkout on port 4291.

## Screenshots

Folder `docs/design/visual-v2/restyle/r6b/`, JPEG quality 70, each under 150 KB, at DPR 1 to keep them under the size limit:

- `filedrop-destinations-desk-1440x900.jpg`, `filedrop-destinations-phone-390x844.jpg`
- `filedrop-schedules-desk-1440x900.jpg`, `filedrop-schedules-phone-390x844.jpg`
- `filedrop-log-desk-1440x900.jpg`, `filedrop-log-phone-390x844.jpg`
- `verify-orders-list-desk-1440x900.jpg`, `verify-orders-list-phone-390x844.jpg`
- `verify-order-detail-desk-1440x900.jpg`, `verify-order-detail-phone-390x844.jpg`
- `verify-order-detail-ar-desk-1440x900.jpg` (Arabic, right to left)
- `videomeet-interview-link-desk-1440x900.jpg`, `videomeet-interview-link-phone-390x844.jpg`

Each was viewed. Two fixes came out of the review and are in the follow-up commit. The phone delivery log table scrolls inside its own region, so its last columns need a horizontal scroll at 390 px. This is allowed by the rules, not a defect.

## Remaining

- Full desktop no-dead-clicks walk: rerun with a longer limit. The findings listed above belong to other owners.
- No phone run of no-dead-clicks (the brief asks for desktop only).
