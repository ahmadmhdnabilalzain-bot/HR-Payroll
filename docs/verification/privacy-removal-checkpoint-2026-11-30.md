# Privacy removal: checkpoint (30 Nov 2026)

Branch `claude/build-platform-privacy`. Task (3): removal on request as a
client policy setting (LEDGER 24dc), OFF by default.

## DONE

- Engine (pure): `packages/engine/src/privacy/anonymise.ts`, exported from
  the engine index. `anonymisePerson(person, retention, asOf)` returns
  the anonymised record plus a report (codes, not sentences). Pseudonym
  "Former employee NNNN" from the staff number. Pay and legal records
  kept until the retention date, then removed; audit entries always kept
  with the pseudonym; health and free text removed. Stable error codes
  PRIVACY_BAD_DATE, PRIVACY_BAD_RETENTION, PRIVACY_NO_ID.
- scrub() security fix (coordinator review): DONE, commit 01979b5.
  NFKC plus Arabic-Indic digits normalised, case folded; phone, Emirates
  ID, passport and IBAN match with any spaces, dashes or punctuation,
  phones with or without +971, 00971 or 0; e-mail local part and its
  parts are secrets; pay labels and legal titles rebuilt from PII-free
  templates. Audit summaries are still scrubbed (no template set).
- Engine tests `packages/engine/tests/privacy-anonymise.test.ts`: 19 pass,
  including fast-check properties (no personal value survives; no
  identifier in any spacing or digit form; kept totals unchanged;
  idempotent; audit kept; input not changed).
- Tenant config: optional `retention.removalOnRequest` (absent = off);
  no layer or pack changed, so pack digests are unchanged.
- Web module (all in `apps/web/src/setup/privacy`): `removal.ts` (log,
  rules, reducer; HR asks, GM signs off or declines; chain HR then GM;
  anonymise after both), `removal-words.ts` (en and ar), `removal-audit.ts`
  (one line per step, no name, no amount), `removal-data.ts` (handling per
  register category), `removal-view.ts`, `policy.ts`, pages `Removal.tsx`
  (`#/setup/privacy/removal`), `RemovalTab.tsx`, `RemovalReport.tsx`
  (kept totals with Money, masked for IT; explain drawer). Register gets
  an "If removal is asked" column only when ON; Run and Requests show the
  pseudonym and removal status only once a removal exists. With the
  setting OFF the four golden pages render the same text.
- New slice `privacy-removal` (action `removal`, state `removalLog`,
  `nextRemoval`); kernel-registry.test.ts updated (ADDED lists, 17 slices).
- Web unit test `tests/unit/privacy-removal.test.ts`.
- e2e spec `e2e/privacy-removal.spec.ts` added to the core shard.

## REMAINING

1. Read the result of the background unit run (arabic-*, audit-*,
   leak-routes, mask-leaks, persist, tenant-*, i18n, palette-actions) and
   fix any failure.
2. `pnpm lines` (three long lines were fixed after the last run; re-run).
3. Typecheck web (passed before the test file and line fixes; re-run),
   engine and tenant (`npx tsc --noEmit -p packages/tenant`), and
   `packages/tenant` tests (optional field added).
4. Build and run the e2e spec alone on desktop and phone, port 4303; fix
   selectors (role switch via `button[aria-haspopup=menu]`), then
   `privacy.spec.ts` again, then `pnpm e2e:shard verify`.
5. Golden text check for the privacy routes with the setting OFF.
6. Final doc `docs/verification/privacy-removal-2026-11-30.md`: built,
   routes, tests, demo-only scope, LEDGER note.

## Next step

Run the targeted unit tests below and read the failures, if any.

## Commands

```
cd packages/engine && npx vitest run tests/privacy-anonymise.test.ts
cd apps/web && npx vitest run tests/unit/privacy-removal.test.ts \
  tests/unit/privacy-state.test.ts tests/unit/kernel-registry.test.ts \
  tests/unit/module-state.test.ts tests/unit/boundaries.test.ts
cd apps/web && flock /tmp/heavy.lock npx tsc --noEmit -p .
pnpm lines
cd apps/web && flock /tmp/heavy.lock pnpm exec vite build && \
  pnpm exec vite preview --port 4303 &
E2E_BASE_URL=http://localhost:4303 flock /tmp/heavy.lock pnpm exec \
  playwright test e2e/privacy-removal.spec.ts e2e/privacy.spec.ts \
  --workers=1 --trace off
```

## Known failing tests

None known. Last run: engine 19/19 passed; the five web unit files
above 47/47 passed. The wider unit run and the e2e spec have not been
read or run yet.

## Decisions

- No new nav area: a new area would change the golden walk with the
  setting OFF. The policy page `#/setup/privacy/removal` is reached from
  the Removal tab of an erasure request. The controller can add an area
  when the golden text is next rewritten.
- No API route: packages/api and packages/contract have no general
  privacy or erasure model (only the WFH erase-on-withdraw route), so
  the chain and anonymisation are demo-only. The client default lives in
  the tenant config as `retention.removalOnRequest`.
- The retention clock starts at the leaving day, or at the request day
  for someone still employed. Pay follows the "Pay and bank" period and
  legal records follow "Documents".
- The demo does not rewrite the other screens' fictional data: the
  pseudonym shows on the privacy pages (requests, record, run) and in
  the removal report.
