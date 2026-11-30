# DOC-022 Missing mandatory documents (folder docgaps)

Module id `docgaps`, section `docgaps`, on for every company (owner ruling
24dm); the rule table starts empty so nothing is flagged until HR defines
rules. Routes: `#/docgaps` (HR, General manager: list; manager: team
counts; employee: own list), `#/docgaps/rules`, `#/docgaps/mine`.

Built: rules table (kind x everyone, grade or job role, applies-from,
versioned, switch off and on), a suggested starter list worded as a
starting list the client edits, missing list (who, kind, since, rule),
summary per rule, filters (department, grade), reminders for one or all
listed (once per person and kind per 7 days on the demo clock; log;
note and task for the person), waivers (HR signs with a reason, the
General manager reads, take-back). Every count has an explain drawer.
IT is shut out. Pure logic in `rules.ts`; documents read only through
`docs/catalogue.ts` (`resolveDoc`, `feedOf`) and `docs/access.ts`
(`teamOf`).

Tests: tests/unit/docgaps-rules.test.ts, docgaps-state.test.ts,
docgaps-render.test.tsx (30 tests, passing). E2E written, not run:
e2e/docgaps.spec.ts.

Own strings live in `docgaps/words.ts` (en and ar) so no shared catalogue
changed. No money appears, so Hide amounts has nothing to mask.

## Registrations to remove
Everything is inside `apps/web/src/docgaps`. The controller registers
outside it only: module id `docgaps`; section `docgaps`; action types
`dg-starter`, `dg-rule-add`, `dg-rule-edit`, `dg-rule-active`, `dg-remind`,
`dg-waive`, `dg-unwaive`; state keys `dgRules`, `dgReminders`,
`dgWaivers`, `dgSeq`; area ids `people.docgaps`, `me.docgaps` (group
`docgaps`); note id `docgaps`; task id `docgaps`; audit codes
`people.docgaps-*`; e2e spec `docgaps` in e2e-shards; test files above.

## Remains
No item-page kind or fix panel; a missing document cannot be added from
this page (it is added where documents are filed); e2e not run.
