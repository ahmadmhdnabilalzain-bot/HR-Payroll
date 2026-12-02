STATUS: NOT DONE: e2e specs, phone and desktop screenshots, dead-click self-tests and conformance rows were not run; dataimport sub-pages not restyled

# Restyle report, w23 (branch claude/restyle-w23)

Base: claude/join-final at e11d7b85 (no newer commits on join-final at the
time of this report, so no merge was needed).

## Screens

| Screen (page address) | File(s) | Kit template and components | Done |
|---|---|---|---|
| `#/config-versions`, `#/config-versions/<n>` | config-versions/ConfigVersionsView.tsx, config-versions.module.css | Card (informational), SectionHeader, KeyValues, PageHead, FilterList | Yes |
| `#/photo-privacy` | photo-privacy/PhotoPrivacy.tsx, photo.module.css | Card (container for the picker, informational for the log), SectionHeader, Guide, PageHead | Yes |
| `#/dimport` (Overview) | dataimport/Overview.tsx, dataimport.module.css | Card, SectionHeader, StatTile x4, PageHead, Guide, PageFoot | Yes |
| `#/dimport/people`, `/balances`, `/batch/<no>`, `/settings` | none | none | No (old look; not in the audit's list of screens for this folder) |
| `#/residency` | residency/ResidencyView.tsx, residency.module.css | Card, SectionHeader | Yes |
| `#/docread`, `#/docread/bundle/<id>` | docread/List.tsx, docread/docread.module.css | Card (container), SectionHeader, StatusChip | Yes |
| `#/docread/r/<id>` | docread/Review.tsx, docread/docread.module.css | Card (container / informational), SectionHeader | Yes |
| `#/doc`, `#/doc/<kind>/<subject>` | docs/DocPage.tsx, docs/Details.tsx, docs/Actions.tsx, docs/docs.module.css | Card, SectionHeader | Yes (DropDocument, PagePane, Viewer toolbar and Flags boxes left as they were) |
| `#/pro/<token>` | pro/ProPortal.tsx, pro/InvoicePortal.tsx, pro/pro.module.css | Card, SectionHeader, StatusChip, PageHeader | Yes (Bits.tsx and PortalForms.tsx shared with HR, not changed) |
| `#/uxpeople` | ux/people/CarePage.tsx, ux/people/people.module.css | Card, SectionHeader, StatusChip, Empty, PageHeader | Yes |

Module sections checked against the audit: all 99 module sections in
docs/verification/design-audit/REPORT.md are either owned by another
session's folder list or one of the eight owned folders. None was in
neither list, so no extra section was taken.

## Strings added

None. No visible text was added, removed or reworded. Arabic word files
were not touched.

## Tests changed

None. Vitest runs found no test looking for old markup.

## Needed outside owned folders

Nothing blocking. Gaps noted by the workers:
- No kit piece for a page-level back link (config-versions keeps its old
  button classes).
- StatTile has no testid or container prop; non-flat StatTile is used
  for dataimport counts because each holds a control.
- The kit has no form input; residency and dataimport style inputs locally.
- EmptyArt is not exported from ui/kit/index.ts.

## Checks run (exit codes)

- `pnpm -r typecheck`: 0
- `pnpm lines`: 0 (after `rm -rf apps/web-e2e-progress`, path apps/web/e2e-progress)
- `pnpm vitest run` on 25 unit files covering the touched folders
  (config-versions, photo-privacy, dataimport, residency, docread, docs,
  kit-informational, kit-container, ui-conformance, leak-routes, pro-*,
  ux-people, route-boundary, arabic-docs-g2, exitdocs-page): 0, 25 files, 301 tests passed.

## Not done

- e2e specs for these pages (desktop and phone), phone-no-sideways spec,
  and the no-dead-clicks self-tests: not run.
- Screenshots at 1440 x 900 and 390 x 844 under docs/design/visual-v2/restyle/w23/:
  not taken, so nothing has been looked at visually.
- Conformance rows (apps/web/tests/unit/ui-conformance.baseline.json and
  docs/verification/ui-conformance.latest.json): not updated.
- Pull request: not opened, as the brief says "no pull request, no deploy".

## Notes

- The pro and ux workers reported an on-disk change in ProPortal.tsx and
  CarePage.tsx that they did not make. The committed versions (258e9826,
  8d21968d) read as coherent, but this has not been traced.
- The ux/people/Onion.tsx and DelegateBoard.tsx files are not rendered by
  `#/uxpeople`, so they were left as they were.
