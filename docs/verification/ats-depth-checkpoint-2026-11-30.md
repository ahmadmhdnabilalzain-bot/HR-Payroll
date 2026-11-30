# ats-depth checkpoint, 30 Nov 2026

## DONE
1. CV reader (rule-based): `src/recruiting/cv/` + screen
   `#/people/recruiting/cv` (ats/CvReader.tsx, CvSave.tsx, save.ts).
2. Ranking by weights: `src/recruiting/rank/` + screen
   `#/people/recruiting/ranking[/<req>]` (ats/Ranking.tsx, Weights.tsx),
   explain drawer per total, deterministic tie-break.
3. Interview slots + https `meetingLink` seam: ats/Slots.tsx,
   SlotBook.tsx, slotsView.ts, recruiting/meeting.ts, meetingNotes.ts
   (panel note), MeetingFact on the interview page.
4. New RecOps (interview-link, cv-fields, rank-weights; meetingLink and
   notify on interview-book) with audit lines.
5. Hub links (3); golden hr/gm text updated with exactly those 3 lines.
6. EN/AR words (ats/words-en.ts, words-ar.ts).
7. Unit tests ats-cv, ats-rank, ats-slots: pass (39 tests).
8. e2e/ats-depth.spec.ts written, registered in `people` shard (unrun).
9. Typecheck (both tsconfigs) and `pnpm lines` pass.
10. docs/verification/ats-depth-2026-11-30.md written.

## REMAINING
1. Read the result of the full `npx vitest run tests/unit` (was running
   at the checkpoint) and fix any regression.
2. Final commit with a proper message; report.

## Exact next step
`cd apps/web && npx vitest run tests/unit --maxWorkers=2`, check for
failures in recruiting/golden-related or boundary tests.

## Test commands
- `cd apps/web && npx vitest run tests/unit/ats-cv.test.ts
  tests/unit/ats-rank.test.ts tests/unit/ats-slots.test.ts`
- `npx tsc --noEmit && npx tsc --noEmit -p tsconfig.node.json`
- `pnpm lines` (repo root)

## Known failing
- `pnpm e2e:shard verify`: pre-existing, `waiting-count.spec.ts` in no
  shard (not from this task). ats-depth is in `people`.
- Full unit suite: result not yet read.

## Decisions
- No nav areas added (group tab bar stays short); screens reached from
  the hub. Golden text gets 3 new hub lines.
- Panel notes in English, like the existing recruiting notes provider
  (which has no language input).
- Seeded candidates ranked from fictional CV text in
  `demo/data/recruiting-cv.ts`, read by the same rules.
