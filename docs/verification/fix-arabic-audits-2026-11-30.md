# fix-arabic-audits (30 Nov 2026)

Branch: claude/fix-arabic-audits, from origin/claude/integration-wave8
(3f04f3bd).

## Result

Scope tests were already green on wave 8; no source change was needed.

Before / after (identical, no code touched):

- arabic-audit, arabic-parity, i18n, arabic-docs-g2, arabic-surfaces,
  arabic-shell, ai-parity: 7 files, 70 tests passed, 0 failed.
- `node scripts/find-hardcoded-english.mjs`: 0 hits.
- Arabic-audit "finds none in apps/web/src" (intranet, notify,
  second-step and all other hard-coded English): passes.
- Full `vitest run tests/unit`: 6273 passed, 5 failed, 1 skipped.

## Outside scope (not touched, for other fixers)

- crm-removal: "are exactly the listed files"
- group-tabs: "every-reachable-area-is-a-group-row-or-one-of-its-tabs"
- ui-conformance: "no new loading state without the Skeleton",
  "the audit covers every routed screen", "the baseline only shrinks"

None concern Arabic or i18n.

## Decisions taken

- No strings added: nothing was missing, so adding or loosening anything
  would have been invention. No ratchet or baseline was changed.
- No Arabic needs native review from this session (no new Arabic).
- Reviewer agent and advisor not run: the diff is this document only.
- Headline figures untouched (no code change).
