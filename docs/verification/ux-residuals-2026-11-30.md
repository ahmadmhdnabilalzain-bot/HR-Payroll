# Task 34: UX residuals (branch claude/build-ux-residuals, 30 Nov 2026)

## Built
- Pay and recon (G1): Finance step seeded from data
  (`packages/demo-data/src/run-seed.ts`, imported by path, barrel frozen);
  returned-line sample list on the reconciliation screen; 'Re-issue in the
  next file' kept with a visible note (owner call); 'Not a payroll' on the
  commissions screens; item kinds `run-step` and `other-payment`.
- Arabic and wording (G2): Arabic letter templates (`pdf/letterAr.ts`,
  catalogue `renderAr`); settlement-document and resignation PDFs take the
  language; the Arabic font coverage test (the '?' glyph was already fixed
  in the engine, now guarded by a test); docread 'a later step' reworded to
  link to Bills; `regulator()` in `tenant/say.ts` replaces 'central bank'
  for non-bank clients; recon words use `payrollBank()`.
- People lifecycle (G3): gender, Arabic name and role on Add employee; the
  joiner gets a payslip and a leave balance (overlay only, story figures
  asserted unchanged); resignation: leaver checklist and settlement link,
  status 'left' after the last day, agreed shorter notice and notice-start
  edit (audited), palette finds resignations; engine Art 30(4) companion
  leave steps from the leave pack values only.
- Shell modes (G4, `src/ux/shell`): focus tunnel (pay run, settlements),
  undo-history drawer with batch rollback, floating context pill.
- People ideas (G5, `src/ux/people`): drag-to-delegate with keyboard and
  menu equivalents, onion profile, empathetic mode (`#/uxpeople`).
- Flow (G6, `src/ux/flow`): leave picker with team-coverage overlay, live
  letter preview with read-gate, sample-import empty states (3 screens),
  Home sign-off confirmation sheet.

## Routes and registry
`#/uxpeople` (People care, HR and GM). Modules `uxshell`, `uxpeople`,
`uxflow`; item kinds `run-step`, `other-payment`; state slices `uxShell`,
`uxPeople`, `uxflow` (+ `resignChanges`). Registered in
kernel-registry.test.ts, boundaries.test.ts, leak-routes, e2e shards.

## Tests
Unit: arabic-docs-g2, pay-items, ux-shell-modes, ux-people, ux-flow,
resign-lifecycle, people-lifecycle-hire; engine payroll-companion. E2E:
ux-pay-items, ux-people-lifecycle, ux-people-ideas, ux-flow,
ux-shell-modes (shards pay, people, requests). Existing specs changed:
asks-bb1 (tick the read box), four Gender lines (G3).

## Remains / known
- Arabic strings are unreviewed (NEEDS NATIVE REVIEW).
- Other payments foreign currency, file and statement check: task 32.
- ui-conformance ratchet: red before this task on other sessions' screens
  (assets, stock, budgets, bankchan...); latest.json was regenerated; the
  new screens of this task pass except as listed in the report.
- Golden text files change by wording only (G4 adds 'Suggested next steps'
  and a shortcut title to every route, 'Focus' on pay-run routes); headline
  figures unchanged. Regenerate once on the final tree.
- Not run by the lead: the full e2e shards.
