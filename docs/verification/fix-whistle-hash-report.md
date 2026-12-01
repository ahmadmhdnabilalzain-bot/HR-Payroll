STATUS: DONE

# Whistleblower case keys: unkeyed hash replaced (branch claude/fix-whistle-hash)

## What the key is used for

- Lookup by the reporter. `byKey` in `apps/web/src/intel/people/whistle.ts`
  (before: line 139 to 142) matched the presented key against the stored
  hash. `read` and `reply` both go through it, and `Report.tsx` calls them
  (`Report.tsx:108`, `:155`). This is the only way back to a report.
- Display to the reporter, once. `Report.tsx:55` shows the new key in
  `data-testid="case-key"`. The page has a copy button and a "saved" check.
- HR does not see it. `Concerns.tsx` renders the case id, category, dates,
  status, level and thread only. It has no reference to the key or digest.

So the key is security-relevant. It is a lookup credential, and the value
stored to check it was unkeyed and not cryptographic.

## What was wrong (before)

- `demoHash` (whistle.ts:79) was an unkeyed FNV-1a pair. It was not a
  SHA-256 digest. Its output was 64 bits (two 32-bit lanes), not a single
  32-bit value, so the brief's "32-bit" framing is slightly off. The
  weakness is still real: a fast, unkeyed, non-cryptographic function
  stored in place of the key, compared in full.
- `newKey` drew 120 bits (24 base-32 characters), below the 128-bit floor.
  It also took modulo 30 of a random byte (a slight bias).

## What changed

File: `apps/web/src/intel/people/whistle.ts`
- Stored value: `keyDigest`, the SHA-256 of the key (`digestOf`, 64 hex
  digits). Field renamed from `keyHash`. The key itself is never stored.
- `caseForKey(cases, key)` (line 98): digests the key, then compares the
  full digest. No prefix match. The key is trimmed and upper-cased first,
  so a lower-case paste still opens a case.
- `newKey()` (line 109): "WB-" and eight groups of four hex digits, from
  `randomHex(16)` (the existing CSPRNG helper). That is 128 random bits.
  The `random` parameter and the private `bytes` helper are removed.
- Seeded demo cases keep working: they store `digestKey(DEMO_KEYS[i])`.
  `DEMO_KEYS` values are unchanged.
- `demoHash` and the base-32 alphabet are deleted. Nothing else used them.
- `list()` (responder view) now returns `PublicCase`, which omits
  `keyDigest` (`publicCase`, line 156). The type is `Omit<Case, "keyDigest">`.
- The header comment now describes the digest rules and states that the
  demo store is in-memory only.

Other files:
- `apps/web/tests/unit/sec5-secrets.test.ts`: new block "F" (4 tests).
- `apps/web/tests/unit/intel-people-store.test.ts` line 55: the key format
  expectation changed to the new 8-group hex form (same specificity).
- `apps/web/e2e/intel-people.spec.ts` line 145: the same expectation
  change. Not a golden file. The golden directory is untouched.

## Tests

sec5-secrets.test.ts, block F:
- `two reports get different 128-bit keys, even with the same text`
- `stores the SHA-256 digest of the key, never the key`
- `a different key with the same 32-bit FNV value does not open a case`
- `the key is in no state copy, responder view or export`

Revert check, run once locally and then restored (byte-identical, verified
with `cmp`): the HEAD version of whistle.ts was swapped in. Result: 5 tests
failed (the four block-F tests above, and the intel key-format expectation).
With the fix restored: 51 of 51 passed.

## Persisted state, audit and exports

- The case store is a separate `createStore`, not part of `DemoState`. It is
  not in the sessionStorage story. `demo/persist.ts` and `demo/state.tsx`
  contain no reference to whistle, which the new test asserts. So no
  `OMIT` entry was needed, and `persist.ts` is unchanged.
- The reporter page and whistle.ts still never call `.audit(` and do not
  touch browser storage or `fetch`. The existing intel test asserts this.
- `concernDoc` (the export) takes named fields only. The new test asserts
  that neither the key nor its digest appears in it.

## Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit=0, 0 TS errors
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit=0, "line length ok (max 80)".
  The rm was not refused.
- `npx vitest run tests/unit/sec5-secrets.test.ts tests/unit/intel-people-store.test.ts`:
  exit 0, 51 of 51 passed
- Adjacent unit files (`intel*`, `module-state*`, `sec5-secrets`):
  exit 0, 20 files, 259 tests passed

Not run:
- The e2e spec `intel-people.spec.ts` was not run. It is not in the required
  checks, and it needs a build and a server on its own port. Only its one
  regex expectation changed.
- ESLint: the repo has no ESLint config, so it could not run.

## Default page text

Unchanged. No translation string or label changed. The one visible change:
the key shown on the reporter page (`Report.tsx:55`) is now in the new form,
"WB-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" (hex, 8 groups), not the old
six base-32 groups. The page text around it is the same. The demo keys
(`WB-DEMO-HARA-0001`, `WB-DEMO-FRAU-0002`) are still listed on the check
page, as before, because they are seeded demo credentials.

## Not changed, and for later review

- Other FNV-style helpers exist and were not reviewed in depth:
  `apps/web/src/payrun/flow/demo.ts:31`, `apps/web/src/talentx/verify/model.ts:49`.
  `apps/web/src/demo/persist.ts:71` is a state-shape stamp, not a secret.
- A real whistleblower service still needs rate limits on key guesses,
  its own backend, and a security review (the module header says so).
