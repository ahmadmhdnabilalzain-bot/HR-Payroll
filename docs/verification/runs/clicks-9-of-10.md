STATUS: COMPLETE

Commit tested: 5dfa9695 (claude/integration-s2, "Contract: route count is 538 on the combined line")
Command: pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=9/10 (run from apps/web with E2E_BASE_URL=http://localhost:4173 and E2E_RUN_ID from e2e-progress/dist-stamp.json)
Exit code: 1 (Playwright exit; the log's last line is "exit=1")
Counts: passed 148, failed 1, skipped 0, did not run 0 (149 tests)
Duration: 30.5m (Playwright's own report)

Failing tests:

[desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, gm: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
  Error: 2 of 453 links
  #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
  #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"
