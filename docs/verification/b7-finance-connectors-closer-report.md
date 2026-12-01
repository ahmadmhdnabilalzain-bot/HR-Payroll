# B7 finance connectors: closer report, 1 Dec 2026

Branch `claude/b7-finance-connectors`. Code head at this report: `32adb27`
(the report commit follows it). Nothing deployed. No pull request.

## Verdict

Built and wired behind three Setup switches, all OFF by default. Gates
are NOT all green: the golden walk fails (expected: the switches remove
the old connectors rows from the default walk, see below) and the UI
conformance ratchet needs an allow-list change this session may not make.
Stop items for the controller are listed at the end.

## Per feature

| Feature | Setup row (switch) | Pages (switch on) | Built |
|---|---|---|---|
| Accounting connectors | "Accounting connectors", switch `#/fin-switch/connectors`, default OFF | `#/setup/connectors` | Eight generic "Demo connector" packages (labels "Accounting package A-D", "ERP system A-D", no vendor names); mapping from chart; period journal preview whose totals equal the ledger in fils; "Send" writes to a demo outbox with a log; repeat send refused; retry of a failed run. |
| Reports by SFTP | "Reports by SFTP", switch `#/fin-switch/filedrop`, default OFF | `#/filedrop` | Destinations (host must end `.demo.invalid`); key typed once, stored as a reference, never shown again; schedules per report; delivery log with inbox note on failure; "Send now" to the demo outbox. |
| E-invoicing exchange | "E-invoicing exchange", switch `#/fin-switch/einvx`, default OFF | `#/einvx` | Demo connector provider; outgoing list with statuses; resend of a rejected item; append-only message log; a sent invoice cannot be resent. |

Shared: `apps/web/src/finswitch` (switch slice, mirror, `FinGate`, audit,
words). Only HR and General manager may flip a switch; undo available.

## Counts (real runs)

- `pnpm -r typecheck`: web and engine pass after fixing six test-file
  type errors (commit b058d08). Engine vitest: 119 files, 1718 passed, 0
  failed.
- Web unit suite (full, `tests/unit`): last full run 7279 passed, 1
  failed, 1 skipped. The failure is `ui-conformance` (below). The
  `module-wiring-doc` and `leak-routes` failures were fixed (b058d08).
- Seat refusal tests: 19 (`tests/unit/b7-seat-refusal.test.tsx`), refused
  seats: employee, manager, IT. Guard-removal check on the filedrop view:
  the three refused-seat tests failed, then passed after restore.
- e2e `b7-finance` shard (desktop and phone, switches on, main flow and
  refusals): desktop 15 passed, phone 15 passed (4 spec files).
- Shards: ledger 31 passed, 5 skipped; reports 85 passed, 3 skipped;
  leak-bank-hidden 14 passed; blank-ratchet 252 passed; blank-bank 77;
  najma 76; mirsal 75; elnilein 75. All passed.
- `pnpm lines`: ok (max 80).

## Golden lines (STOP for the controller)

`golden` shard: 0 passed, 2 failed (hr and gm).
- hr: 13 lines added, 27 removed. gm: 13 added, 27 removed.
- Removed lines are the old "Named connectors" Setup page, its rows and
  the connector pages. They were visible by default before this branch,
  and the owner's rule is that new features are OFF by default, so they
  now sit behind the switch. The removed set is NOT empty: this needs the
  controller to regenerate the goldens with figure proof.
- Added lines: the three "Accounting connectors / Reports by SFTP /
  E-invoicing exchange" switch rows and their switch screen text, the
  finance pages' own copy when on.
- Diff files: /tmp/claude-0/gates/golden-hr.diff and golden-gm.diff
  (session scratch, not in the repo). Goldens were not edited.

Headline figures: not moved (the golden figure lines are not among the
removed lines).

## Not passing / not done

1. **UI conformance ratchet**: `#/people/team/org` now passes and must be
   dropped from the baseline (`docs/verification/...` baseline is an
   allow-list). Not edited. `ui-conformance.latest.json` regenerated and
   committed (32adb27).
2. **Golden** removed lines (above). Not edited.
3. **Leak routes for the new pages**: `#/filedrop` and `#/einvx` are not
   in `e2e/leak-routes.d` (the generator lists default-on routes only).
   The leak scan with the switches ON was not run. Regenerated
   `connectors.json` removed; `finance-switch.json` added; tenant lists
   now name the three `#/fin-switch/*` routes instead of `#/setup/connectors`.
4. **Arabic**: all new strings have Arabic, flagged `NEEDS NATIVE REVIEW`.
   Not reviewed by a native speaker.
5. **Wording deviations**:
   - The e-invoice status reads "Accepted for exchange in the Demo
     provider", not "accepted by the demo provider": an existing test
     forbids "accepted by" as an authority claim. The owner's brief and
     this test conflict; kept the stricter guard.
   - Some older copy still says "Demo provider" in einvx; new copy says
     "Demo connector".
6. **Connectors packages**: eight generic labels (the existing set), not
   the six named systems the brief listed. No vendor names are used.
7. **Reports by SFTP**: schedules do not fire on a clock (Send now only).
   Failure notes show on the log page, not the global inbox (a new inbox
   provider breaks a frozen test). The typed key is discarded (no key
   vault in the demo).
8. **E-invoicing**: no incoming-invoice screen; no separate "failed" state
   (rejected is the only resend case); switched-off and refused-role
   actions write no audit line.
9. **Security**: guard-removal proof done for the filedrop view only.
   `ConnectorsView` has no switch check of its own; the URL refusal comes
   from `FinGate` in `setup/Setup.tsx`, so a direct render bypasses it.
10. **Hide amounts**: money uses the existing Money component; no new
    scan of the three pages with switches on beyond the e2e specs.
11. **Clock and words**: no `new Date()` or `Date.now()` added outside
    `main.tsx`; no "approved" or "approval" in new strings. The word
    "approve" appears in older base-state identifiers only.
12. **Repository move**: the remote reported the repository moved to
    MubinFlow; pushes to the current remote succeeded.

## Pushed commits

2f091df switch foundation · 137de62 connectors · 8a931b3 SFTP reports ·
09d215e e-invoicing · 5c755f9 seat refusal tests · 4a46824 e2e specs ·
b058d08 gate fixes · 32adb27 conformance audit.
