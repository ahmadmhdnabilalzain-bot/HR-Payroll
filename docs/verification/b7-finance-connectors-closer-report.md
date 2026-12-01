# B7 finance connectors: closer report, 1 Dec 2026 (revision 2)

Branch `claude/b7-finance-connectors`. Code head before this report:
`f6e787d`. Nothing deployed. No pull request. This revision answers the
controller review of `2725fc6` (three required fixes).

## Per feature

| Feature | Setup row and switch (default OFF) | Pages | Behaviour |
|---|---|---|---|
| Accounting connectors | "Accounting connectors" row; switch screen `#/fin-switch/connectors` | `#/setup/connectors` (always visible, base text when OFF) | When ON: "Demo connector" packages, period preview (totals equal ledger in fils), Send to demo outbox with log, outbox panel. When OFF: the base page as it was before this branch. |
| Reports by SFTP | "Reports by SFTP" row; `#/fin-switch/filedrop` | `#/filedrop/destinations`, `/schedules`, `/log` | Demo host only (`.demo.invalid`); key typed once, stored as a reference, never shown again; schedules; delivery log; Send now to demo outbox. |
| E-invoicing exchange | "E-invoicing exchange" row; `#/fin-switch/einvx` | `#/einvx/outbox`, `#/einvx/log` | Demo connector; status list; resend of rejected items; append-only log; sent invoices cannot be resent. |

Shared: `apps/web/src/finswitch` (switch slice, mirror, `FinGate`, audit,
words). Only HR and General manager flip a switch; each flip has undo.

## Controller review, item by item

1. **Named connectors restored.** With the connectors switch OFF,
   `#/setup/connectors` renders the base text and behaviour of the branch
   parent (`18cecbc`). Base words are kept verbatim; the new parts are ON
   only. Setup.tsx no longer wraps the connectors line (`git diff 18cecbc`
   is empty for that line). Commit `8bea502`.
   - Proof: golden hr and gm, REMOVED 0, ADDED 13 each (below).
2. **Switched-on leak routes.** `apps/web/e2e/leak-routes.on/finance-switch.json`
   lists `#/setup/connectors`, `#/filedrop/*` and `#/einvx/*` for hr and gm
   (six routes each). The walk in `e2e/leak-scan.spec.ts` clicks "Switch
   on" for each feature first. Employee, manager and IT are not listed.
   Commit `5774e38`.
3. **Ratchet tightened.** `#/people/team/org` removed from
   `tests/unit/ui-conformance.baseline.json` (it passes now). Commit
   `97a5a22`. `ui-conformance` unit test: 6 of 6 pass.

## Counts (real runs, at `f6e787d` unless stated)

- `pnpm -r typecheck`, `tsc -p tsconfig.node.json`, `tsc --noEmit`: exit 0.
- `pnpm lines`: exit 0 (max 80). A git-ignored `e2e-progress` folder had to
  be removed first.
- Unit subset: connectors, finswitch, seat refusal, leak-routes, ui
  conformance, kernel registry, module state, filedrop, einvx: all pass
  after the regeneration below. Before it, 213 of 218 passed (the five
  leak-route failures came from the stale lists).
- Full web unit suite: last complete run before the controller review
  was 7279 passed, 1 failed (the ratchet, now fixed). **Not rerun in full
  after the connectors restore.** Engine suite: 1718 passed, 0 failed.
- e2e `b7-finance` shard: 30 passed, 0 failed (15 desktop, 15 phone). The
  switch spec now expects the base Named connectors page when OFF; the
  connectors, filedrop and einvx specs are unchanged except where noted
  in the commit.
- Golden (`golden-text.spec.ts`, desktop, GOLDEN_WRITE to a scratch
  folder, committed goldens untouched): 2 passed.
  - **hr: REMOVED 0, ADDED 13.**
  - **gm: REMOVED 0, ADDED 13** (same 13 lines).
  - Added lines: three headings `## #/fin-switch/connectors`,
    `## #/fin-switch/einvx`, `## #/fin-switch/filedrop`; "Finance features";
    the Setup rows and the switch screen copy ("Accounting connectors",
    "Reports by SFTP", "E-invoicing exchange", "Switch on", the three
    descriptions); the `[aria-label] Finance features` label.
  - Lists: /tmp/claude-0/gates/removed-hr.txt, added-hr.txt (and -gm).
- Earlier shards (before the connectors restore, not rerun): ledger 31
  pass, reports 85 pass, leak-bank-hidden 14, blank ratchet 252, blank bank
  77, najma 76, mirsal 75, elnilein 75.

**Golden goldens need the controller's regeneration** for the 13 added
lines (the new Setup rows and the three finance screens). That is the
expected change from the owner's brief: new text only on the Setup row and
the switch screen. No golden file was edited.

## Not done / follow-ups (per controller)

1. SFTP schedules do not fire on a clock (Send now only).
2. Incoming e-invoices are not built.
3. Arabic: every new string has an Arabic version, flagged
   `NEEDS NATIVE REVIEW`. Not reviewed by a native speaker.
4. E-invoice status reads "Accepted for exchange in the Demo provider", not
   "accepted by the demo provider": an existing test forbids "accepted by"
   as an authority claim. Kept the stricter guard.
5. Connectors: eight generic packages (the existing set), not the six named
   systems in the brief. No vendor names.
6. SFTP failure notes appear on the log page, not the global inbox (a new
   inbox provider breaks a frozen test). The typed key is discarded (the
   demo has no key vault).
7. E-invoicing: no failed state separate from rejected; switched-off and
   refused-role actions write no audit line.
8. `ConnectorsView` has no switch check of its own by design now (base page
   when OFF); the new parts are gated inside it.

## Commits

2f091df switch foundation · 137de62 connectors (first) · 8a931b3 SFTP
reports · 09d215e e-invoicing · 5c755f9 seat refusal tests · 4a46824 e2e
specs · b058d08 gate fixes · 32adb27 conformance audit · 2725fc6 first
closer report · 97a5a22 ratchet · 5774e38 switched-on leak routes ·
8bea502 connectors base render when OFF · f6e787d route lists regenerated ·
(this report commit follows).
