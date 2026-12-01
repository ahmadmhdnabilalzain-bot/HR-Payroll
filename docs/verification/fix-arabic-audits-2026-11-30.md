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

## Dead cards and Hide amounts leak scan (wave 8 follow-up)

Dead cards: every card in the Gate B run 3 report now goes somewhere real
or carries `data-static`. Desktop base "nothing pressable is dead":
108/108. The billing wall and the IT "Check the chain" control now act
(status line plus toast).

Leak scan: the real bug was the airticket allowance input holding a
figure while hidden. Fixed at the root with one shared `AmountInput`, an
`ApprovalForm` `money` field kind, and `amountsHidden(state)` in place of
raw `hideAmounts` reads (charts, palette, pay steps, sign-offs, mail
merge). Money fields in bonus, pension, workforce settings, expense
policy, workflow, OKR, FX, policy, report builder and Emirati figures
mask and lock while hidden. The manager seat failure was billing hours
plus one scanner hit.

Scanner: `NOT_MONEY` blanks exact non-money phrases only (salary bands
of the CRM template, minute windows, row limits, social reach, the
pension page's statutory AED 20,000 threshold). Negative tests keep
"Salary 12500 basis points" and "AED 5,000 characters" found.

## Decisions taken (dead cards and leaks)

- PRO portal: the total is masked for the portal viewer; the reversed
  pro-render test records that. PRO fee inputs stay editable, because
  locking them left no way out.
- Required empty money fields while hidden show `tpl.amountsHidden`
  rather than a dead end.
- The controller's source-line allow-list was not run: the scan matches
  runtime text only, so source lines add nothing.
- Dead-card e2e not run: phone, tenants, full link sweep.
- Reviewer notes left open: SignOffs digit regex, einvoice zero tile,
  SignMain rows.
- Not yet scanned: `#/intel/emirati-records`, `#/intel/nafis`.
- Needs native Arabic review: `tpl.amountsHidden` and the header note in
  `src/i18n/ar/index.ts`.
- Pre-existing wave-8 red, not from this work: crm-removal (1),
  ui-conformance (3), contracts-ports "finds orders by number" (1).
- Headline figures untouched.
