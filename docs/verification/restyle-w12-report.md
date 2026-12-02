STATUS: NOT DONE: visual checks, e2e, screenshots and conformance rows were not run; learning catalogue and benchmarks gap bars are partial

# Restyle report, worker w12 (insights, okr, learning, benchmarks)

Branch `claude/restyle-w12`, base `claude/join-final` at a8cfc09f (already up to date at the time of the merge check).

## Commits

| Commit | Folder | Note |
|---|---|---|
| 0b175291 | okr | done |
| 636cccee | benchmarks | partial |
| 9872a008 | insights | done, with flags below |
| 492ca04a | learning | partial |

The okr commit went first, before insights, because insights was still in progress when okr was ready. The brief asked for insights first.

## Screens

| Screen (page address) | File | Kit used | Done or not |
|---|---|---|---|
| #/okr/company, #/okr/cycle/<id> | okr/Overview.tsx | Card, SectionHeader, StatTile, Avatar, StatusChip, ProgressBar | done |
| #/okr/dashboard | okr/Dashboard.tsx | Card, SectionHeader, StatTile, StatusChip, ProgressBar, Avatar | done |
| #/okr/departments, #/okr/department/<id> | okr/Departments.tsx | Card, Avatar, ProgressBar | done |
| #/okr/checkins | okr/CheckIns.tsx | Card, SectionHeader, StatTile | done |
| #/okr/me, #/okr/person/<id> | okr/Person.tsx | Card, StatTile, Avatar | done |
| #/okr/report | okr/Report.tsx | Card, StatTile flat, StatusChip, Avatar | done |
| #/okr/review/<cycle> | okr/Review.tsx | Card, SectionHeader, Avatar | done |
| #/okr/tree | okr/Tree.tsx | Card, Avatar, StatusChip | done |
| #/okr/objective, #/okr/kr (KrPage, ObjectivePage, NewObjective, CheckInForm) | okr/*.tsx | not in the brief's list | not converted; still use shared okr helpers |
| #/learning | learning/LearningView.tsx | router only | no change needed |
| #/learning/mine | learning/Mine.tsx | StatTile, Card, SectionHeader, StatusChip, EmptyArt | done |
| #/learning/catalogue | learning/Catalogue.tsx | FilterList kept (shared template) | partial; the figures are the original summary band, restored after review |
| #/learning/expiring | learning/Expiring.tsx | StatTile, Card, SectionHeader, Avatar | done |
| #/learning/paths | learning/Paths.tsx | Card, row list | done |
| #/learning/reports | learning/Reports.tsx | StatTile, Card, SectionHeader, Avatar | done |
| #/benchmarks | benchmarks/Bands.tsx | Card informational, StatusChip, Money | done |
| #/benchmarks/people | benchmarks/People.tsx | Card container, Avatar, StatusChip, ProgressBar | done |
| #/benchmarks/gaps | benchmarks/Gaps.tsx | Card container, Card informational, StatusChip | partial: gap bars not converted (signed values; ProgressBar draws magnitude only) |
| #/benchmarks/import | benchmarks/Import.tsx | Card, SectionHeader, tinted critical Card with role=alert kept | done |
| PersonBand (rendered by people/Profile.tsx) | benchmarks/PersonBand.tsx | Card, SectionHeader level 2 | done; needs a visual check on the profile page |
| #/insights/analysis/* (acquisition, campaigns, compare, content, funnel) | insights/AnalysisView.tsx, parts.tsx, Bars.tsx | Card, SectionHeader, StatTile, StatusChip, Empty | done |
| #/insights/alerts | insights/AlertsPage.tsx | Card, SectionHeader, StatusChip, Empty | done |
| #/insights/access | insights/AccessPage.tsx | Card, SectionHeader, Avatar | done |
| #/insights/import | insights/ImportPage.tsx | Card, SectionHeader, Avatar | done |
| #/insights/schedules | insights/SchedPage.tsx | Card, SectionHeader, StatusChip, Avatar | done |
| #/insights/privacy | insights/PrivacyPage.tsx | Card, SectionHeader | done |
| #/insights/saved | insights/SavedPage.tsx, SaveViewBar.tsx | Card, SectionHeader, StatusChip, Avatar | done |
| #/insights/social | insights/SocialHub.tsx | Card, SectionHeader, StatusChip, StatTile | done |
| #/insights/social/<platform> | insights/PlatformPage.tsx | Card, SectionHeader, StatusChip | done |
| social detail | insights/SocialPage.tsx | Card, SectionHeader, StatTile | done |
| connect (social, website) | insights/ConnectPage.tsx | Card, SectionHeader | done |
| #/insights/website | insights/WebsiteHub.tsx | Card, SectionHeader, StatTile | done |
| website detail | insights/WebsitePage.tsx | Card, SectionHeader, StatTile | done |

## Strings added

None. No visible wording was added, changed or removed. The insights agent diffed every quoted string and JSX text node against HEAD per file.

## Tests changed

None. Existing unit tests pass unmodified.

## Checks (exit codes, run by the lead on the final tree)

- `pnpm lines`: exit 0, "line length ok (max 80)".
- `pnpm -r typecheck`: exit 0.
- `apps/web`: `npx vitest run tests/unit/insights-*.test.ts tests/unit/style-rules.test.ts tests/unit/rtl-css.test.ts`: 16 files, 264 tests passed.
- Learning: `npx vitest run tests/unit/learning-*.test.ts`: 22 passed.
- Okr: `npx vitest run tests/unit/okr-*.test.ts`: 52 passed (agent run).
- Benchmarks: `npx vitest run tests/unit/benchmarks.test.ts`: 23 passed.
- No `approved`, `new Date()`, `Date.now()`, `as any`, `@ts-ignore` or direct `lucide-react` import in the changed files.

## Not done

- Screenshots at 1440 x 900 and 390 x 844 under `docs/verification/visual-v2/restyle/w12/`: not taken. No dev server was run, so 390 px, RTL, dark theme and keyboard focus are unverified by eye.
- E2E specs (desktop and phone), `phone-no-sideways.spec.ts` and the no-dead-clicks self-tests: not run.
- `ui-conformance.baseline.json` and `ui-conformance.latest.json` rows: not updated.
- The merge check against `claude/join-final` was run and was already up to date.

## Flags for review

1. Insights `Bars` chart title changed from a span to a SectionHeader heading. This adds a heading in the document outline; the visible text is unchanged. Revert if LOOK ONLY must be strict.
2. Learning catalogue: an earlier pass had moved its two figures out of the summary band; this was reverted so the figures show only where they did before.
3. `people/Profile.tsx` renders the changed `PersonBand`; it needs a visual check.
4. Benchmarks gap bars and the shared empty-state `Guide` template are not converted.

## Needed outside the folders

- `ui/kit/index.ts` does not export `EmptyArt`, although the kit README says it should. The restyled screens use it through the `Empty` template's `art` prop instead.
- The chart kit (`Donut`, `Area`, `Bars`, `Spark`, `ProgressRing`, `Legend`) is not built. `insights/Bars.tsx` still uses `CopySlide` from `ui/templates/ChartKit`.
- `ui/templates/FilterList.tsx` (catalogue), `PageHead`, `PageFoot` and `Guide` are still the old templates. There is no kit page header or tab component.
- `insights/parts.tsx:45` was briefly over 80 characters during another session's edit; it passes on the final tree.
