# Hiring and workflow build: checkpoint (30 Nov 2026)

Branch: claude/build-hiring-workflow (six agent branches merged).

## DONE (built, unit-tested by each agent, e2e specs written but UNRUN)
- ats-depth: CV reader, ranking by weights, interview slots with link field.
- job-postings: Demo board registry, postings, career page `#/careers`,
  pool and alumni match.
- workflow-builder: custom chains engine and Setup builder (one type wired).
- pay-benchmarks: CSV bands, compa-ratio, position in band, pay-gap check.
- accountant-workspace: time-boxed accountant seat, shares, comments.
- mail-merge: merge fields, preview, bulk generation, template library.
- Merged; `pnpm lines`, web typecheck and kernel-registry tests pass.

## REMAINING
1. Run `cd apps/web && npx vitest run tests/unit` (whole suite not yet run
   after merge; it timed out on the shared machine).
2. Fix workflow-render test "says what is missing" (1 of 4 failing).
3. Run each new e2e spec alone, desktop and phone (`--workers=1 --trace off`,
   preview on a non-4173 port); job-postings added routes to the leak and
   golden walk lists, so golden text may need regeneration and a check that
   headline figures are unchanged.
4. `pnpm e2e:shard verify` (session-reminder in two shards and
   waiting-count in none were already failing before this task).
5. Check that the existing hiring, recruiting, letters and signing specs pass.
6. Finish docs/verification/<task>-2026-11-30.md per task, add a LEDGER
   section, advisor critique, final report.
7. Arabic native review for all new strings.


Run the full unit suite, then the new e2e specs one at a time.

## Commands
- `pnpm lines`; `pnpm -r typecheck`
- `cd apps/web && npx vitest run tests/unit`
- `pnpm e2e:shard people` (and requests, intel)

Per-task notes: docs/verification/*-checkpoint-2026-11-30.md.

## UPDATE 30 Nov (resume): DONE
Unit suite 3113 pass; new e2e specs pass alone (desktop and phone);
golden regenerated (headline figures unchanged); leak shards pass;
verify shows only the two known pre-existing misses. Remaining: native
Arabic review; advisor critique not available in this session.
