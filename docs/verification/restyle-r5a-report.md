STATUS: NOT DONE: dark theme not looked at by eye; Arabic checked on the job boards list only. All three folders are restyled and every check below passes.

# Restyle report: r5a (Visual v2)

Branch `claude/restyle-r5a`, base `a8cfc09f`. Owned folders:
`apps/web/src/jobboards`, `apps/web/src/internaljobs`,
`apps/web/src/hirestages`. Look only: no logic, access, audit, data or
wording changed.

## Screens

| Screen (page address) | File(s) | Kit template and components | Done |
|---|---|---|---|
| `#/job-boards` (list) | jobboards/BoardsList.tsx, jobboards.module.css | PageHead; Card (informational, container), SectionHeader, RowLink | Yes |
| `#/job-boards/<reqKey>` (one position) | jobboards/PositionPage.tsx, BoardRow.tsx | PageHead (back and edit link in `actions`); Card (informational, container, labelledBy), SectionHeader, StatusChip; Button | Yes |
| `#/job-boards/report` | jobboards/BoardsReport.tsx | PageHead; Card (container) around the scroll region | Yes |
| `#/internal-jobs` | internaljobs/Board.tsx, InternalJobs.module.css | PageHead, Empty; Card (container), IconChip, StatusChip | Yes |
| `#/internal-jobs/<reqKey>` | internaljobs/Position.tsx | PageHead; Card (informational, container), SectionHeader, StatusChip; Button | Yes |
| internal jobs settings | internaljobs/Settings.tsx | PageHead; Card (li container, section container), SectionHeader, StatusChip; Button | Yes |
| `#/hire-stages` | hirestages/Editor.tsx, Columns.tsx, StageRow.tsx, Stages.module.css | PageHead, Empty; Card (flat, tinted, informational, container), SectionHeader, IconChip, KitIcon; shared Button | Yes |

Not changed: `Why.tsx`, `JobBoards.tsx`, all logic and state files.

## Strings added

None. No visible text changed in any file, so no English or Arabic
additions and no `text-changes.md` rows are needed.

## Tests changed

None. The unit tests in these folders assert logic and words, not markup
or class names, so none needed updating.

## Outside the owned folders (not touched)

- `talentx/switch/switch.module.css`: internaljobs no longer imports it.
  Other folders may still use it, so check whether it is now dead.
- `recruiting/recruiting.module.css` and `people/hiring/hiring.module.css`:
  classes such as `col`, `card`, `colHead`, `chain`, `note`, `h3`, `field`,
  `stack` are no longer used by hirestages. Not deleted.
- `ui/kit/icons.ts` has no pencil, trash or undo glyph, so Edit, Remove and
  Undo in hirestages are text-only. Adding one needs an edit outside the
  folders.
- `docs/design/visual-v2/text-changes.md`: no new strings, so no entry.
- `ui-conformance` baseline and latest: no rows exist for these screens, so
  nothing was added or changed.

## Checks (exit codes, run in the foreground)

| Check | Result |
|---|---|
| `pnpm -r typecheck` | exit 0 |
| `rm -rf apps/web/e2e-progress; pnpm lines` | exit 0 ("line length ok (max 80)") |
| `vitest run` jobboards, internaljobs, hirestages, hire-extras-url-refusal, leak-routes, ui-conformance (6 files) | exit 0, 194 tests passed |
| `vitest run` tokens, type-scale, kit-timeline, kit-empty-art, kit-tabs, kernel-registry, module-state (7 files) | exit 0, 59 tests passed |
| e2e desktop: job-boards, internal-jobs, hire-stages, hire-extras-seats | 10 passed |
| e2e phone: the same four specs, phone-no-sideways, no-dead-clicks | 34 passed |
| e2e desktop: no-dead-clicks self-tests (`--grep "self-test"`) | 3 passed |

Preview server: `E2E_PORT=4291`, built from this checkout. Port 4173 was
not used.

## Screenshots

Folder: `docs/design/visual-v2/restyle/r5a/`. JPEG, quality 70, each under
150 KB. All taken as HR (Fatima Al Ketbi) with the three features switched
on.

- `job-boards-1440x900.jpg`, `job-boards-390x844.jpg`
- `job-boards-position-1440x900.jpg`, `job-boards-position-390x844.jpg`
- `job-boards-report-1440x900.jpg`, `job-boards-report-390x844.jpg`
- `internal-jobs-1440x900.jpg`, `internal-jobs-390x844.jpg`
- `hire-stages-1440x900.jpg`, `hire-stages-390x844.jpg`
- `job-boards-ar-1440x900.jpg` (Arabic, list page: right to left, mirrored
  layout, no clipped labels)

I looked at every screenshot by eye. Nothing overflowed sideways; the
report table scrolls inside its own region at 390. The phone-no-sideways
spec passed for the four screens.

## Not done, and risks

1. Dark theme: not looked at. The brief asks for it when the kit has both
   themes.
2. Arabic: checked on the job boards list only. The other screens need the
   same look.
3. Phone: hire stages now shows its columns in one horizontal scroll region
   rather than stacked. This is what the brief asks for; confirm it is
   wanted.
4. The job boards report table is 40 rem wide inside its own scroll
   region, so on phones it scrolls rather than reflows.
5. Board rows in internal jobs use the title link as the row's only
   control, so the whole row is not clickable. This keeps the link's
   accessible name.
6. `PageFoot` is not used on these screens: it adds a "sources" line that
   is new visible text.
