STATUS: IN PROGRESS (3 of 4 folders)

Base: origin/claude/design-joined-c (701e6ee6). Branch: claude/finish-f06.
No sub-agents (FINISH brief). No pull request. No screenshots committed.

| Folder | Class before | Class after | Pages looked at | Still old / why |
|---|---|---|---|---|
| ux | MIXED | NEW | #/uxpeople, #/me/leave, context pill open (1440, 390); #/intel/routing full (1440) | Context pill popover has no lift shadow (kit Card has none; the shared menu elevation lives in ui/templates, outside this folder). |
| pay | MIXED | NEW | #/pay-run/gate/what-if, #/pay-run/more/sandbox, #/payelements, #/pay-run/gate/holds (1440, 390, what-if at 390) | Sandbox plan items and the Save-draft row were not seen with a saved plan (could not reach the save button in the check). |

Checks for ux (real exit codes): pnpm -r typecheck = 0; pnpm lines = 0.
Unit tests run for ux: ux-flow, ux-people, ux-shell-modes, flow-render,
flow-words, shell-pill-docked, boundaries, module-boundary: 6+2 files, all pass.

| payrun | MIXED | NEW | #/pay-run/fix, #/pay-run/pay, #/pay-run/approve, #/pay-run/check (1440, 390) | Dead rules removed (group shadows overridden by the ruled-list rule; approveBox and ibanInput unused). Sticky 'Salary file now' is a wrapper with a kit Card inside so aria-live and refs stay put. |

Pay: money, masks and refusals untouched (only CSS and card wrappers).
Pay checks: pnpm -r typecheck = 0; pnpm lines = 0; unit: pay-wp6, pay-elements,
sandbox-referrals, sandbox-amount-pick, variable-pay, payroll-extras,
payslips-list-render, expenses-reflect, sec4-money-mask,
chairman-hide-amounts, intel-pay, hrflags, salary-file-hidden,
pay-effects-render, boundaries, module-boundary, walkfix-12-settle,
payfx-cutoff-review: 18 files, 152 tests, all pass.

Payrun checks: pnpm -r typecheck = 0; pnpm lines = 0; unit: 38 files
(paycorr-render, payfx-cutoff-review, flow-render, server-parity-view,
pay-effects-render, salary-file-hidden, bankchan-render, runkey-hook,
issued-run-rules, seat-switch-in-page, server-parity, runflow-rules,
bankchan-rules, paycorr-rules, flow-words, boundaries, loanask, ledger,
purchase-work, pay-items, exitdocs-seed, hirepol, leaveadv, stepper,
dashboards-d3, taxreturns, otherpay-rules, runkey, paycorr-words,
crm-boundary, module-boundary, mock-rules, contract-map,
mock-pay-corrections, mock-pay, mock-mirror, http-client, mock-client):
all pass (16 + 22 files, 189 + 319 tests).

Note: the payrun commit first went up with `pnpm lines` at exit 1 (one line
of 81 characters in flow/CheckPage.tsx). A follow-up commit wraps that line;
`pnpm lines` now exits 0.
