STATUS: DONE

# v2-integration-3 report

## Job 1: merge claude/v2-books-hiring

- Incoming head merged: b3424ab (after 6c2cd39, so accepted).
- Merge commit: c2edded (parents dfbdb70 and b3424ab).
- Conflicts: none. Git reported a clean automatic merge.
- Kit files (apps/web/src/ui/kit/*), shared templates, shell and
  foundation files were not changed by the incoming branch.
- people/Profile.tsx merged cleanly. It is outside the named page
  areas, so it was not a conflict under the rules. The merged version
  was kept; it carries the incoming informational and container props
  on the profile cards.
- docs/verification/ui-conformance.latest.json and baseline were not
  changed by the incoming branch, so no union was needed.
- Push note: the local claude/v2-integration was a stale ref at
  6aecdbf and HEAD was detached. I reset the branch to the merge commit
  (fast-forward from dfbdb70); no commits were lost.

## Job 2: dead clicks on the employee profile

Baseline (before any change): 12 failing test results, all on
#/people/emp-001, emp-002 and emp-003. Failing tests were the people
shards of hr, gm, it (elnilein, najma, mirsal tenants, one shard each
per role).

Elements found and what I did:

1. "Job and grade" card (section, id job-card-title), on each of the
   three profile pages. It holds only department, grade and joined
   date: information only, no control. Fix: `informational` on its
   Section (apps/web/src/people/Profile.tsx). Commit 7f793f4.
   No new unit test: this is an existing prop on an existing section.

2. "Joined as ..." history entry (timeline item), on the three profile
   pages. When the viewer cannot open the joiners page, the entry has no
   link, but its sibling entries are links, so the check flagged it.
   It holds no control: information only. Fix: new `informational`
   flag on the kit Timeline item, which sets data-static on the li
   (apps/web/src/ui/kit/Timeline.tsx); the profile history sets it on
   entries that have no href. Commit c98e6e0. Unit test added:
   tests/unit/kit-timeline.test.tsx ("marks an information-only entry
   data-static, a link entry not").

Note: the kit file Timeline.tsx was edited on this branch as a new prop.
Kit files were not changed by the merge.

Not changed: no text, no accessible names, no access rules, no figures.
No wrapper elements were added.

## Dead-click counts

- Before: 12 failed, 16 passed (28 people "nothing that looks pressable
  is dead" tests, desktop).
- After both fixes (rebuilt app): 28 passed, 0 failed.
- Dead-click self-tests (`-g "self-test"`, desktop): 3 passed.
- Profile slice run: the 28 "nothing that looks pressable is dead
  [people ...]" tests (the check that failed). The row-link sample and
  every-link tests on the people shards were NOT run in this session.

## Exit codes and totals

- `pnpm -r typecheck`: exit 0, 0 "error TS" (before and after changes).
- `rm -rf apps/web/e2e-progress`: exit 0. `pnpm lines`: exit 0.
- `pnpm vitest run tests/unit` (apps/web): exit 0.
  Test Files 596 passed (596); Tests 7198 passed, 1 skipped (7199).
- `e2e/phone-no-sideways.spec.ts`, phone project: exit 0, 24 passed.
- Kit, template and area unit tests after the merge: exit 0, 33 files,
  389 tests.

## Not done

- Golden shard files untouched; apps/web/e2e/golden not changed.
- No allow-list entries, no test weakened or skipped.
- No deploy, no pull request.
