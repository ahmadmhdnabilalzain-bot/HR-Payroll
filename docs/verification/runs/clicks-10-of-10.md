STATUS: COMPLETE

Commit tested: 5dfa9695 (Contract: route count is 538 on the combined line), the detached checkout matching origin/claude/integration-s2. The local claude/integration-s2 branch is ahead at 04efb9f3 and was not tested.
Command: E2E_BASE_URL=http://localhost:4173 pnpm exec playwright test --trace off --project=desktop --workers=1 --global-timeout=6000000 e2e/no-dead-clicks.spec.ts --shard=10/10 (preview server from `node scripts/e2e-shard.mjs serve`)
Exit code: 1
Counts: passed 144, failed 5, skipped 0, did not run 0 (149 total)
Duration: 22.8m (Playwright)

Failing tests:

1) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, it: every link on the role's pages opens a page [assist+config-versions+devices+directory-sync+doc+docread]
    Error: 2 of 64 links
    #/directory-sync/setup -> #/directory-sync/run: "directory-sync is not on for your company"
    #/directory-sync/setup -> #/directory-sync/log: "directory-sync is not on for your company"

2) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, it: every link on the role's pages opens a page [home+intel+intranet+it]
    Error: 1 of 83 links
    #/home -> #/setup/connections/hooks: "This page does not exist"

3) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, it: every link on the role's pages opens a page [monitor+notify-cards+notify-email+okr]
    Error: 1 of 83 links
    #/monitor/rules -> #/setup/connections/hooks: "This page does not exist"

4) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, it: every link on the role's pages opens a page [setup 1/2]
    Error: 1 of 101 links
    #/setup/connections/keys -> #/setup/connections/hooks: "This page does not exist"

5) [desktop] › e2e/no-dead-clicks.spec.ts:484:3 › elnilein, it: every link on the role's pages opens a page [setup 2/2]
    Error: 1 of 66 links
    #/setup/more/whatsapp -> #/setup/connections/hooks: "This page does not exist"
