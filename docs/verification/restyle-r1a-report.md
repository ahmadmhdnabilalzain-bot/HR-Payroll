STATUS: NOT DONE: no-dead-clicks has 10 failing tests on other screens (people, dedbasis, intel, leaveadv, parttime, payables); not verified against base

# Restyle report: r1a (perf feedback and perf values)

Branch `claude/restyle-r1a`, base `a8cfc09f`. Folders owned:
`apps/web/src/perf/feedback` and `apps/web/src/perf/values`. There were
no page files directly in `apps/web/src/perf` for these two features.
Two commits, one per folder, both pushed:

- `d2bb6c3d` Restyle perf values screens onto the Visual v2 kit
- `403f6870` Restyle perf feedback screens onto the Visual v2 kit

## Screens

| Screen (address) | File | Kit template and components | Done |
|---|---|---|---|
| `#/perf-feedback` (feed), `/person/<id>` | feedback/Feed.tsx | PageHead; Card (informational counts line, container sections); SectionHeader; flat Card entries; Avatar 32 | yes |
| `#/perf-feedback/give`, `/reply/<id>` | feedback/Give.tsx | PageHead; Card container around form | yes |
| `#/perf-feedback/ask` | feedback/Ask.tsx | PageHead; Card container around form | yes |
| `#/perf-feedback/report/<kind>/<id>` | feedback/Report.tsx | PageHead; Card container around form | yes |
| `#/perf-feedback/concerns` | feedback/Concerns.tsx | PageHead; flat Card container per concern | yes |
| `#/perf-values` (list) | values/List.tsx | PageHead; flat Card informational per value, SectionHeader | yes |
| `#/perf-values/manage` | values/Manage.tsx | PageHead; Card container per value; Card form | yes |
| `#/perf-values/report` | values/Report.tsx | PageHead; Card informational around the table | yes |

Each screen keeps its guard, switch, actions, dispatches and audit
lines. Only markup and CSS changed. Own CSS modules:
`feedback/feedback.module.css` (trimmed) and the new
`values/values.module.css`. The talentx `assess.module.css` import is
gone from the values folder.

## Strings

None added, none changed. `text-changes.md` not touched.

## Tests changed

None. No test was weakened, skipped or deleted.

## Conformance

No rows exist for these screens in
`apps/web/tests/unit/ui-conformance.baseline.json` or
`docs/verification/ui-conformance.latest.json`, so neither file was edited.

## Outside my folders

Nothing needed.

## Exit codes and runs

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck`: 0
- `pnpm lines`: 0 ("line length ok (max 80)")
- `apps/web: pnpm vitest run` on the 9 unit files covering these
  folders (perf-feedback-model, -selectors, -state, -security,
  perf-values-selectors, -state, -security, sec4-values-scope,
  leak-routes): 0, 9 files, 103 tests passed
- e2e on `E2E_PORT=4300` (preview server from this checkout's build):
  - `perf-feedback`, `perf-values`, `perf-arabic` on desktop: 17 passed
  - same three specs plus `perf-seats` on phone: 20 passed
  - `phone-no-sideways` on phone: 24 passed
  - `perf-seats` and `no-dead-clicks` on desktop: 191 run, 10 failed.
    Failures, all on other screens:
    hr and gm `nothing that looks pressable is dead` for shards
    dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice, intel,
    leaveadv+loanask+mailmerge+me, parttime+payables+payelements, and
    hr `people 1/2` and `people 2/2`; gm the dedbasis shard also fails
    `every link on the role's pages opens a page`. None names a
    feedback or values route. I did not run these shards against the
    base commit, so I cannot say whether they were already failing (the
    base report already lists no-dead-clicks as not done).

## Screenshots

`docs/design/visual-v2/restyle/r1a/`, JPEG quality 70, each under 150 KB,
no sideways scroll at 1440 x 900 and 390 x 844:
`feedback-*`, `feedback-give-*`, `feedback-ask-*`,
`feedback-concerns-*`, `values-*`, `values-manage-*`, `values-report-*`
(each at `-1440x900.jpg` and `-390x844.jpg`).

I looked at 7 of the 14: feedback feed (both sizes), feedback give
(both sizes), values list (desktop), values manage (phone), values report
(phone). They show no clipped labels or layout breaks. The values report
row labels are in bold at the body size, which I left as it is. The other
7 (feedback ask and concerns at both sizes, values list at phone size,
values manage and values report at desktop size) use the same components,
and I did not view them.

## Remaining

- The no-dead-clicks failures above need a check against base before
  anyone treats them as a regression from this branch.
- Visual nit: the values report row-header weight; the `Empty` template
  inside a kit card shows a double edge. Both are shared-template or
  polish items and not blocking.
