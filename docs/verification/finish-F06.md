STATUS: IN PROGRESS (2 of 4 folders)

Base: origin/claude/design-joined-c (701e6ee6). Branch: claude/finish-f06.
No sub-agents (FINISH brief). No pull request. No screenshots committed.

| Folder | Class before | Class after | Pages looked at | Still old / why |
|---|---|---|---|---|
| ux | MIXED | NEW | #/uxpeople, #/me/leave, context pill open (1440, 390); #/intel/routing full (1440) | Context pill popover has no lift shadow (kit Card has none; the shared menu elevation lives in ui/templates, outside this folder). |
| pay | MIXED | NEW | #/pay-run/gate/what-if, #/pay-run/more/sandbox, #/payelements, #/pay-run/gate/holds (1440, 390, what-if at 390) | Sandbox plan items and the Save-draft row were not seen with a saved plan (could not reach the save button in the check). |

Checks for ux (real exit codes): pnpm -r typecheck = 0; pnpm lines = 0.
Unit tests run for ux: ux-flow, ux-people, ux-shell-modes, flow-render,
flow-words, shell-pill-docked, boundaries, module-boundary: 6+2 files, all pass.

Pay: money, masks and refusals untouched (only CSS and card wrappers).
Pay checks: pnpm -r typecheck = 0; pnpm lines = 0; unit: pay-wp6, pay-elements,
sandbox-referrals, sandbox-amount-pick, variable-pay, payroll-extras,
payslips-list-render, expenses-reflect, sec4-money-mask,
chairman-hide-amounts, intel-pay, hrflags, salary-file-hidden,
pay-effects-render, boundaries, module-boundary, walkfix-12-settle,
payfx-cutoff-review: 18 files, 152 tests, all pass.
