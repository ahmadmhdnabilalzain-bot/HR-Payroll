STATUS: COMPLETE

Commit tested: 5dfa9695 (Contract: route count is 538 on the combined line), branch claude/integration-s2
Command: E2E_BASE_URL=http://localhost:4173 E2E_REUSE=1 pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=5/10
Exit code: 1
Counts: passed 146, failed 3, skipped 0, did not run 0 (149 total)
Duration: 24.1m (wall clock 1447s)

Failing tests:

1) [desktop] e2e/no-dead-clicks.spec.ts:484:3 › najma, it: every link on the role's pages opens a page [assist+config-versions+devices+directory-sync+doc+docread]
   Error: 2 of 61 links
   #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
   #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"

2) [desktop] e2e/no-dead-clicks.spec.ts:484:3 › najma, it: every link on the role's pages opens a page [home+intel+intranet+it]
   Error: 1 of 80 links
   #/home -> #/setup/connections/hooks: "This page does not exist"

3) [desktop] e2e/no-dead-clicks.spec.ts:484:3 › najma, it: every link on the role's pages opens a page [monitor+notify-cards+notify-email+okr]
   Error: 1 of 83 links
   #/monitor/rules -> #/setup/connections/hooks: "This page does not exist"
