STATUS: COMPLETE

Commit tested: 5dfa969571714c8a04a435d9074f01bd98e57d5d (branch claude/integration-s2, checked out detached)
Command: pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=3/10 (cwd apps/web, E2E_BASE_URL=http://localhost:4173, preview server from `node scripts/e2e-shard.mjs serve`)
Exit code: 1 (from `echo exit=$?`; the wrapper notification reported 0, the recorded echo says 1)
Duration: 22.5m (Playwright summary)

Counts (149 tests in shard 3/10):
- passed: 144
- failed: 5
- skipped: 0
- did not run: 0

## Failing tests

1. it: every link on the role's pages opens a page [assist+config-versions+devices+directory-sync+doc+docread]
   Error: 2 of 64 links
   #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
   #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"

2. it: every link on the role's pages opens a page [home+intel+intranet+it]
   Error: 1 of 83 links
   #/home -> #/setup/connections/hooks: "This page does not exist"

3. it: every link on the role's pages opens a page [monitor+notify-cards+notify-email+okr]
   Error: 1 of 83 links
   #/monitor/rules -> #/setup/connections/hooks: "This page does not exist"

4. it: every link on the role's pages opens a page [setup 1/2]
   Error: 1 of 88 links
   #/setup/more/whatsapp -> #/setup/connections/hooks: "This page does not exist"

5. najma, hr: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
   Error: 2 of 454 links
   #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
   #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"
