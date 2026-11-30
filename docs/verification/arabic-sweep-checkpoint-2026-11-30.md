# Arabic sweep checkpoint (30 Nov 2026)

Branch: claude/build-arabic-sweep.

## DONE
- `scripts/find-hardcoded-english.mjs` (AST finder; `--count`,
  `--json`, `--check`; `// i18n-ok: reason` marks a skip).
- 18 catalogue namespaces `sw*` (en and ar) registered in the index
  files; `useLocale()` falls back to English without a provider.
- `docs/arabic/glossary-2026-11-30.md` seeded.
- `apps/web/scripts/arabic-review-pack.ts` (`pnpm i18n:ar-review-pack`).
- Zero-baseline test added to `tests/unit/arabic-audit.test.ts`.
- Area agents finished and reported: intel/pay, intel/people (pending),
  intel/ops, intel governance+workforce, hiring+moves, requests+papers,
  recruiting, reports, shifts+time, fleet+it, okr+ops, recon group,
  misc. Finder printed 0 hits at last full run.

## REMAINING
1. Wait for the agents still running (setup, pay, desk, pro+me+docs,
   people rest, intel/people) and fold their reports in.
2. Widen the finder (`lede`, `subtitle`, tuple arrays, last arg of
   `act()`), run a second pass; keep the zero baseline.
3. Allow-list English findings (wording unchanged) in
   `packages/glossary/src/allow.ts` with reasons: en-lawful
   (swIntelPay.hubBasis, setLede; swIntelOps ctLede ctBasis ctBooked
   setGated setRegister; swReports auLede pkChain pkChainPdf;
   swShifts bpCalNote; swIntelGov emSectorNote setNote wfBasis wsNote),
   en-law-requires (swIntelOps.ppeBasis, swRecruiting.cpEraseNote),
   en-compliant (swMisc csCompliance csComplianceLine), english-mixed
   Slack/Jira/WhatsApp (swIntelOps ooBasis rcBasis).
4. WPS-only keys: swIntelPay setWpsTitle wpsNoteNo wpsNoteUnconfirmed
   use "نظام الأجور الحكومي"; decide on `WPS_ONLY_KEYS`.
5. Fix `arabic-surfaces` caveat test (swIntelPay.setWpsUnconfirmed,
   swDesk.safetyMissing) and `arabic-parity` baseline.
6. Merge agents' NEW TERMS into the glossary; run the review pack.
7. RTL polish: `e2e/arabic-rtl.spec.ts` desktop and phone, fix layout.
8. `pnpm lines`, `pnpm -r typecheck`, full `vitest run tests/unit`,
   `pnpm e2e:shard golden` once; advisor call; report to controller.

## Next step
Run `node scripts/find-hardcoded-english.mjs --count`, then
`cd apps/web && npx vitest run tests/unit/arabic-audit.test.ts
tests/unit/arabic-parity.test.ts tests/unit/arabic-surfaces.test.ts`.

## Commands
`pnpm lines`; `pnpm -r typecheck`; `cd apps/web && npx vitest run
tests/unit`; `cd apps/web && npx playwright test e2e/arabic-rtl.spec.ts
--workers=1 --trace off`.

## Known failing / decisions
- arabic-parity and arabic-surfaces fail on the findings in item 3 to 5.
- Many `.ts` data files that build on-screen text are out of the
  finder's scope and remain English (listed in agents' reports).
- English wording was never changed; only extracted.
