STATUS: COMPLETE

Commit tested: 5dfa9695 (branch claude/integration-s2, fast-forwarded from 04efb9f3 to origin tip before the run)
Command: `pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=2/10` (with E2E_BASE_URL=http://localhost:4173, preview server from `node scripts/e2e-shard.mjs serve`)
Exit code: 1 (from the log's `exit=` line)

Counts:
- passed: 148
- failed: 1
- skipped: 0
- did not run: 0
- duration: 29.0m

Failing tests:

1) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › gm: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
   Error: 2 of 453 links
   #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
   #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"
