# Independent full code review (bank-grade, read-only)

- Reviewed commit: `b2cd6f154f7b58818a5a244ea7b9fabfe0fb2072` ("Merge slice E masking fix and test split"), branch `claude/affectionate-carson-0qoxdu`. Reviewed in a separate worktree; no source file was changed. This report is the only commit. Nothing was pushed, no PR.
- Date: 2026-11-29. Reviewer: a fresh agent with no part in building the code.
- Binding rules read first: `LEDGER.md` 24 to 24y (24c "the bar is the real product", 24q "nothing client-specific", 24s/24t "never claim lawful or compliant", 24u theme and letterhead, 24v data density, 24x Arabic gate) and `docs/verification/*` (the 29 Nov security review, merged-build, e2e triage, idea coverage).
- Evidence labels: **Confirmed (code path)** = the code was read end to end. **Confirmed (executed)** = I ran it (only the masking regex, in plain node, no repo test suite). **Plausible** = needs a condition I could not check.

## What I did not do (read this before relying on the report)

- I did not run Playwright, a build, `pnpm audit`, CodeQL or semgrep, or any vitest suite (memory-constrained). Bundle size and test results are not measured by me; I quote the earlier merged-build report where I mention them.
- Skills: `differential-review` and `owasp-security` were loaded in a second pass and followed by hand (risk-first triage of the delta `8a0461b..b2cd6f15`, trace of entry point to sink before reporting, a handler-by-handler read of the ledger routes; I did not run its adversarial-modeler agent). `claude-security` was loaded but its scan workflow was **not run**: it needs an interactive start confirmation and a multi-agent workflow that this memory-constrained, unattended run cannot host. So there is no verifier-panel output and no SAST output in this report; treat the security findings as one reviewer's reading.
- Inputs actually read: `LEDGER.md` 1040-1793 in full (24 to 24y); `docs/verification/2026-11-29-security-review.md` in full; `2026-11-29-idea-coverage.md` (header, the 24g/24h tables and the legal-position tail, not every row); `2026-11-29-e2e-triage.md` (first 60 lines); `2026-11-29-merged-build.md` only by grep; `docs/ops/runbook.md` section 4 and `docs/ops/security-checklist.md` by grep. Not read: `docs/legal/register.md`, `docs/research/*`.
- 3,541 tracked files, about 320,000 lines: this is a sampled review of the money, isolation, auth, masking and deploy paths, not a line-by-line audit. Areas not read: `packages/time-client`, most of `packages/demo-data`, most of `apps/web/src/intel`, `desk`, `fleet`, `okr`, `shifts`, the Arabic string tables, `channels/*` rendering, PDF writer internals.
- The engine, WPS, ledger and VAT code that I did read is unusually careful (exact bigint money, one rounding per figure, sourced rule packs that say "unsourced" instead of guessing, append-only journals with a hash chain, RLS forced on every tenant table, MFA on approvals). Most findings below are about what is **not wired**, not about sloppy code.

## Top 15, ranked

| # | Sev | Area | One line | Status |
|---|---|---|---|---|
| 1 | blocker | money | The backed pay run computes nothing: net = gross, no proration, deductions, GPSSA, ILOE, overtime or notice pay; the sourced payslip engine is only used by the demo | confirmed |
| 2 | blocker | honesty | Every web screen runs on in-browser demo data; the API client and `VITE_API_MODE` are never mounted; no screen is backed or browser-verified against the API | confirmed |
| 3 | high | masking | "IT sees no pay", "Hide amounts", module flags and role grants exist only in the client; the API has four roles, no `it`, and never reads the tenant tables | confirmed |
| 4 | high | auth | `POST /v1/signup` is public and unconditional: anyone who reaches the API can create a company | confirmed |
| 5 | high | money | An approved run cannot be corrected, SIF errors do not block download, and an invalid IBAN is accepted at entry and only a warning in the file | confirmed |
| 6 | high | money | A leaver's unused-leave pay is dropped from the ledger unless the gratuity outcome is "paid"; settlements are never in net pay or the salary file | confirmed |
| 7 | high | ops | Production entry has no scheduler, no shutdown handler; approval silently skips ledger posting when finance has not exactly one entity | confirmed |
| 8 | high | ops | Backups and a restore test are documented (runbook section 4) but not scheduled, encrypted or shipped off-host; uploaded files sit on a local volume outside the dump; one env-var master key, no rotation | confirmed |
| 9 | medium | auth | Throttle and rate limits are per process memory; `rate-limit.ts` map is unbounded; correct only for one API instance | confirmed |
| 10 | medium | web/deploy | No CSP, HSTS or frame-ancestors on the site; no `no-store` or `nosniff` on API JSON; Actions not pinned to SHAs; CI has no audit, SAST or e2e | confirmed |
| 11 | medium | masking | `maskMoney` is a regex over text: bare integers, one-decimal and Arabic-Indic figures pass through (executed); the salary file downloads unmasked while amounts are hidden | confirmed |
| 12 | medium | rule 24q | About 108 screen strings say "the bank" and default to "teller"; letter templates embed the demo bank name | confirmed |
| 13 | medium | WPS route | A company with no `tenant_profile` row is `required`, and nothing in the API writes that row, so `excluded` and `unconfirmed` cannot be set; a route change after generation strands the file | confirmed |
| 14 | medium | ledger | `listJournals` and `getJournal` read `LIMIT 200` newest first with no cursor or "more" flag: a busy period is silently truncated | confirmed |
| 15 | medium | migrations/perf/tests | Migration order is numeric across non-chronological families with no checksum, lock or down step; the registry loads every module eagerly and `main.tsx` awaits the whole demo data set before first paint; 1.3 MB of golden text plus 36 fixed waits make e2e brittle | confirmed |

## 1. Correctness of money

### 1.1 BLOCKER (confirmed, code path): the backed pay run is entered amounts only; the engine's payslip is demo-only

- `packages/api/src/payroll/compute.ts:174-186`: `payslipOf` sets `net: gross` and `salaryNet: gross`; the only engine imports are `fils`, `parseAed` (line 12). `packages/contract/src/payroll.ts:9-17` lists what is not computed: proration for partial months, overtime premiums, unpaid leave deductions, deductions and caps, GPSSA, ILOE, notice pay. `entryProblems` (compute.ts) makes HR type every component for any part month.
- `calculatePayslip` (`packages/engine/src/payroll/payslip.ts`) does compute proration, sick and maternity steps, Article 25 deduction caps, GPSSA and overtime, with traces. It is called only from tests, `packages/demo-data/*` and the CLI, not from `packages/api`. So there are two pay computations: a rich one nobody pays from, and a bare one that feeds the SIF and the ledger.
- Why it matters: a bank cannot run payroll where a salary file equals gross entered by hand. Deductions, pension and unpaid leave are all manual and invisible. Figures the owner sees on the demo (net, caps, GPSSA) are not what the API would pay.
- Fix: one pay path. Call `calculatePayslip` inside `computePayRun` (inputs: attendance, leave, loans, deduction requests), store the trace per payslip, and make the SIF read net, not gross. Until then label every API-backed payslip and run "gross as entered".

### 1.2 HIGH (confirmed, code path): the leaver's settlement is shown but never paid or fully booked

- `compute.ts` computes `settle(...)` for a leaver but excludes it from gross, net and the SIF (`sif.ts` header: "a leaver's settlement is never included"). `payroll-events.ts:109` and `:145` skip every leaver whose gratuity `outcome !== "paid"`. `calculateSettlement` (`packages/engine/src/settlement.ts`) always adds `leavePay` to `total`, so for a UAE national (`not-applicable`) or a worker under one year (`not-eligible`) the unused-leave pay is a real liability that is never posted. The provision for that person is also not released (line 145 filters the same way).
- Fix: post leave pay for every computed settlement; key the gratuity terms off the gratuity outcome and the leave terms off `leavePay > 0`. Add a test for a UAE national and a 6-month leaver with unused leave. Decide and document how a settlement is paid (a second file, or a line in the run).

### 1.3 HIGH (confirmed, code path): IBAN and SIF errors do not stop bad money

- `packages/contract/src/primitives.ts:17` accepts any `AE` plus 21 digits; no mod-97 at employee write (`ibanChecksumOk` is called only inside `packages/wps/src/validate-edr.ts:38` as a **warning**, and in demo-data). `sif-files.ts:170` (`downloadFile`) does not check `error_count`: a file with error findings downloads (MFA only). `pay-runs.ts:209,240` allow void and approve only for `draft`; there is no correction for an approved run and "one file per run" (`sif-files.ts` header).
- Result: a mistyped IBAN is approved and ends in a file the bank rejects, with no way to reissue short of database work.
- Fix: enforce mod-97 and bank-digit match at entry; make `approvePayRun` run `validateSif` and refuse on errors; block download when `error_count > 0`; add a supersede or reopen path with a second approver.
- Related, low: `checkEvp` (`packages/wps/src/generate.ts:70`) does not check that the EVP buckets add up to the EDR variable amount; the API builds both from the same lines so it holds today, but a library caller could emit an inconsistent file.

### 1.4 What is sound (read, not just skimmed)

- `packages/engine/src/money.ts` and `ledger/money.ts`: rounding acts on the magnitude, so `x` and `-x` are mirror images; `ledgerSplit` is largest-remainder with deterministic ties and sums exactly; range-checked to 2^63-1. Strict single-spelling wire format. No float anywhere on the pay or ledger path.
- Gratuity (`gratuity.ts`, `gratuity-amount.ts`): one exact fraction rounded once; tiers 21/30 days, cap two years of basic, part-year pro rata, GCC nationals refused rather than guessed; every parameter carries a source status (`rules/gratuity-pack.ts`). Not wrong, but see 1.5.
- Deductions (`payroll/deductions.ts`): caps are applied in a fixed order, deferred amounts are recorded and flagged, a leaver's deferral is flagged as due at exit.
- VAT (`vat/calc.ts`, `adjust.ts`, `apportion.ts`): tax rounded once per document and treatment group then shared by largest remainder; credit notes are exact negations; apportionment methods are proposals with "unverified" flags and a named person decides. Honest design.
- Ledger (`1803_journals.sql`, `journal-post.ts`): journals and lines are insert-only, balanced by a deferred trigger, chained by hash per entity, head lock taken before the series counter (no deadlock), unique `(entity, series, number)`, sign-off by a second person at the database level.
- Accrual double-count guard exists (`month-end-plan.ts:243` skips the payroll accrual when a pay run covers the period).

### 1.5 Lower findings

- Medium, plausible: the gratuity pack applies the 2022 law to the whole service period (`rules/gratuity-pack.ts`, effective 2022-02-02). Service before that date fell under the earlier law; for an exit before the pack date the engine refuses, after it the whole span uses the new rules. Needs the advisor's decision and a transitional-service test.
- Low: `deductions.ts:205` hard-codes "rounded down" in the trace while the mode is a parameter (`payroll-pack.ts:88`, default DOWN); an override would make the trace lie.
- Low: `bumpsUp` (`engine/src/money.ts:44`) and `bumps` (`engine/src/ledger/money.ts:46`) are copies of one rounding rule; and `money()` in `routes/ledger.ts:82` is a third decimal formatter beside `toMoney` and `formatLedgerMoney`. One copy should be the only source.
- Low: `MIXED_SIGNS` (`vat/calc.ts`) rejects a document that has both a charge and a discount line in one treatment group; a normal invoice with a negative discount line fails.
- Product text states legal conclusions (for example `UAE_NATIONAL_REASON` in `gratuity.ts` and the Article 25 flag texts). These are citations of what a text says, not a compliance claim, and the forbidden-wording scan (`packages/glossary/src/forbidden.ts`) covers "compliant, lawful, certified, guaranteed". Keep them under the advisor's register.

## 2. Tenant isolation, RLS, kernel registry

- Confirmed sound (code path plus the existing `rls-catalog.test.ts`, which I did not run): every new table in 1800 to 2014 enables and forces RLS with an `app_company_id()` policy (the 1850 accrual tables do it in a loop, `1850_accruals.sql:246-256`); grants are column-level for UPDATE, no DELETE; start-state triggers force the first state (`1808`, `1850:215`); SECURITY DEFINER functions pin `search_path`. `users`, `sessions`, `sso_*` have no RLS by design (noted in the earlier review).
- HIGH (confirmed, grep): the tenant configuration kernel is not enforced by the API. Nothing in `packages/api/src` reads `tenant_module_settings`, `tenant_role_grants` or `tenant_config_current`; the only tenant read is `wps_route` (`api/src/tenant/wps-route.ts:26`). A module "off" for a client is hidden in the web registry only, and its API routes stay callable. Rule 24q (3) and (4) are met on screen, not on the server. Fix: a `moduleOn(companyId, module)` check in `register()` for module-owned routes, with a test that walks the route table.
- MEDIUM: `packages/tenant/src/pack.ts:42,69` the pack signature is optional and "not checked in the demo"; no code applies a pack server side. Carried from the earlier review (item 10); still open and now matters because the WPS route default depends on it (see 9.3 and finding 13).
- MEDIUM, plausible: `kernel/registry.ts:26` uses `import.meta.glob("../**/module.ts", { eager: true })`, so every module and everything its `module.ts` imports is in the first chunk, whether or not the tenant enables it. It also contradicts the idea that a module is "absent" for a client: the code is present and only the view is guarded (`views.tsx` `guarded`). Fine for a demo; for a client build, exclude modules at build time by pack.
- Low: `lazy.ts` wraps lists in `Proxy` objects over an empty array. It works (the target's `length` is reported by `ownKeys`), but it makes stack traces and profiling opaque. A plain memoised getter would do.

### 2.1 Ledger routes: grant, owner and step-up per handler (differential read of the delta)

Every ledger route in the contract is `ALL_ROLES`; access is decided inside the handler by a database-loaded `Principal` (grants active and unexpired, owner, pinned worker, session MFA). I checked each handler:

| Route | Handler check | Step-up |
|---|---|---|
| listJournals, getJournal, listPeriods, listPostingExceptions, listPostingRules, the `ledger*` reports | `assertReader` (owner or any grant); pay amounts masked without `view-pay-cost` (`routes/ledger.ts:130-143`, `reports/scope.ts`) | no |
| createJournalDraft | `assertGrant(prepare)` in `prepareDraft` (`manual.ts:97`) | no |
| postJournalDraft | `assertGrant(post)` (`routes/ledger.ts:163`) | contract `mfa: true` (`routes-ledger.ts:49`) |
| requestPeriodClose | `assertGrant(close-period)` (`period-close.ts:53`) | approval and sign-off `assertStepUp` (`:85`, `lock-exceptions.ts:109`) |
| getLedgerIntegrity, anchorLedgerHead | `assertAuditReader` (owner or `audit-read`) (`:196`, `anchor.ts:25`) | no |
| runPosting | owner, or `post` grant (`:211`); runs as the pinned worker | no (see below) |
| repostPostingSource | `post` plus `assertStepUp` (`repost.ts:21-22`) | yes |
| pinPostingWorker | `assertOwner` (`posting-worker.ts:26`) | contract `mfa: true` |
| proposePostingRule | `manage-rules` (`rules-store.ts:176`) | no |
| signOffPostingRule | `manage-rules` plus `assertStepUp` (`:234-235`) | yes |

Result: no route is open to an arbitrary employee, and separation of duties is also enforced in the database. Two small gaps: (a) `runPosting` lets an owner post queued events with neither the `post` grant nor a step-up; it only posts events already prepared and signed off by two people, so impact is low, but for consistency require step-up. (b) `listJournals` and `listPostingExceptions` return at most 200 rows with no cursor (finding 14), so an auditor cannot page to older entries through the API. I did not read the report builders (`reports/*`) beyond `scope.ts`, or `period-close`/`lock-exceptions` bodies beyond their assertions.

## 3. Auth, MFA, throttle and the open residuals

Fixed since the 29 Nov review: I re-read only the MFA flag on `inviteUser` (`routes-account.ts:45-50`) and the throttle module (`http/auth-throttle.ts`); both hold. I did **not** re-read `auth/login.ts` (uniform 401), `2014_totp_backoff.sql`, `openInvite` or `apps/web/src/lib/csv.ts`; take those fixes as claimed by the fix commit, not verified here.

Open, with my severity:

- HIGH, finding 4: `signup` (`routes-account.ts:20`, `routes/auth.ts:66`) is public and has no off switch (grep of `config.ts`, `app.ts`, `routes/auth.ts` finds no setting). A bank wants no self-service tenant creation. Add `SIGNUP_MODE=closed|open` (default closed), and create the `tenant_profile` row in the same transaction (see 9.3).
- MEDIUM, finding 9: the throttle (`auth-throttle.ts`) and `rate-limit.ts` are per process. `rate-limit.ts:10` keeps a `WeakMap` of unbounded `Map`s: keys `name:u:company:user` are added and never evicted, so memory grows with distinct users (plausible, slow). The table-bounded design in `auth-throttle.ts` is good; use the same shared store (the `rate_counters` table exists) before a second instance or a restart policy that matters.
- MEDIUM: `TRUST_PROXY_HOPS` must equal the real proxy count (`compose` defaults to 1, `config.ts:61`). Wrong value either shares one key for all callers or lets a caller spoof its address. Add a startup self-test against a known header and log the derived address once.
- MEDIUM: MFA is a session flag set at login (`auth/session.ts`) valid 8 hours; there is no recent-MFA requirement before `approvePayRun`, SIF download or grant sign-off. `assertStepUp` (`ledger/principal.ts`) is the same session flag. For money movement, require MFA within the last N minutes.
- MEDIUM: reads of pay are not MFA-gated. `getPayRun`, `listPayRunPayslips`, `listAuditEvents`, employee salary in the employee view (`listEmployees`, `getEmployee`) need only a password session for owner or HR (the bank read `getEmployeeBank`, `routes-people.ts:38-41`, does carry `mfa: true`). A stolen HR password reads every salary without a second factor.
- LOW: signup still tells new from taken by success (earlier review, open). Sessions table never purged (no DELETE grant by design); add a purge function like `purge_channel_state`.
- Plausible, not verified: I read no code that forces MFA enrolment. Routes without `mfa: true` work on a password-only session. For a bank, make enrolment mandatory at first login for any role with pay access.

## 4. Pay masking (view-pay-cost, Hide amounts, IT sees no pay)

Where it is enforced:

- Server, ledger only: `reports/scope.ts:41,115-122`, `routes/ledger.ts:86-125`, `manual.ts:79`. A journal with a pay-confidential line is masked unless the reader holds the `view-pay-cost` grant (an owner is no exception). This is well designed, including hiding the visible lines of a masked journal because debits equal credits.
- Server, people: `people/redact.ts:46-60`, one serialiser, salary and bank only for owner, HR and self; API keys need `payroll:read`.
- Client: `ui/Money.tsx`, `ui/mask.ts`, `lib/exportData.ts:84-95` (`sheetsFor` masks every cell when hidden or role is IT), `pdf/engine/layout.ts:515`, `docread/mask.ts`.

Findings:

- HIGH (confirmed): there is no `it` role in the API (`contract/src/roles.ts:3`: owner, hr, manager, employee). "IT sees no pay" is `amountsHidden(s)` in `ui/mask.ts:44`, a client state check on demo state. In a real deployment the data would reach the browser and the rule would be a CSS-level promise. The same applies to "Hide amounts". If the product must really keep pay from IT staff, the API needs the role and a pay-class check on every pay-bearing response, not only the ledger.
- MEDIUM (confirmed, executed): `maskMoney` (`ui/mask.ts:9-14`) is a regex over rendered text. I ran its exact pattern in node: `"Basic 52000 a month"`, `"Raise to 5000"`, `"Housing 850 monthly"`, `"9500.5"`, `"salary 52 000"` and the Arabic-Indic `"٥٢٠٠٠"` are **not** masked; `"Total 12,500"` and `"AED 5"` are. The e2e leak scan (`ui/moneyScan.ts`) is stronger and has a bare-1000 rule, but it only finds what the demo renders today. Any new copy with a plain number leaks while hidden. Mask by field type (as `docread/mask.ts` does), never by pattern.
- MEDIUM (confirmed, code path): `payrun/RunBar.tsx:318` downloads the salary file text unconditionally in the `file` phase; there is no check of `hideAmounts` or role. `payrun/PayStep.tsx:243` masks the on-screen preview, and `recon/ReconDownloads.tsx:47` disables its CSV while hidden ("Show amounts to download"). The pay file is inconsistent with its sibling. Decide: either the file is an exempt operational artefact (say so) or it follows the same rule.
- MEDIUM (confirmed): the same regex masks PDFs. `pdf/engine/layout.ts:54-60,194` run `maskMoney` on string cells, key-value text and the title; only typed `{ fils }` cells are masked by type (`cellText`). So the strings listed above leak into hidden-amount PDFs too. In exports, `maskCell` (`lib/exportData.ts`) returns plain `number` cells unchanged; a count is fine, but a pay figure passed as a number is not masked, and `Cell` allows it (`lib/csv.ts:9`). Make pay cells `{ fils }` everywhere and fail a unit test on any bare number in a pay report.
- LOW (confirmed): `maskCsvColumns` (`ui/mask.ts`) splits on bare commas, so a quoted value like `"25,300.00"` shifts the columns and masks the wrong ones. Its only callers are `setup/access/Data.tsx:27,120`, on a fixed sample with `Basic salary (AED)` and `IBAN` columns; it would break on real quoted CSV.
- LOW: `it/exportSeam.ts:11` and `people/appraisal/exportRows.ts:66-77` write CSV and Excel without `sheetsFor`. The IT report holds equipment cost, not pay, and appraisals hold no salary today, but they bypass the one masking function. Route every download through `ui/DownloadData`.
- LOW: the letter PDF path on the server (`pdf/letter-html.ts`) renders pay only when the letter carries it; I found no mask there. Letters are issued by HR, so this is correct; just confirm no letter template can print salary for a role that lacks it.

## 5. Demo versus backed honesty

- BLOCKER (confirmed): `apps/web/src/main.tsx:14,26-31` awaits `loadDemoSource()` and `loadRunSource()` and mounts `DemoProvider`; the comment says "no network calls, nothing saved". `ApiProvider` and `readConfig` have no caller outside `src/api` (grep). The web build has no route to the API. So the status vocabulary of 24c still holds for every feature: demo scene, not backed, not verified. The earlier security review's "fail-open `VITE_API_MODE` default" is moot: the variable is not read.
- The demo sign-in (`demo/sign-in.ts`) uses a role word in `localStorage`, no password. Safe for fictional data; it must never ship in a client build. Put it behind a build flag that fails the production build.
- Backed (API side, tested): people, leave, time and clock, pay run with entered amounts, SIF, approvals, expenses, receipts, letters, documents, exits, goals, hiring, channels, SSO, webhooks, API keys, ledger with posting, month end, reports. None is browser-verified against the API.
- Text claims: no hit for "compliant with", "is lawful", "certified" in shipped strings; the settings screens say "nothing here says a setting is lawful" (for example `intel/people/Settings.tsx:30`). No competitor name appears anywhere in `apps/web` or `packages` (grep for Keka, Bayzat, Zoho, ZenHR, Yomly, Odoo: no hits). This meets 24s and 24d.
- MEDIUM, rule 24q (2) (confirmed): hard-coded client words in screens. 108 matches for "the bank", "bank's", "inside the bank", "teller" in `apps/web/src` outside `demo` and `i18n`, for example `recruiting/Lists.tsx:34` ("Published inside the bank"), `pro/ProPortal.tsx:49` ("Back to the bank (demo)"), `pro/PortalForms.tsx:34`, `recon/ExceptionPage.tsx` (6), `recruiting/panels/ReqPanel.tsx` (10), `shifts/OpenShifts.tsx:166` and `Patterns.tsx:62` (default role "teller"). Some are the payroll bank (legitimate); many are the client's sector. The tenant words helper exists (`packages/tenant/src/words.ts`) and is not used here. This is known, tracked debt: `scripts/audit-tenant-words.mjs` is a ratchet whose baseline (`scripts/tenant-words.baseline.json`) freezes the web source at 117 "the bank", 26 "bank's", 498 "bank", 153 "salary file" and 14 "MOHRE" occurrences (raw counts, comments included, so my 108 is the same order). The ratchet stops growth; nothing pays it down, and LEDGER 24l/24m say "the bank" must come from the profile. Letter templates embed the demo name: `packages/demo-data/src/wpd-templates.ts:50-56` ("Zarqan Demo Bank has no objection"). That is demo data, but the template text must take the tenant name or it will print the wrong bank on a real client's letters.
- Idea coverage (`2026-11-29-idea-coverage.md`): every row is a demo scene by its own header ("none is backed or verified"); seven rows are LEGAL (no register row, advisor decision needed: G03, G04, G05, H10, H13, I11, K11), several are NOT BUILT for connector or finance reasons. That matches the code and means the 24c bar is unmet for every feature. Spot checks of the rulings: no "dispute probability", cultural-friction checker, wearable data, earned-wage withdrawal or emoji in `apps/web/src` (greps clean); "Salary advance" exists as the 24g(10) request through the chain (caps not checked, per the coverage note). 24l's known contradiction (WPS wording on bank screens) is handled through `wpsShown()` in `tenant/tenant.ts:68`; I did not walk every bank screen for stray WPS words (`web.wps` baseline is 12 occurrences).
- Effect claims in the UI: toasts such as "Request sent to the bank" (`pro/PortalForms.tsx:34`), "Message sent to the bank" (`recon/ExceptionPage.tsx:137`) and "Question sent to HR" claim a send. A persistent ribbon says "demo: fictional data" (`i18n/en/shell.ts:5`) and `setup/access/Connections.tsx:140` adds "nothing is sent outside", but those toast strings do not. Low; "Recorded in the demo" would keep a screenshot honest alone.
- The El Nilein pack follows 24u (public details only, `demoMark`, letterhead only); no client colour in app screens (CSS: no hex outside `theme/tokens.css`; TS has a few canvas and SVG literals such as `#ffffff` in `clock/ports.ts:83` and `docs/sample*.ts`, which are not UI colours).

## 6. Code quality

Strong: no `TODO`, 0 `@ts-ignore`, 0 `@ts-expect-error`, 3 `as any`, 11 `: any` and 6 `eslint-disable` across web and packages; typed errors; `catch` blocks I found are either typed or deliberately empty for DOM promise cleanup (`docread/inflate.ts:17-27`, `demo/actions.ts:89`). The earlier "unused `downloadReportPdf`" is gone.

Findings:

- HIGH (architecture, see 1.1): two pay computations. Also three money formatters (`engine/money.ts`, `ledger/money.ts`, `routes/ledger.ts:82`) and two copies of the rounding bump function.
- MEDIUM: `deploy/serve.ts` (the production entry) and `packages/api/src/main.ts` repeat the same boot code; `serve.ts:11-12` imports `@hono/node-server` by a deep path into `packages/api/node_modules/.../dist/index.mjs` (breaks on a pnpm layout change) and the container runs TypeScript through `tsx` at runtime (`entrypoint.sh`). The file says "remove once main.ts has a serve-only mode"; do that. `serve.ts:32` registers no `SIGTERM` handler, so a deploy kills in-flight requests and leaves headless Chrome (letters) running; `main.ts:113` has one.
- MEDIUM: `jobs/jobs.ts:14`: "an external scheduler calls it; none is set up". Notification dispatch, webhook delivery, channel purge, WFH purge and file sweep have no runner in compose. See 9.
- MEDIUM, performance (plausible, not measured): `main.tsx:26` top-level awaits the entire demo data set (`demo-data` is about 31 k lines of source) before the first paint; `kernel/registry.ts:26` loads every module eagerly; only 32 `lazy()` calls across 635 component files. The earlier build reported chunks under the 900 kB warning limit, but a bank on a Windows laptop pays this on first load. `three` and `gsap` are lazy only for the opening. Long lists: `grid/EditableGrid.tsx` pages rows (`aria-rowcount`); I did not find windowing in the reports and inbox lists, and the e2e needs 120 s per test on a loaded machine (`playwright.config.ts:34`).
- MEDIUM, test brittleness: 1.3 MB of golden text (`e2e/golden/hr.golden.txt`, `gm.golden.txt`) means any copy change forces a regenerate and a human diff; 36 `waitForTimeout` calls in `e2e`; the merged-build report shows 43 first-run failures from spec drift on a loaded machine. CI runs no Playwright at all (`ci.yml`: lint is only a line-length script, unit per package, one Postgres suite, docker smoke). Keep the golden file but add a structural check (counts and roles) as the gate.
- LOW: `routes/ledger.ts:229` second `LIMIT 200` list (same truncation as finding 14).

## 7. Accessibility and UX law, from code

Largely strong, and visibly deliberate:

- Tokens: every font-size literal in CSS is 12, 13, 15, 17, 22 or 28 px (`font-size` grep: no other value; 56 is `--text-hero`); no raw hex outside `theme/tokens.css`; ink, paper and grey only, with red, amber and green kept for state (`tokens.css` header). `tests/unit/tokens.test.ts` pins contrast pairs.
- Focus: 76 `:focus-visible` rules; the places that set `outline: none` (`ui/templates/templates.module.css:344`, `shell/CommandPalette.module.css:87`, `home/board/Board.module.css:173`, `home/PeopleStrip.module.css:57`, `home/inbox/inbox.module.css:319`, `grid/grid.module.css:90`, `people/team/org.module.css:44`) draw the ring on a wrapper (`:has(...:focus-visible)`, `:focus-within`) or a data attribute (`grid.module.css:103`). I did not run axe or a keyboard walk (no Playwright), so the visual result is unverified.
- Grid: real `role="grid"`, row and column counts, selection state (`grid/EditableGrid.tsx:366-415`).
- Findings, all low and from the earlier e2e triage: `#/people/team/org` job title at 4.18:1 contrast (merged-build report row 5); `#/setup/rule-change` stuck `data-veil` in the `absent` fail-open profile (row 9). Both still stand; neither is fixed in code I read.
- LOW: `--text-xs` and `--text-sm` are both 13 and `--text-md` and `--text-base` both 15 (`tokens.css`): aliases are fine, but a type token test should assert the used set is exactly {12, 13, 15, 17, 22, 28, 56} across CSS modules and inline styles (`people/appraisal/TrendChart.tsx:47` uses `fontSize="12"`, `docread/PagePane.tsx:48` takes a runtime size).
- Avatars: `--color-avatar-c1..c8` are coloured (preview only, `?avatars=colour`). Fine as a preview; confirm they are removed from the production bundle, since the rule is ink, paper and grey only.

## 8. Migrations

- Numbering (confirmed): 001-013, 070-076, 601-605, 801-807, 901-908, 1301-1315, 1800-1808, 1850, 2001-2010, 2013, 2014 (2011 and 2012 reserved, no file). `db/migrate.ts:12-26` sorts numerically, so 601 runs before 1301. This works for a fresh database. It is unsafe for an existing one: the runner applies any unapplied file whatever its number, so a later file numbered 910 would run **after** 2014 on a live database but **before** 1301 on a fresh one, giving two different schemas. No check that a new file's number exceeds the highest applied.
- No checksum of applied files (an edited migration is invisible), no advisory lock (two instances starting together can race on DDL; the second fails on the `schema_migrations` primary key and rolls back, which is safe but noisy), and `main.ts` runs migrations at API start with owner credentials in the single-container mode (compose uses a separate migrate job, which is correct).
- No down migrations anywhere: forward only, one transaction per file. Acceptable if stated; for a bank, add a written rollback note per file (restore point, not a script) and run each migration against a copy of production size.
- Grants: no `GRANT ALL` or `TO PUBLIC`; DELETE is granted on three WFH tables only; append-only tables use BEFORE UPDATE OR DELETE triggers for every role (`1803:152-158`, `1806`). Start-state guards exist for lock exceptions, finance grants, expense schedules and month-end runs. I did not check every approval-like table (offers `803`, exits `805`, `tenant_pack_reviews` `2004`) for an insert guard; **plausible gap**, recommend one test that inserts each status-bearing table in a non-initial state through the runtime role.
- `2002`, `2004` still have nullable `reviewed_by` and no FK (earlier review item 10); no server code uses them yet.
- `2007_tenant_role_grants.sql:28-31` replaces the fixed role CHECK with a regex, while the contract `Role` stays at four values. Safe because `checkRole` fails closed; revisit when roles are added.

## 9. What is missing for a real go-live

1. A pay path that computes (finding 1) and a correction path for an approved run (finding 5).
2. A web build wired to the API with the demo shell excluded by build flag (finding 2).
3. Tenant creation closed, and a `tenant_profile` row (route, sector, modules, grants) created and signed through a reviewed pack. Today `signup` creates none (`routes/auth.ts:45-66`; earlier review item 10) and `wpsRouteOf` returns `required` for a missing row (`wps-route.ts:28`). So a bank that is `excluded` or `unconfirmed` gets SIF dates and fines it did not choose, and cannot change it through the API. Also "one file per run" means a route change after generation makes the stored file 404 for both kinds (`sif-files.ts` header, `sameKind`) with no way to regenerate. Fix with the signup change, and let a run produce a new file after an explicit supersede.
4. Shared rate-limit and throttle store; a real scheduler for `jobs`, posting and purge (a second compose service or Render cron), with an alert when the outbox is older than N minutes. `queuePayRunPosting` returns silently when `payrollEntity` is null (`payroll-events.ts:185`): an approved run then has no journal and nobody is told. Raise an exception row and a notice.
5. Backups: the runbook (`docs/ops/runbook.md` section 4) gives a `pg_dump` as `payroll_backup`, a restore test into a scratch database with audit-chain verification, and a note that receipt files are outside the dump. What is missing is automation: `docs/ops/security-checklist.md:125` and `ops-kit-report.md:158` say dumps are written in clear and not shipped off-host, nothing schedules them, the file-volume copy command is marked untested, and CI never runs the restore test. Schedule encrypted dumps of both the database and the files volume, ship them off-host, run the restore monthly, and escrow the master key separately.
6. Secrets and keys: one `PAYROLL_MASTER_KEY` env var wraps every company data key; `keyring.ts` names a key id for rotation but no rotation job exists. Use a KMS or at least a documented dual-key rotation and test it. `check-env.mjs` refuses placeholders, good.
7. Observability: one JSON line per request with ids (`http/log.ts`) and structured security events, but no metrics, no error tracking, no health that checks the database and the outbox, no alert rules. The security review noted failed-login events are by user id only.
8. Headers: add CSP, HSTS, `frame-ancestors none`, `Permissions-Policy` to the static host (`render.yaml:40-57` has only nosniff, referrer, robots, cache) and to the reverse proxy for the API; add `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` to every authenticated API response (today only downloads get them, `http/context.ts:172`).
9. EXIF strip: still absent (`grep -i exif` in `packages/api/src` and `apps/web/src`: no hits). Re-encode JPEGs before sealing (`files/files.ts`, `receipts/receipts.ts`).
10. GitHub Actions to commit SHAs: `.github/workflows/ci.yml:25,36,55,86,105` use `actions/checkout@v5`; `.github/actions/setup/action.yml:10,13` use `pnpm/action-setup@v4` and `actions/setup-node@v5`. Add `pnpm audit --prod`, a SAST step (semgrep or CodeQL), and a Playwright smoke in CI. Docker base image by digest (`deploy/Dockerfile`).
11. Penetration test, the legal register walk (24s, 24t), counsel-free advisor sign-off rows, native Arabic review is explicitly waived (24u); accept that risk in writing.
12. PRO share portal (`packages/demo-data/src/wpf-pro.ts:237` token from a non-cryptographic hash) must be rebuilt server side before any use: random 32-byte token stored hashed, expiry, revocation, scoped, rate-limited, audited (earlier item 7).

## Per-finding detail for the top 15 (fix and verification)

| # | Fix | How to prove it |
|---|---|---|
| 1 | Wire `calculatePayslip` into `computePayRun`; net feeds SIF | A pay-run test with unpaid leave, a loan and a UAE national: net differs from gross and equals the engine trace |
| 2 | Mount `ApiProvider` by build flag; delete the demo shell from the client build | Production build has no `demo-data` import; one browser walk per role against a running API |
| 3 | Add `it` and a pay-class guard in the API; a route-table test: every response type containing pay passes through one mask | Test with an `it` token: every pay route returns 403 or masked |
| 4 | `SIGNUP_MODE=closed` default | Test: `POST /v1/signup` returns 404 when closed |
| 5 | IBAN mod-97 at write; refuse approve on SIF errors; block download on errors; supersede path | Tests with a bad IBAN at each step |
| 6 | Post leave pay for every computed settlement | Test: UAE national leaver with 5 unused days posts 2210/2220 and balances |
| 7 | Scheduler service; SIGTERM handler; exception row when no entity | Compose smoke test kills the container mid-request and checks drain |
| 8 | pg_dump plus WAL and file backup job; restore drill | A scripted restore into an empty database that runs `verify-audit` |
| 9 | Move counters to `rate_counters` | Two API instances share a limit in a test |
| 10 | Header set and SHA pins | `curl -I` shows the headers; CI refuses unpinned `uses:` |
| 11 | Mask by field type; disable pay-file download while hidden or state the exemption | Unit test over `maskMoney` with the six strings above |
| 12 | Route the 108 strings through the words helper; template name from tenant | `tenants-three` test renders a second client with no "bank" |
| 13 | Create the profile row at signup; allow a re-issue | Test: excluded tenant gets `.txt` only |
| 14 | Cursor pagination and a `hasMore` flag | Test with 201 journals |
| 15 | Highest-applied check, checksum, advisory lock; chunk by module; structural gate beside the golden text | Migrator test; bundle report |

## Quick list of things checked and found fine (so the advisor need not redo them)

SQL parameterisation and identifier maps; JSON error mapper; AES-GCM with AAD per row, 96-bit IV, pinned tag length (`crypto/keyring.ts`); session tokens hashed; SSO PKCE and key on `sub`; webhook SSRF guard; letter PDF sandbox (`CSP default-src 'none'`); upload sniffing and size caps; API keys hashed and default-deny; separation of duties on pay run approval (`pay-runs.ts:209-213`); audit chain verify route and tool; RLS catalog test present; no competitor name and no compliance claim in shipped strings; token discipline in CSS.

## Suggested order

1. Findings 1, 5, 6 (money) with the advisor's rulings on what the pay file must carry.
2. Findings 2, 3, 4, 13 (backed product and tenant closure) before any real data.
3. Findings 7, 8, 9, 10 (operations, keys, headers, CI) before exposure.
4. Findings 11, 12, 14, 15 and the lows next to the slice that touches them.
