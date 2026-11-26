# Plan 14 build report (meetings): stopped part way

Date: 2026-11-26. Branch `api-plan-14`, worktree
`.claude/worktrees/agent-a9caf24ea79973ae3`. Nothing is pushed.
The build stopped at a clean commit boundary when the coordinator
asked for it (the machine was needed for the owner's demo).

## Done (one commit per task)

| Task | Commit | What |
|---|---|---|
| 1 | `7f8e186` | Settings, processor register, launch checklist, TDRA launch gate, ports and fakes, `meetingAudit`, migration 1401, config and wiring |
| 2 | `079e7f8` | Scheduling, participant-only access, ICS invite, three notice kinds, migration 1402 |
| 3 | `83e5b49` | Join tokens, lobby, host controls, signed media webhook, migration 1403 |
| 4 | `0409af1` | LiveKit-style adapter (HS256 over node:crypto), wired only when its processor checklist is done |
| 5 | `4f16249` | Consent-gated audio recording, banner, collection job, MFA download, migration 1404 |
| 6 | `f106223` | Transcripts, transcription job, Whisper-compatible adapter, `pnpm meetings:asr-eval`, migration 1405 |
| 7 | `026a600` | Quote-anchored summaries with pseudonymised prompts, migration 1406 |

The launch gate stays closed unless `MEETINGS_TDRA_CLEARANCE_REF` is
set. No copy says the feature is lawful; a scan test
(`meeting-copy-scan.test.ts`) fails on such a claim.

## Not done

- **Task 8** (confirmed items become Plan 8 tasks): drafted, not
  wired, not committed in the build. The draft is
  `docs/superpowers/plans/plan-14-wip/src/items.ts` with its test
  `plan-14-wip/tests/meeting-items.test.ts`. Still to do: contract
  `ActionItemUpdate`, `ActionItemConfirm` (assignee optional plus a
  refine with `params.apiCode: "ASSIGNEE_REQUIRED"`, and that code
  added to `REFINE_CODES` in `api/src/http/errors.ts`),
  `ActionItemReject`; the three routes; errors `ITEM_NOT_PROPOSED`,
  `ASSIGNEE_NOT_PARTICIPANT`, `ASSIGNEE_REQUIRED`, `DUE_DATE_IN_PAST`
  (with web texts); Plan 8 contract `TaskSource` gains
  `meeting-action` and `FlowType` gains `meeting`; migration 1407 that
  drops and recreates the `tasks` source and flow_type CHECK
  constraints (DDL only, no row updates); a real-PostgreSQL case for
  two confirms at once in `tests/helpers/pg-concurrency-meetings.ts`;
  conformance and leak rows.
- **Task 9** (retention purge, erasure, handover): drafted, not wired.
  `plan-14-wip/src/purge.ts`, `purge-rules.ts` and tests
  `purge-rules.test.ts`, `meeting-purge.test.ts`, `meeting-leak.test.ts`.
  Still to do: move them back, register `purgeMeetingData` in
  `api/src/jobs/jobs.ts`, pass `blobs` through `meetingWorld` /
  `storedWorld` / `summarisedWorld` (the blob-failure test needs it),
  run and fix the tests, then `HANDOVER.md` (Meetings section, launch
  blockers, ASR evaluation, clearance-reference rule) and `LEDGER.md`
  (section 3: Plan 14 rulings and the changes below; section 5: TDRA
  rule NOT FOUND, no processor terms signed).
- **Merge** of `claude/quirky-wozniak-b7xkvr`: not done.
- **Full api suite**: last full run was after Task 5 (174 files, 1135
  tests): 3 failures, all caused by files added while it ran (the ASR
  CLI) and by Plan 13's migration test assuming 1399 is the last
  migration; all three were fixed in Task 6 and those files re-run
  green. Tasks 6 and 7 were checked with their own tests plus
  conformance, leak, tenancy, RLS catalog, WFH column scan,
  notifications and the copy scan (163 tests green), contract (171)
  and web i18n (7). Typecheck and line length are green at `026a600`.

## How to resume

1. `git mv` is not needed: copy the seven WIP files back to
   `packages/api/src/meetings/` and `packages/api/tests/`, then delete
   `docs/superpowers/plans/plan-14-wip/`.
2. Do Task 8 as listed above, commit; then Task 9, commit.
3. Merge `claude/quirky-wozniak-b7xkvr` keeping both sides; run each
   package once (`pnpm exec vitest run --maxWorkers=1
   --testTimeout=60000`), the api suite in the background.
4. Finish this report (final test counts) and the handover.

## Adaptations and decisions

- Commit trailers name `Claude Opus 5.5` (the model doing the work, as
  the session notice requires); the brief asked for Sonnet. Nothing is
  pushed, so they can be rewritten.
- No `JobCtx` on this base: meeting jobs are `JOBS` entries taking
  `(enter, deps)`. They list companies through a SECURITY DEFINER
  function `meeting_job_companies()` and an owner-keyed SELECT policy
  on `meetings` (Plan 13's pattern), then work one tenant at a time.
  Exercised on real PostgreSQL through the runtime role by the
  whole-API flow (collection, transcription, summaries).
- Route-group tests are membership checks (Plan 13's "last group" test
  was changed too); public meeting ids are listed in `route-ids.ts`.
- Audit keys are Plan 14's own (`meetingRole`, `audioBytes`,
  `actionItemCount`, `purgedKinds`, `purgeReason`, `stopReason`, ...)
  because `itemCount`, `kinds` and `role` were taken; the collision
  test checks every plan list and that the sizes add up.
- The list row is `MeetingListItem` (the plan's `MeetingSummary` name
  is used for Task 7's notes).
- Reads, consent withdrawal and purges never pass the launch gate or
  the company switch; create, join, recording and processing do.
- Joins, host actions, consent changes and starting or stopping a
  recording lock the meeting row; a real-PostgreSQL race test (start
  and a withdrawal at once) leaves no unconsented recording.
- A recording start writes its row and audit before the provider
  records; a provider failure commits the `failed` row and answers
  502. If the provider will not stop on a withdrawal, the person is
  taken out of the room, the recording stays marked active (the banner
  stays true) and is erased once it stops.
- The LiveKit recording id carries the file name (`<egress>:<file>`),
  so collection runs in `main.ts jobs` without adapter state.
- `HttpRequest` gained `bodyBytes` and `maxResponseBytes` (Whisper
  uploads audio and returns more than 64 KiB).
- Stored notification preferences keep their choices when Plan 14's
  three kinds are added (missing kinds take the defaults).
- Prompts carry placeholders for participant names, emails and long
  numbers; quotes are checked on that text, mapped back and checked
  again on the real text. Names of people who are not participants
  are not detected (no name finder): an open concern until a
  language-model processor is chosen (none is built, Ruling 20).
- A withdrawal of transcription or summaries marks what was made for
  erasure; the job never picks it up (Task 9's purge erases it).
- `startRecording` needs the meeting to be live (409
  `MEETING_NOT_OPEN` otherwise).
- Error details are strings (`count: "1"`), as the contract requires.

## Open concerns and reviews owed

- No subagent could be dispatched: Tasks 3, 5 and 7 (and 9 when done)
  had self-review only. An independent security and privacy review is
  owed for Task 3 (who can hear whom), Task 5 (consent and voice
  data), Task 7 (model output and what leaves for a model) and Task 9
  (deletion), plus the whole branch.
- Every provider wire format (LiveKit Twirp, egress, webhook signing;
  Whisper server) is UNVERIFIED and tested only against fakes.
- Arabic copy (consent notice, banner, notices, errors) NEEDS NATIVE
  REVIEW and is never shown while `arReviewed` is false.
- `livekitMedia` and a few job functions are longer than 30 lines.
