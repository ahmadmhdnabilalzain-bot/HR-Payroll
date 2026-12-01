STATUS: COMPLETE

Commit tested: 5dfa969571714c8a04a435d9074f01bd98e57d5d (branch claude/integration-s2, "Contract: route count is 538 on the combined line")
Command: pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=4/10 (with E2E_BASE_URL=http://localhost:4173, preview server from `node scripts/e2e-shard.mjs serve`)
Exit code: 1
Duration: 28.4m (Playwright summary)

Counts:
- passed: 148
- failed: 1
- skipped: 0
- did not run: 0
- total: 149

Failing tests:

najma, gm: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
  #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
  #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"
  (Error: 2 of 454 links)
