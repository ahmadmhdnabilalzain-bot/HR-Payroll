# Assistant and receipt scanner: checkpoint, 2026-11-30

Branch claude/build-people-extras-assist, worktree /home/user/wt-assist.

## DONE
1. Module apps/web/src/assist: rule table (rules*.ts), matcher (match.ts),
   outcomes (respond.ts), answers (answers-own/team.ts), words (en+ar),
   slice + audit (assist-state.ts, audit.ts), module.ts / module.ui.tsx.
2. Pages: Assistant, Result (answer, rule, records, explain drawer), Rules,
   Scan (receipt/): parser, samples (4), category rules, duplicate check,
   draft into docread expense flow, words-scan.ts.
3. Nav areas nav/areas/assist.ts (6 areas, route section "assist").
4. Shared edits: reports/ask/useAsk.ts (askContextOf exported),
   home/extra/MyExpenses.tsx (prefill kind and VAT from draft),
   tests/unit/kernel-registry.test.ts (ADDED lists, slices 17),
   scripts/e2e-shards.mjs ("assist" in requests shard).
5. Unit tests: assist-receipt (40), assist-rules (17), assist-draft: pass.
   pnpm lines and pnpm -r typecheck passed before the last test edits.
6. e2e/assist.spec.ts written, NOT yet run.

## REMAINING
1. Read full unit run log (scratchpad/assist-unit.log), fix failures
   (module-state, audit-coverage, arabic-parity, tenant-forbidden, etc.).
2. Re-run pnpm lines and pnpm -r typecheck.
3. Build and run e2e/assist.spec.ts on desktop and phone (port 4305,
   --workers=1 --trace off); fix the search-palette test (guessed) and
   check docread list renders a reading with empty pages.
4. Run pnpm e2e:shard verify (shard registration).
5. Write docs/verification/assistant-receipts-2026-11-30.md (final).
6. Final commits with trailers; final report under 120 words.

## Next step
Check the unit log, then build + preview on 4305 via heavy.sh and run e2e.

## Test commands
heavy.sh npx vitest run tests/unit (in apps/web); pnpm lines; pnpm -r typecheck;
heavy.sh npx playwright test e2e/assist.spec.ts --workers=1 --trace off
with E2E_BASE_URL=http://localhost:4305.

## Known failing
None known; full unit run and all e2e unverified.

## Decisions
Rules are data; ties go to allowed rule then table order. Scanner saves via
docread-add + docread-prepare (existing expense draft flow, normal chain).
Reads .txt only; photo/PDF refused with a link to Read a document.
Assist log never stores question or receipt text.
