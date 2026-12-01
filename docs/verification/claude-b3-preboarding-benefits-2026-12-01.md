# B3 pre-boarding, candidate portal, benefits: verification (1 Dec 2026)

Branch: claude/b3-preboarding-benefits. Status: PARTIAL. Domain core built
and unit-tested. Screens, routes, Setup switches, nav entries, demo state,
i18n (en/ar), audit wiring, e2e specs, golden and leak gates are NOT built.

## Built (pure logic, no clock, no storage)
- apps/web/src/preboarding/model.ts: document checklist per template (core
  set plus bank letter; certificate for clinical), upload, verify, reject
  with reason, personal details, typed-name signing, reminders, progress,
  day-one record (refused until complete), joiner view on an allow-list
  (no pay, no token hash, no other people), link expiry and revocation.
- apps/web/src/candidateportal/model.ts: candidate view (upcoming booked
  interviews only, messages, open paper requests), paper upload, HR paper
  request, withdraw with reason and audit line; hired, declined and
  withdrawn cannot withdraw.
- apps/web/src/benefits/model.ts: catalogue type, grade eligibility
  (inclusive), request, sign-off or decline, cost in a year for once,
  monthly and yearly items, per-person total, company report. PAY_RUN_LINK
  is "none"; a test asserts no pay import.

## Tests
- apps/web/tests/unit/b3-preboarding.test.ts and b3-benefits.test.ts:
  30 of 30 passed (vitest run on those two files).
- pnpm lines: line length ok (max 80).
- tsc --noEmit filtered to the new paths: no errors reported.

## Not done (next steps)
- Setup switches (all OFF by default) and nav entries; new routes.
- HR progress board, joiner private link page, token minting (hash only,
  PRO pattern in packages/api/src/pro/token.ts), reminders UI.
- Candidate portal private link and recruiter messages (needs a Demo
  connector for messages and join links, labelled "Demo connector").
- Benefits screens: catalogue in Setup, request and sign-off UI, per-person
  tab on PeopleRecord, company report.
- Demo state slices, kernel expectations, module-state registration, i18n
  en and ar, e2e specs and shard entries, explain drawer, audit entries.
- Golden and headline-figure checks were not run (no UI added to the golden
  walk, so no golden lines were added).
