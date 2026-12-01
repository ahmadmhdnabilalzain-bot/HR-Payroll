# Controller handover, 1 December 2026

Read this first. It is written so that a new session, on another account,
carries on without the owner repeating anything. The append-only project
ledger is LEDGER.md at the repo root (section 25 is the latest). This file is
the working summary; where they differ, LEDGER.md and the owner's latest
words win.

## 1. What this project is

MubinFlow: a pnpm monorepo. apps/web is a React 19 + Vite demo; packages
include engine, wps, contract, api and demo-data. The owner sells it to a UAE
bank client that uses Keka today and complains about it. The owner builds the
rest of the product from another account over the next weeks; the bank takes
at least a month to start.

## 2. Where the live site stands (stage 1)

- Render static site: srv-dc3urhajnfac73avp20g (hr-payroll-demo-site-223y).
  URL: https://hr-payroll-demo-site-223y.onrender.com
- Tracked branch: claude/quirky-wozniak-b7xkvr. Auto-deploy is OFF (keep it
  off: the owner asked for one deliberate deploy per stage, with a smoke test).
- LIVE NOW: deploy dep-dc7cffk9v7es73b30trg at commit d2fe5f364 (second
  stage-1 deploy, 1 Dec 2026, about 13:10 on the machine clock). It is a
  fast-forward of the tracked branch from ec5f6ed54 (first deploy,
  dep-dc75f3s0916s73el1r1g, now deactivated). Status live, HTTP 200.
- Live smoke on d2fe5f364 (run from this session against the live URL):
  CSP and route smoke, hr and gm, 17 routes each, 6 PDF downloads, opening
  film: zero violations. Figure smoke as hr and gm: 933,730.94, 938,680.94,
  908,430.94, 25,300.00 and 191,702.27 present; home "Waiting for a decision
  4" present; zero console or page errors; zero HTTP >= 400. The hiring totals
  and "2 stop pay" were not on the routes the smoke opened; they are covered
  by the golden shard, which passed on this exact commit with every figure
  line unchanged.
- Gating on d2fe5f364 (fresh clone, no stale server): build, CSP check, lines,
  typecheck, hr and gm leak shard 14 of 14, golden 2 of 2, full unit suite
  590 of 590 files (agent run on the same commit).
- Headers (owner said "sync"): the Render API cannot trigger a blueprint sync
  (it only lists syncs; the last one was 26 Nov). So the two missing headers
  were added directly to the demo site with POST /v1/services/
  srv-dc3urhajnfac73avp20g/headers (ids hdr-dc7chb0m7kps73dus7sg Content-
  Security-Policy and hdr-dc7chb6k1f9s73dc2b80 Permissions-Policy, path /*,
  values copied from render.yaml). HSTS from render.yaml (max-age=31536000)
  was deliberately NOT added: the platform already serves the stronger
  strict-transport-security: max-age=315360000; includeSubdomains; preload.
  Verified with curl -I, then the live CSP smoke (hr and gm, 17 routes, 6 PDF
  downloads, opening film: zero violations), the figure smoke and zero
  console and HTTP errors, all with the headers enforced.
- To undo the headers if ever needed: DELETE /v1/services/<srv>/headers/<id>
  for those two ids (do not use PUT, it replaces the whole list). The blueprint
  exs-dc3urcui0phs738l6ol0 itself is still not synced and auto-sync is off. If
  anyone syncs it from the dashboard later, re-check the headers list for
  duplicates.
- Rollback target: commit 7744898, deploy dep-dc4ip27f3r2c73bhkt9g.
- Candidate branch: claude/stage1-candidate (the deployed commit plus the
  handover and ledger updates made after the deploy). Local worktree was /tmp/wt3, branch stage1.
- Build command on Render: corepack enable && corepack prepare pnpm@10.28.0
  --activate && pnpm install --frozen-lockfile --filter "@payroll/web..." &&
  pnpm --filter @payroll/web build. Publish ./apps/web/dist.
- Verified on a clean clone at ec5f6ed54: build, CSP check (zero violations,
  roles hr and gm, 17 routes each, 6 PDF downloads, opening film), lines check
  (max 80), unit suites (books-opening failed once under load, passes alone).

## 3. First things to do

1. Read the deploy: GET https://api.render.com/v1/services/
   srv-dc3urhajnfac73avp20g/deploys/dep-dc75f3s0916s73el1r1g. Render
   credentials are injected by the proxy for api.render.com; never ask the
   owner for keys.
2. Live-address smoke test (a script live-smoke.mjs exists only on branches
   claude/gate-run6-b and claude/stage2-perf; it is not tracked on stage 1).
   Load the live URL as hr and gm, open the main routes, and check: no console
   errors, no failed requests, headline figures present (section 6).
3. Only if clean: share the link with the owner ("zero errors at deployment
   when you share the live link"). If red: roll back by deploying 7744898
   (Render dashboard or API: create a deploy of that commit) and tell the
   owner plainly.
4. Blueprint sync / headers: DONE on 1 Dec 2026 by adding the headers
   directly, see section 2 ("Headers"). Nothing left to do here.
5. Tell the owner the result in short plain text.

## 4. Binding rules from the owner (do not break)

Deployment and Render
- Never deploy, push to the tracked branch or sync without the owner's plain
  words. The owner has said "deploy" for stage 1; later stages need a new yes.
- Only hr-payroll-* resources. NEVER touch manar-erp (srv-dbt3bcoae00c739i42gg)
  or the crons crn-dc2lkpek1f9s738cub4g and crn-dc24gqk9v7es73c8hfkg. Do not
  touch qdt-hub-preview. A Render "project" is only a folder.
- Never push red into integration lines. Sessions push only to their own
  branches. Never open a pull request unless the owner says "open the pull
  request".
- Never ask the owner for passwords, keys or tokens. Decide technical
  questions yourself; ask only business choices.
- When stuck with a tool: search GitHub, consult the advisor, and only then
  ask the owner (a rule for the owner's whole account).
- Consult the advisor before sharing PDFs with the owner.

Product language and code
- UAE only. British spelling. Never the word "approved" (use sign off, book,
  decline). Fictional data only. No prices, no promised dates, no compliance,
  certification or authority-acceptance claims.
- Never name Keka or competitors in product, demo or marketing videos. The
  one exception is the sales PDF, which may name Keka only.
- Lines at most 80 characters. Type tokens 12/13/15/17/22/28/56 px. 44 px tap
  targets. Hover only inside @media (hover:hover). Money in integer fils.
  Hide amounts must mask all money. No Date.now() or new Date() outside
  main.tsx.
- Tests: never weaken, skip or delete; never add allow entries; update an
  expectation only to equally specific current wording; run a security check
  on any "seat cannot open page" assertion.

## 5. Owner decisions taken (all remain in force)

- Firefox is ignored (Chromium and WebKit only). 3G and slow 4G are not a bar
  (the UAE is on 5G and 4G).
- Two-stage deploy. Stage 1 is the small safe candidate (live now, subject to
  smoke). Stage 2 is later: performance code-splitting and 320 px fixes.
  Release candidate 2 (subscriptions, manufacturing, marketing, ERP port 1)
  stays out of both stages.
- Scope for films: the bank main film plus six reels; the overview film is
  dropped; "7" was a typo. Brand pronunciation: "MUE-bin Flow".
- Video generation is PAUSED here. The owner generated 24 retake clips in a
  claude.ai chat (the Higgsfield unlimited trial works only in claude.ai or
  ChatGPT, not through Claude Code; trial ends 3 Dec 14:50 UTC; the balance
  seen through the MCP is 10 credits). The owner decides on any upgrade.
- Sound library: CC0, 29 WAVs, branch claude/wip-film-final 139b57b5.
- Owner's "ledger" means LEDGER.md. The build list is also in
  docs/sales/BUILD-LEDGER.md (branch claude/deal-kit-stage1).

## 6. Headline figures that must never change

- Net pay 933,730.94; gross 938,680.94; file 908,430.94 with 25,300.00 held.
- October against September: minus 19,669.06 (use the true minus sign U+2212).
- Leaver 191,702.27. HR "Waiting for a decision": 4.
- Hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00.
- "2 stop pay and 6 to check". PR-0001 journal 938,680.94.
Any change that moves these is a stop.

## 7. Fix branches and their state

Merged into stage 1 (ec5f6ed54): fix9-deadhome (Home "Other changes" row is
now a link to the Reports variance page; cb620e2ef), fix11-time (specs only),
fix12-core (leave picker spacing so the accessible name holds what is seen,
plus specs), fix13-intel (specs: signer wording, compact counts),
fix14-people (hiring record "Next" line for the one-step chain, plus held-pay
and IT wall specs), fix15-reports (specs). Earlier merges: page-frame fix
(Group view / Add employee overlaps), what-if overflow CSS, blank-page fixes
(read-only lists), stale test fixes, tenant isolation test fixes, demo-data
note count.

Still open (were running when this was written; check
claude/fix16-dead and claude/fix17-uiconf exist and what they hold):
- fix16-dead: no-dead-clicks walk, quarters 1/4 and 2/4 with
  --project=desktop. Known dead elements: #/intel/emirati-records "Waiting for
  a second person" tile; #/pos "Discounts waiting 0"; #/ledger/expense-map
  CLM rows; #/people/emp-001 "Role record"; #/otherpay link to
  #/pay-run/commission lands on "Sales commission is not on for your company";
  a second Home element. (Quarters 3/4 and 4/4 are vacuous by design: the
  walk skips the phone project.)
- fix17-uiconf: ui-conformance shard; sales_manager and service_manager
  "screens keep the checklist" wait for a menuitemradio and time out.
- Remaining specs from fix11-time that were still failing for load:
  shift-rotation (desktop and phone), shifts, clock, billing and others.
  Re-run on a quiet machine to confirm.
- Golden text regeneration (golden-text.spec fails for hr and gm because
  blank-page fixes added lines such as "Who you can ask", "Pay months",
  "October/November 2026: no run started yet", "N on the roster, no minimum
  set"). Do ONE regeneration, with proof the headline figures are unchanged
  (procedure in docs/verification/golden-regeneration-wave9.md).
- Not confirmed clean (crashed or timed out under load, not code failures):
  the hr leak-bank-hidden test "no amount shows while hidden: hr" crashes the
  browser on the unmodified base as well; run it alone on a quiet machine.
  Also the full reports shard, full people shard, full intel shard and
  time shard (typecheck passes). WebKit devices.spec fails where WebKit is not
  installed.
- Gate B (session_01MHFn2tkroS8HckUvZy62n1) finished part (a): hr and gm at
  1366x768, 1280x720, 1440x900, every route, 3,312 loads, zero findings, on
  1b64ab4b9. It was adding a control-overlap check and running the 33-row
  demo path and a performance table. Ask it for its final report.

## 7a. Lessons from the last day (do not repeat)

- A STALE PREVIEW SERVER can make shards test the wrong build. The shard
  script prints "server: reusing http://localhost:4173" for any listener, and
  --rebuild does not change what that server serves. Before every e2e run,
  check that nothing else is on the port (ss -ltnp) and that the listener's
  cwd is your own worktree's apps/web. An earlier golden regeneration (wave 10)
  probably ran against another worktree's build; wave 11 fixed it. TODO for
  stage 2: make the shard check that a reused server serves this worktree.
- The hidden-amounts leak walk waits 120 ms after a route change before its
  first scan, so a lazily loaded route can be scanned while it still says
  "Loading". A green leak shard therefore does not fully cover lazy routes.
  TODO for stage 2: wait for the route to settle before the first scan.
- #/desk/building shows energy in kWh as bare 4-digit numbers; they are not
  money. They now sit beside their "Why this figure" button so the scan lets
  them through. In Arabic the scan would still flag them (the scan only runs
  in English). A kWh unit in moneyScan would be the clean fix.
- The container restarted twice and background runs died; use short runs and
  re-start them. Git and /tmp files survived.
- Do not commit node_modules symlinks (one slipped into fix17 and was
  removed) or e2e-progress artefacts; run git status before each commit.
- Other open items found: ui-conformance audit rows for sales_manager and
  service_manager (grant seats nobody holds in the demo, so the role menu
  never offers them) were probably measured as HR before; these four seats are
  not covered by any gate. Arabic org chart "N in the team" lines still show
  English. Gate B overlap hits (about 18 spots on pay-run fines, team org,
  reports, hirepol, comp-plan, setup packs, dashboard-exec) were not checked
  one by one. CPU 4x Home load is about 4.0 to 4.4 s against the 4 s budget;
  the single 9.7 MB route chunk is the lever (stage 2).
- Shards not re-run on the final head (run them on a quiet machine, own
  server): core, reports, people, time, intel, ui-conformance, nodead-clicks
  quarter 1 (desktop), fail-open, blank ratchet, devices (WebKit). The leak
  shards for najma, mirsal and elnilein were not run after the last fixes.

## 8. Test infrastructure (what a new session must know)

- E2E shards: apps/web/scripts/e2e-shard.mjs and e2e-shards.mjs. Quick group:
  core, pay, people, requests, time, intel, reports, ui-conformance, setup,
  sweeps, session, resign, bulk, ledger, payables, einvoice, crm, helpdesk,
  warnings, contracts, pos, security-platform, people-core, golden, devices,
  scenarios. Walks: nodead-bell, clicks, dashboards, home; leak-*; blank-*.
  Fail-open: role by phone/desktop (spec failopen.spec.ts, FAILOPEN_* env).
  Blank ratchet: e2e/blank-pages.spec.ts plus e2e/blank-allow.ts (a page is
  blank if it has no rows and under 300 characters of its own text, 80 if it
  has no empty state). Playwright --workers=4 passes through; use
  --shard=i/n to split.
- CSP check: node apps/web/scripts/csp-check.mjs --port NNNN (use a fresh
  port; a leftover preview on 4399 caused EADDRINUSE before).
- The container has 4 CPUs. Load has been 35 to 70 with 40+ sessions out, a
  kernel out-of-memory kill occurred, and the weekly usage warning is showing.
  Test results under that load are provisional: crashes and 30 s timeouts are
  not code failures but are also not passes. Do not start more test-running
  sessions in parallel; run shard groups one at a time.
- Subagents repeatedly re-sent identical final reports; ignore repeats, and
  stop the agent with TaskStop if it keeps doing it.
- A symlinked node_modules from another worktree makes @payroll/* resolve to
  the other worktree's packages. Use a real install (pnpm install
  --frozen-lockfile) per worktree.

## 9. Stage 2 (after stage 1 is stable)

- claude/stage2-perf: code-splitting. First load went 2.9 MB to 1.9 MB
  compressed; CPU 4x slowdown home 4.0 s (budget 4 s; stage 1 measured 4.2 s).
  Needs decisions on Arabic lazy-load and English split.
- claude/stage2-narrow (dc0f3fcc): 320 px shell fixes (top-bar overflow at
  320 px remains).
- ux-implement and the remaining items; corporate tax register not tied to
  the ledger yet.
- Then release candidate 2.

## 10. The sales PDF (one PDF, ten pages)

Final owner instruction: ONE PDF, exactly 10 pages A4, a sales pitch for the
bank client. The salesman hands it over and reads it to prepare.
- Built from branch claude/deal-kit-stage1 (latest 2474bc9f):
  docs/sales/pdf/MubinFlow-vs-Keka.pdf; source docs/sales/pdf-src/features.json
  (273+ records) with build_vs.py, keka_search_terms.py; outputs
  docs/sales/BUILD-LEDGER.md and docs/sales/keka-matrix-final.md.
- Checkbox comparison with a one-line description per capability. No demo-data
  examples. Every Keka feature (India and UAE pricing pages, all plans,
  add-ons, integrations) appears unless it does not apply in the UAE (India
  only: PF, ESI, LWF, TDS, Form 16, employee tax, GST).
- Long "Where MubinFlow goes further" section (pages 2 to 4). Every MubinFlow
  row is ticked; rows not live in the demo link are tick-asterisk with the
  footnote "* Delivered in the system you receive at handover; not shown in
  the demonstration link today."
- NO counts or totals anywhere ("you will never know total capabilities at
  handover"). No marketing, no manufacturing. Nothing says "still building";
  it says "available at handover". HR includes PRO. Includes Payroll Depth and
  Time Extras. Compare against Keka only (ignore Bayzat).
- Every page with the Keka column carries: "Keka column: capabilities
  described on Keka's public product pages and help centre, read on 1
  December 2026. An empty cell means not found there; your plan or add-ons may
  differ."
- The earlier interim PDFs (MubinFlow-what-it-gives-a-bank.pdf and
  MubinFlow-compared-with-Keka.pdf) are superseded; the owner said replace
  them.
- The PDF was sent to the owner on 1 Dec. It should be held until the deploy
  is live.
- Keka research truth: Keka does describe appraisals, 360, calibration, OKRs,
  improvement plans (the owner believed it did not; he was told). Real gaps in
  Keka's published material: general ledger and trial balance, bank
  reconciliation, purchasing and stock, contracts register, fleet,
  tamper-evident audit chain, a second step before money actions, a read-only
  outside auditor seat (Keka has custom roles; asked as a question), PRO case
  workflow. Sources: docs/sales/keka-matrix-final.md, branches
  claude/keka-research-a (4ca4048a) and claude/keka-research-b (dc3c5802);
  help-centre corpus of 2,429 articles read through Keka's public Zendesk JSON;
  keka.com marketing pages sit behind Cloudflare and were not bypassed.
- About 75 Keka cells rely on pricing or product pages, not help articles; the
  owner may check them by hand.
- Salesman guide Markdown files 01 to 07 are in docs/sales (07 holds what not
  to click).

## 11. The build list (the owner builds these from another account)

Marked with an asterisk in the PDF; status per row is live, handover (built,
not in the demo) or planned (not built). Roughly 273 capabilities: about 230
live, 8 handover (plus 5 moved), about 35 planned; 48 asterisk rows. Never put
these counts in anything the client sees.
Top priorities (planned):
1. IP address allow-list (P1, S).
2. Live biometric reader sync (P1, M).
3. Live job boards: LinkedIn, Bayt, GulfTalent, Indeed (P1, M).
4. Microsoft 365 and Google directory sync (P1, M).
5. Pension contributions in the pay run for UAE nationals (P1, M).
6. Performance improvement plans (P1, M).
7. Pre-boarding (P1, M).
8. Accounting connectors, QuickBooks to Dynamics (P1, L).
9. Continuous feedback (P2, S).
10. Custom hiring stages (P2, S).
Handover group on PDF page 4 ("Delivered at handover"): succession planning,
talent pools, recurring journals, group view, bonus pool drafts, remittance
split, direct bank payment, UAE Pass sign-in, WhatsApp and SMS notices,
e-invoicing provider exchange.
Rows that depend on third parties, not only on building: job boards, UAE Pass,
biometric vendors, accounting connectors, government portals, SMS and WhatsApp
providers. The owner decides those.
To flip a row to live: set mubinflow_status to live in features.json and
rebuild with build_vs.py.

## 12. Film and video (paused here)

- Handovers: docs/marketing/video/HANDOVER.md (claude/wip-film-final
  1f9a58d2f); media/launch-film-v3/reelsA/HANDOVER.md (claude/wip-film-reels-a
  983e4fd6); reelsB/HANDOVER.md (claude/wip-film-reels-b baa49c7df).
- Footage: 24 retake clips on claude/footage-retakes (eb241c47a; table
  /tmp/hf_clips.tsv may be gone). The brief the owner pasted into the
  Higgsfield chat was in the scratchpad (higgsfield-footage-chat-brief.md);
  it lists every clip id, prompt and the STYLE and LOCKED-OFF blocks.
- Scope: bank main film plus six reels. No competitor names in any video.
  Pronunciation "MUE-bin Flow". The owner continues from another account; the
  Higgsfield trial ends 3 Dec 14:50 UTC and only generates inside claude.ai or
  ChatGPT.

## 13. Branch and evidence map

Gate and verification reports live under docs/verification/ on branches
claude/gate-run6-*, gate-run7-*, gate-run8-*, final-f-*, final-q1 to q6,
final-n1 to n4, final-w1. Fix branches: claude/fix5-groupview to fix17. Deal
kit: claude/deal-kit-stage1. Stage 2: claude/stage2-perf, claude/stage2-narrow.
Wrong-direction notes: the Render blueprint explanation was corrected once
(it only affects the demo site); earlier PDF claims "Keka lacks X" were
removed; unbuilt features may be ticked only with the asterisk disclosure.

## 14. Owner working style (so nobody has to repeat it)

- Complete every requested task before replying; do not stop to ask "should I
  continue". Take initiative on obvious improvements. Challenge weak ideas with
  evidence and a better alternative. Be direct, short, plain text; prioritise
  by impact; separate facts from assumptions.
- Use more sub sessions only when they add real capacity: the machine is
  CPU-bound, so extra test-running sessions slow everything down.
- Check on sub sessions about every four minutes while work is running.
- The owner is tired of the long run of bugs: keep reports short, finish
  things, and prefer shipping a safe candidate with a rollback over waiting
  for a perfect one.
