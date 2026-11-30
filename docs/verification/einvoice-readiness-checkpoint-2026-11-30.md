# E-invoicing readiness: checkpoint, 30 Nov 2026

Branch `claude/build-finance-b-einv` (worktree /home/user/wt-einv).

## DONE
1. Module `apps/web/src/einvoice` (checks, readiness dates, explain,
   PDF en/ar, JSON/XML export, SHA-256 verify, audit, areas, words).
2. Registered: kernel-registry ADDED lists, shard `einvoice` in
   scripts/e2e-shards.mjs (module-state needs no entry: no let/var).
3. Unit tests: tests/unit/einvoice-{checks,export,readiness,words}.test.ts
   pass. `pnpm lines` ok, `pnpm -r typecheck` ok.
4. E2E e2e/einvoice-readiness.spec.ts: 9 pass, 1 skipped (Hide amounts is
   desktop only) on desktop and phone, against preview port 4312.
5. Doc docs/verification/einvoice-readiness-2026-11-30.md.

## REMAINING
1. Read the result of the full unit run (background, output file
   /tmp/claude-0/-home-user-HR-Payroll/98ff1758-efdf-5d9d-89b0-aeacfb6e88e5/tasks/bvj0essu9.output)
   and fix any failure it shows (not yet seen).
2. Run `cd apps/web && pnpm e2e:shard verify`.
3. Stop the preview on port 4312 (`pkill -f "preview --port 4312"`).
4. Final report to the controller.

## Exact next step
Read the output file in REMAINING 1.

## Test commands
- `cd apps/web && flock /tmp/heavy.lock npx vitest run tests/unit`
- `E2E_BASE_URL=http://localhost:4312 flock /tmp/heavy.lock npx playwright
  test e2e/einvoice-readiness.spec.ts --workers=1 --trace off`

## Failing tests
None known; full unit run result unread.

## Decisions
- Sales invoices are fictional seed samples (no sales ledger exists).
- VAT check tolerates one fils (rounding level not stated by the engine).
- TRNs shown in groups of four so they never read as amounts.
- Shared edits: kernel-registry ADDED lines (slices 17), one shard line.
