STATUS: COMPLETE

Dead-click link walk, shard 7 of 10 (`e2e/no-dead-clicks.spec.ts --shard=7/10`)

- Branch checked out: claude/integration-s2 (run from a detached HEAD at this commit)
- Commit tested: 5dfa9695 (Contract: route count is 538 on the combined line)
- Command: `E2E_BASE_URL=http://localhost:4173 pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=7/10`
  (E2E_BASE_URL set so the config reuses the preview server from `node scripts/e2e-shard.mjs serve`)
- Exit code: 1 (Playwright; the wrapper reported 0)
- Counts: passed 148 / failed 1 / skipped 0 / did not run 0
- Duration: 27.4m

## Failing tests

### mirsal, gm: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]

Error: 2 of 453 links
```
#/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
#/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"
```
