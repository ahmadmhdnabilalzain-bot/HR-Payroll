# Bank channel (Task D): checkpoint, 30 November 2026

Branch `claude/build-finance-b-chan` (worktree `/home/user/wt-chan`).
Not pushed.

## DONE
1. Engine (`packages/engine/src/payments`): the port has an optional
   `results(reference, sent)` (sandbox answers it, host to host refuses
   with `NOT_CONNECTED` until a transport gives result lines, person
   routes have none). New types `SentLine`, `SentBatch`,
   `BankResultLine`, `PaymentPurpose`. No cancel, no credential.
2. `match.ts`: pure `matchResult` by reference + account + amount in
   fils: matched, rejected (code), missing, unexpected; notes
   `duplicate`, `amount-differs`, `account-differs`; counts, sums,
   `complete`.
3. `layouts.ts`: registry with 3 demo layouts (A fixed width, B comma,
   C pipe), header/footer, date and amount formats, deterministic
   `renderPayments`/`parsePayments`/`renderResult`/`parseResult`.
   WPS SIF untouched.
4. `demo.ts`: `demoBankResult` (reject, drop, extra, funds short).
5. Engine tests `tests/payment-match.test.ts` (new, passing);
   `payment-channels.test.ts` key list now ignores optional `results`.
6. Web module `apps/web/src/bankchan` (module.ts, module.ui.tsx,
   state.ts `bc-send`/`bc-read`, audit.ts, areas.ts `bankchan.page`
   under Pay for hr/gm, words.ts en+ar, match.ts, StatusTable.tsx with
   explain drawer, BankChannelView.tsx: Salary file / Supplier batches /
   File layouts tabs).
7. Pay step: Demo channel send takes a file layout (`DemoSend.layout`,
   `dropLines`, `extra`, optional); a layout send is read through the
   match (missing lines kept as returned for rectification); per-
   employee status table after the read. Audit names the layout.
8. Registry test ADDED lists (area, section, 2 reducers, state key
   `bankChan`, slices 17); leak routes regenerated
   (`e2e/leak-routes.d/bankchan.json`, tenant lists).
9. Web unit tests `bankchan-rules.test.ts`, `bankchan-render.test.tsx`
   pass; `flow-render`, `runflow-rules`, `kernel-registry`,
   `module-state` pass.
10. E2E spec `e2e/bank-channel.spec.ts` written and added to the
    `payables` shard. NOT yet run.

## REMAINING
1. Run the e2e spec alone, desktop and phone, against a preview on
   port 4314; fix what fails (likely: IT route guard text, Hide amounts
   toggle wording).
2. `pnpm e2e:shard verify`.
3. Full gates: `pnpm lines`, `pnpm -r typecheck`,
   `cd apps/web && npx vitest run tests/unit`, API tests
   (`packages/api/tests/payment-channel.test.ts`).
4. Final doc `docs/verification/bank-channel-2026-11-30.md`.
5. Not planned: API routes for supplier batches / result lines.

## Exact next step
```
cd /home/user/wt-chan/apps/web
flock /tmp/heavy.lock pnpm exec vite build
pnpm exec vite preview --port 4314 &   # background
E2E_BASE_URL=http://localhost:4314 flock /tmp/heavy.lock \
  npx playwright test e2e/bank-channel.spec.ts --workers=1 --trace off
```

## Test commands
- `cd packages/engine && npx vitest run tests/payment-match.test.ts tests/payment-channels.test.ts`
- `cd apps/web && npx vitest run tests/unit/bankchan-rules.test.ts tests/unit/bankchan-render.test.tsx tests/unit/flow-render.test.tsx tests/unit/kernel-registry.test.ts`

## Failing tests
None known among those run. Full web unit suite and e2e not run yet.

## Decisions
- Salary send reuses the pay run's own `rf-submit`/`rf-result` (no
  fork); supplier sends live in the `bankChan` slice. Result lines are
  never stored: they follow from batch + layout + stored rule.
- A line missing from the result is not assumed paid: it is stored as
  returned with a reason, so the existing rectification path applies.
- Unexpected lines are shown only; they never touch the run.
- No module-level `let`/`var`, so module-state.test.ts is unchanged.
- Commit trailers follow the session's system attribution (Opus 5.5,
  session_01VEtrwigQ2xM7iHz5FoBYmq) rather than RULES.md's Sonnet
  lines; the controller may rewrite at merge.
