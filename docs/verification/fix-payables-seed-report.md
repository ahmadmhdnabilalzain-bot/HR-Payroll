STATUS: DONE: reproduced and fixed

# Payables property failure, seed -348361370, path 128:5:6:6:10:13:14

## Property tests found (payables)
- apps/web/tests/unit/payables-rules.test.ts: four fc.assert calls
  ("lines plus VAT", "shares add to VAT", "total is the sum of the
  bills", "holds the invariants over any run of steps", numRuns 200).
- packages/engine/tests/ledger-bill.test.ts (one property).
- packages/engine/tests/payment-match.test.ts (one property; bank
  payment-batch results, borderline for payables).
- Out of scope: packages/api/tests/payment-package-props.test.ts
  (payroll SIF/WPS).

## Which one failed
"holds the invariants over any run of steps" (numRuns 200). Run index
128 is only reachable with more than 128 runs, so this was the only
candidate. The seed and path reproduce it. Replaying with the path on
"total is the sum of the bills" reports "Unable to replay": that path
belongs to the other property, so it is an artefact, not a failure.

## Counterexample (plain words)
Bills 1 and 2 are booked. Four steps: create a batch with both bills;
decline it; take bill 1 back for review; undo the declined batch.
The undo succeeds, so the batch returns to "waiting" while bill 1 is
"waiting" and no longer booked. Signing off and paying that batch then
marks bill 1 paid without anyone signing off bill 1 again.

## Code or property?
The code was wrong. The asserted rule ("a bill in a live batch is a
booked or paid bill") is a real control requirement: the second person
must sign off every bill that is paid. The property was not changed.

## What changed
- apps/web/src/payables/state.ts: pay-batch-undo keeps a declined batch
  closed while any of its bills is not booked, or is held by another
  batch.
- apps/web/tests/unit/payables-rules.test.ts: new example test "a
  declined batch stays closed while a bill in it is taken back" with
  fixed fils: bill 1 is 105 000 (100 000 + 5 000 VAT), bill 2 is 73 500
  (70 000 + 3 500 VAT), batch total 178 500. It checks the refused undo
  leaves state unchanged, then the reopened batch pays exactly 178 500.
- No property was changed. The temporary seed/path copies were removed.

## Runs
- Fresh seeds, 20 rounds: apps/web payables-rules.test.ts and engine
  ledger-bill and payment-match. All 40 runs exit 0.
- Replay of seed -348361370 with path (temporary copy): engine
  ledger-bill 29/29 pass, payment-match 22/22 pass; payables-rules
  passes all properties except the artefact above.
- Before the fix, the replay failed the invariant property with the
  counterexample above.

## Checks (exit codes)
- pnpm install --frozen-lockfile: 0
- pnpm -r typecheck > /tmp/tc.log: 0
- rm -rf apps/web/e2e-progress: 0
- pnpm lines: 0 ("line length ok (max 80)")
- apps/web payables unit files (9 files, 108 tests): 0
- packages/engine not changed, so its full suite was not run.

## Not verified
- The e2e suite was not run. I checked by reading the code that no
  seeded demo batch is declined, so the default demo figures should
  not move. This is not yet confirmed by a run.
- Branch: created from the checkout 5dfa9695, which is ahead of the
  remote-tracking claude/integration-s2 (04efb9f3).
