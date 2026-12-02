STATUS: DONE

Restyle finisher F06. Base: origin/claude/design-joined-c (701e6ee6). Branch:
claude/finish-f06. Folders: intel, pay, payrun, ux (all under apps/web/src).
No sub-agents (FINISH brief). No pull request. No screenshots committed.
Money, masks, refusals, wording and behaviour unchanged: CSS and card wrappers only.

| Folder | Class before | Class after (modaudit.py) | Pages looked at (1440 / 390) | Still old and why |
|---|---|---|---|---|
| ux | MIXED | NEW | #/uxpeople, #/me/leave, context pill open, #/intel/routing (delegate board), #/people/emp-017 | Context pill popover has no lift shadow: kit Card has none, and the shared menu elevation lives in ui/templates (outside this folder). |
| pay | MIXED | NEW | #/pay-run/gate/what-if, #/pay-run/more/sandbox, #/payelements, #/pay-run/gate/holds | Saved sandbox plan items (Card as li) not seen: no saved plan reached in the check. |
| payrun | MIXED | NEW | #/pay-run/fix, #/pay-run/pay, #/pay-run/approve, #/pay-run/check | Sticky "Salary file now" keeps its wrapper (aria-live, refs) with a kit Card inside. Overridden and unused rules removed. |
| intel | MIXED | NEW | #/intel/law, #/intel/step-up, #/intel/ops-settings, #/intel-pay/wps, #/intel/fraud, #/intel/whatif | Notes are kit Card (tinted or flat) around the old text element; the step-up sheet is a Card around its form, so its raised shadow is gone. |

Changes by kind
- Private card boxes replaced by kit Card (container / informational as the
  content needs), with the layout class kept and the box rules deleted.
- Kit Card has no data attributes: where an element had data-* hooks used by
  tests or e2e (data-sample, data-onion, data-key, data-ready, data-testid),
  the hook stays on an outer element with no visuals and the Card sits inside.
- Where a Card class shares a property with the kit (display), the rule uses
  `[data-pad]` so it wins over the kit's `display: block`.
- Form controls take `transparent` (they sit on the Card surface, as the
  templates' form fields do); inset areas (table heads, rest days, file views)
  take `--color-surface-2`; the sticky table heads take `--color-surface-2`.
- Box shadows removed; the pressed segment ring is an outline; the row rule
  is a `--color-divider` hairline; the dark hint keeps its inverse colour.
- Dead rules overridden by a later rule (pay run group shadows) removed.
- One line over 80 characters (payrun flow/CheckPage.tsx) fixed in a follow-up
  commit: the first payrun push went up with `pnpm lines` at exit 1.

Checks (real exit codes, final run on claude/finish-f06 at 971848b3 + intel commit)
- pnpm -r typecheck: 0 (run after each folder; last run 0)
- pnpm lines: 0 (last run 0; the payrun push 7f650ab6 had exit 1, fixed in 971848b3)
- Unit tests naming the folders, in batches (all pass):
  - ux: ux-flow, ux-people, ux-shell-modes, flow-render, flow-words,
    shell-pill-docked, boundaries, module-boundary (8 files, 125 + 22 tests).
  - pay: 18 files, 152 tests (pay-wp6, pay-elements, sandbox-referrals,
    sandbox-amount-pick, variable-pay, payroll-extras, payslips-list-render,
    expenses-reflect, sec4-money-mask, chairman-hide-amounts, intel-pay,
    hrflags, salary-file-hidden, pay-effects-render, boundaries,
    module-boundary, walkfix-12-settle, payfx-cutoff-review).
  - payrun: 38 files, 189 + 319 tests (paycorr-render, payfx-cutoff-review,
    flow-render, server-parity-view, pay-effects-render, salary-file-hidden,
    bankchan-render, runkey-hook, issued-run-rules, seat-switch-in-page,
    server-parity, runflow-rules, bankchan-rules, paycorr-rules, flow-words,
    boundaries, loanask, ledger, purchase-work, pay-items, exitdocs-seed,
    hirepol, leaveadv, stepper, dashboards-d3, taxreturns, otherpay-rules,
    runkey, paycorr-words, crm-boundary, module-boundary, mock-rules,
    contract-map, mock-pay-corrections, mock-pay, mock-mirror, http-client,
    mock-client).
  - intel: 23 files in three batches, 100 + 92 + 111 tests, all pass.
- ui-conformance.test.ts: 2 of 6 fail (exit 1). Both fail on the base branch
  too, before any F06 change: the baseline lists setup/migration/Fields.tsx:31
  and the file now has its Suspense at line 69; setup is untouched by F06.
  No intel, pay, payrun or ux suspense entry changed. Baseline and latest.json
  not edited (they are not in F06's folders).
- Browser look: preview server on E2E_PORT 4806 (not 4173), built from each
  folder's code; no sideways page scroll at 390 on any screen looked at;
  no page error in the console on any screen looked at.
- No e2e spec was run (not in the FINISH checks). No screenshot is committed.

Not done
- ui-conformance.latest.json rows for these screens were not re-measured (no
  project command run for this brief).
- Context pill and other floating popovers lose their lift shadow; the shared
  elevation belongs to ui/templates and is outside F06's folders.
