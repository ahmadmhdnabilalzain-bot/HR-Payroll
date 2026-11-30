# Security and platform (task 24): verification, 30 Nov 2026

Branch `claude/build-security-platform`. In-house work only: nothing here
is a certification, an audit by an outside party, or a statement that any
authority or bank has accepted anything. Independent testing is planned.

## What was built, item by item

| Row | What | Where | Tests |
|---|---|---|---|
| SEC-005 | Second-step check with a labelled demo test code; a company policy setting (OFF by default, so the pay run flow and goldens do not move); log and audit; wired into pay run sign-off and bank detail change | `apps/web/src/second-step/`, `#/setup` page | `second-step-rules`, `second-step-render` (15), `packages/api/tests/second-step-routes.test.ts` (26), e2e `second-step` |
| SEC-014 | Client-side photo metadata stripping (JPEG and PNG, pixels untouched), always on; page `Photo privacy` | `apps/web/src/photo-privacy/` | `photo-privacy-strip`, `photo-privacy-words` (10), e2e `photo-privacy` |
| SEC-015 | RLS coverage and isolation proof on pglite | `packages/api/tests/rls-coverage.test.ts`, `tenant-isolation-proof.test.ts` | 17 |
| SEC-016 | Per-company keys and master-key rotation tests | `packages/api/tests/company-keys.test.ts` | 7 |
| SEC-017 | Production refusals (superuser-style runtime login, same login as migration, relative receipts path), control tests, hardening table | `packages/api/src/config.ts`, `tests/hardening-controls.test.ts`, `docs/ops/server-hardening.md` | 27 with config and main tests |
| SEC-019 | Data residency statement (not stated, UAE hosting, client server), propose and book flow; hosting notes. No claim about any provider | `apps/web/src/residency/`, `docs/ops/hosting-and-residency.md` | `residency` (8), e2e `residency` |
| SEC-020 | In-house review (18 findings, 1 high, 8 medium) and a 22-block requirement mapping with evidence paths; page `Security review` | `docs/ops/security-review-2026-11-30.md`, `apps/web/src/security-review/` | `security-review-data` (evidence paths exist, forbidden-word scan), e2e `security-review` |
| PLT-006 | Configuration versions: hash chain, diff, rollback as a new version (library); read-only page; developer guide. No signing is claimed: nothing verifies pack signatures today | `packages/tenant/src/versions.ts`, `apps/web/src/config-versions/`, `docs/ops/developer-guide.md` | `versions` (8), `config-versions` (5), e2e |
| PLT-007 | E-mail channel with a labelled Demo mailbox, en/ar templates, per-person preferences and quiet hours, delivery log; policy setting OFF by default; not wired into other modules (`queueNotice` is the hook) | `apps/web/src/notify/email/` | 14, e2e `notify-email` |
| PLT-012 | Teams and Slack cards (Adaptive Card and Block Kit shapes) through a labelled demo webhook; buttons are deep links, a click never signs off; policy setting OFF by default | `apps/web/src/notify/cards/` | 19, e2e `notify-cards` |
| PLT-015 | Backup and restore-test scripts; check-env now checks `PAYROLL_MASTER_KEY_PREVIOUS`; smoke test fixed; runbook section | `deploy/backup.sh`, `deploy/restore-test.sh`, `docs/ops/runbook.md` | `pnpm ops:test` 22, `backup-restore.test.ts` 3; restore proven on a throwaway PostgreSQL 16 by the agent (166 tables, 3 chains; fails with exit 1 on a changed copy) |

New e2e shard: `security-platform` (seven specs).

## Messaging channel interface (for the controller at merge)
`apps/web/src/notify/port.ts` repeats the interface name `MessagingChannel`
(describe, prepare, send, status) from build-platform's
`packages/engine/src/messaging/types.ts`, which was not on this branch. Mine
takes an address, not only a phone number. At merge, make `port.ts`
re-export the engine types and widen `to`; the two channels here
(`demo-mailbox`, `demo-webhook`) then implement the engine port.

## Registrations to remove (the removal kit)
Outside the module folders:
- `apps/web/src/payrun/RunBar.tsx`, `payrun/RowIban.tsx`: second-step gate.
- `apps/web/src/absence/Proof.tsx`, `people/files/Documents.tsx`,
  `people/verify/Intake.tsx`, `docread/DropDocument.tsx`: photo stripping
  import and call.
- `packages/api/src/config.ts` and `tests/config-production.test.ts`:
  production refusals.
- `packages/tenant/src/index.ts`: one export line (versions).
- `deploy/check-env.mjs`, `deploy/check-env.test.mjs`, `deploy/smoke-test.sh`,
  `docs/ops/runbook.md`: backup, key and smoke fixes.
- Registries: `apps/web/tests/unit/kernel-registry.test.ts` ADDED lists,
  `apps/web/scripts/e2e-shards.mjs` shard `security-platform`,
  `apps/web/e2e/leak-routes.d/*` (six files) and `leak-routes.t/*`.
- Nav: `apps/web/src/nav/areas/{second-step,photo-privacy,residency,
  config-versions,notify-cards,notify-email,security-review}.ts`.

## Not built, and why
- Real second factor in the demo, real e-mail or chat delivery, a real
  hosting location: demo only, labelled.
- Deployment-only: where the master key lives, KMS or HSM choice, rotation
  schedule, edge rate limits, TLS, off-site backups and their retention,
  dump encryption, who holds keys.
- Rollback has no button on the page (library only).
- The auditor seat is not a Role: add `setup.security-review` to the
  `auditor_readonly` grant in `nav/seats.ts` when that seat is reviewed.
- Arabic strings are Claude-authored and need native review.

## Findings from the in-house review worth the owner's eyes
The web app has no real sign-in, the server has no idle timeout, the audit
chain has no external anchor, and `docs/ops/security-checklist.md` is behind
the code (all in the review doc with fixes).

## Gate status
See the final lines of this file, filled in at the last push.
