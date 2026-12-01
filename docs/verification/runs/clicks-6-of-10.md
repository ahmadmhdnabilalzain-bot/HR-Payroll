STATUS: COMPLETE

Dead-click link walk, shard 6 of 10 (`e2e/no-dead-clicks.spec.ts --shard=6/10`, project desktop, workers 1)

- Commit tested: 5dfa969571714c8a04a435d9074f01bd98e57d5d (checkout HEAD, detached; branch claude/integration-s2 per the request)
- Exit code: 1
- Counts: passed 146, failed 3, skipped 0, did not run 0 (149 tests in the shard)
- Duration: 26.6 min (Playwright summary)

Failing tests (log lines copied as printed):

1. [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › najma, it: every link on the role's pages opens a page [setup 1/2]
   Error: 1 of 101 links
   #/setup/connections/keys -> #/setup/connections/hooks: "This page does not exist"

2. [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › najma, it: every link on the role's pages opens a page [setup 2/2]
   Error: 1 of 66 links
   #/setup/more/whatsapp -> #/setup/connections/hooks: "This page does not exist"

3. [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › mirsal, hr: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
   Error: 2 of 453 links
   #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
   #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"

Not changed: no product code, e2e/golden, or allow lists were edited. Server stopped after the run.
