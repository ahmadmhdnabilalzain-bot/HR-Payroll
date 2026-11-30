# Arabic sweep (task 12), 30 Nov 2026

Branch claude/build-arabic-sweep.

## Built
- `scripts/find-hardcoded-english.mjs`: AST finder for user-visible
  hard-coded English (JSX text, aria-labels, placeholders, titles,
  toasts, table headings). `// i18n-ok: reason` marks a deliberate skip.
  Result on apps/web/src: 0 hits.
- 18 catalogue namespaces `sw*` (en and ar), same placeholders, English
  wording unchanged (extraction only). About 9,850 texts in the pack.
- `tests/unit/arabic-audit.test.ts`: a zero baseline over src, so new
  hard-coded English cannot be added.
- `packages/glossary/src/allow.ts`: 32 allowances, each with a reason
  (neutral uses of "legal", "compliance board", agency "guarantee",
  Latin product names). No wording was changed to get there.
- `docs/arabic/glossary-2026-11-30.md` (179 lines) and
  `docs/arabic/native-review-pack-2026-11-30.md` (9,851 texts, 395
  flagged as risky legal or pay terms), from `pnpm i18n:ar-review-pack`.
- Fixes on the way: placeholder `{left}` renamed `{rest}` in six
  messages (the style rule bans the physical word); `swHiring.msPage`
  added (en and ar); two nullable `reason` arguments; type declaration
  for the finder.
- Tenant ratchets: ten English keys that were hard-coded before now
  sit in catalogues, so they were added to
  `tenant-forbidden.baseline.json` and the `tenant-words-follow` lists
  (they are existing screen text, not new).

## Checks (last run)
- `pnpm lines`, `pnpm -r typecheck`: pass.
- `vitest run tests/unit`: all pass (269 files).
- `e2e/arabic-rtl.spec.ts`: 34 of 34 on desktop and phone.
- Golden shard: see the report line.

## Remains
- Several `.ts` data files that build on-screen text are outside the
  finder's scope and stay English (for example generated labels).
- The area agents' "NEW TERMS" lists were not recoverable after the
  restart; the glossary has the seeded terms only.
- WPS-only keys (swIntelPay setWpsTitle wpsNoteNo wpsNoteUnconfirmed)
  use the long Arabic name; no `WPS_ONLY_KEYS` decision was needed
  for the tests to pass.
- A native reader must still review the pack, the risky terms first.

## Wave2 merge (30 Nov, afternoon)
Merged origin/claude/integration-wave2: 108 conflicting files resolved
as wave2 markup plus our t() calls (six parallel agents by area; new
namespaces swW2A to swW2G). Finder: 0 hits after converting the new
screens. Wording kept from wave2 where it had changed: "Date to be set"
(OneOnOne), "Method not chosen" (Liability), lede order on ERP/Connect.
Left: `statusWord()` in recon/model.ts and `dueOf` in ops/parts.tsx still
return English. Failing and not from this branch: ui-conformance (3, the
UI session's ratchet) and pay-elements "Not computed for every national"
(engine, untouched here).
