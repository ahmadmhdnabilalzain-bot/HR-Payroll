# Worker rules for MubinFlow build sessions (controller, 1 Dec 2026)

You are a worker session. A controller session REVIEWS your diff. Review
notes arrive as messages from the controller; applying them, committing and
pushing to YOUR OWN branch is part of your task (pre-authorised by the
owner).

## Start
1. Read docs/CONTROLLER-HANDOVER-2026-12-01.md fully (sections 4, 6, 7a, 8
   are binding) and the last "section 25" of LEDGER.md.
2. `pnpm install --frozen-lockfile` (a real install; never symlink
   node_modules). `git checkout -b <YOUR BRANCH>`.
3. Read your rows in the build list: `git fetch origin
   claude/deal-kit-stage1 && git show
   FETCH_HEAD:docs/sales/BUILD-LEDGER.md` (the notes column says which
   module to read first). Read the nearest existing module and copy its
   pattern (module manifest, nav registry apps/web/src/nav/areas, demo
   state, i18n en and ar, unit tests, e2e spec, explain drawer, audit
   entries).
4. OWNER'S PERMANENT ACCOUNT RULE: every sub-session and every sub-agent
   runs on Haiku 5.5 at MEDIUM effort, always. When you start a sub-agent,
   set model "haiku" (and medium effort where the tool lets you). Never
   start a sub-agent or session on another model. Use parallel haiku
   sub-agents for reading and editing disjoint files. Only ONE process in your session runs tests at a time
   (Playwright --workers=1 --trace off).

## Hard rules (breaking one fails the task)
- Push ONLY to your own branch. Never push to claude/quirky-wozniak-b7xkvr
  (deployed), claude/stage1-candidate or any other branch. No pull
  requests. Never deploy, never call Render, never touch manar-erp or
  qdt-hub-preview.
- Tests: never weaken, skip or delete a test; never add allow-list entries
  (e2e/blank-allow.ts and the like); never edit e2e/golden/*.txt; update an
  expectation only to equally specific current wording; add a security
  check for every "seat cannot open page" rule you create.
- Headline figures must not move (a change that moves one is a STOP: report
  it): net 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00
  held; October against September minus 19,669.06 (true minus U+2212);
  leaver 191,702.27; HR "Waiting for a decision" 4; hiring totals
  1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00; "2 stop pay and 6 to
  check"; PR-0001 journal 938,680.94.
- NEW FEATURES MUST NOT CHANGE THE DEFAULT DEMO STORY: put each feature
  behind a Setup switch that is OFF by default, or on new routes. If a new
  navigation entry or label adds visible text on a page the golden walk
  reads, do NOT edit the golden files: list the added lines in your report
  (the controller regenerates goldens with figure proof).
- Third parties: where a feature needs an outside service (a job board, a
  directory, a bank, a device vendor, a signature or messaging provider),
  build the whole feature against ONE interface with a clearly labelled
  "Demo" connector that produces realistic fictional traffic, plus a
  connector registry page. Never call a real outside service; never claim a
  vendor certified or endorses it; say "Demo connector" on screen.
- Product language: UAE only; British spelling; never the word "approved"
  (use sign off, book, decline); fictional data only (Zarqan Demo Bank); no
  prices, promised dates, compliance, certification or authority-acceptance
  claims; never name Keka or any competitor in product code or tests.
- Code: lines at most 80 characters (`pnpm lines`); type tokens
  12/13/15/17/22/28/56 px; 44 px tap targets; hover only inside @media
  (hover:hover); money in integer fils through the Money component; Hide
  amounts masks all money; the IT seat sees no pay; no Date.now() or new
  Date() outside main.tsx (use the demo clock); every new string in English
  and Arabic (same placeholders); motion fail-open via ui/safeAnimate.ts.
- Do NOT restyle screens or invent a new look: use the existing shared
  templates in apps/web/src/ui and ui/templates (another session is
  redesigning the visuals and will restyle everything later).
- Every action writes an audit entry; every figure has "Why this figure";
  no dead clicks (shared RowLink/useRowLink); new module-level state is
  registered in tests/unit/module-state.test.ts; new modules in the
  kernel-registry lists; each new e2e spec is added to a shard in
  apps/web/scripts/e2e-shards.mjs (`node scripts/e2e-shard.mjs verify`).
- Before EVERY e2e run: use your own port (E2E_PORT, never 4173), check
  with `ss -ltnp` that nothing else is on it and that the server serves
  THIS checkout's build.
- Do not commit node_modules, e2e-progress, test-results, dist or other
  artefacts; run `git status` before each commit.
- If the permission system refuses an action, do not work around it:
  report it.

## Done means
`pnpm lines`, `pnpm -r typecheck`, `cd apps/web && npx vitest run
tests/unit` and the package tests you touched all pass; your e2e specs pass
alone on desktop and phone; the `golden` shard still passes with the files
untouched (or you listed the added lines); `leak-bank-hidden` passes; you
wrote docs/verification/<branch-name>-2026-12-01.md (what was built,
routes, switches, tests, what remains); your branch is pushed. Then send
the controller ONE message (send_message to the parent session "@parent"),
under 200 words: branch, last commit, features built with their routes and
switches, test output tails, golden lines added (if any), what you could
not do. Then wait for review notes.
