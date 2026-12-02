STATUS: NOT DONE: all seven folders are NEW by the script, but one desk unit test (desk-render-building, Hide amounts) fails the same way on the base commit; needs an owner decision

Finisher F07 (branch claude/finish-f07, base origin/claude/design-joined-c).
Measure: `python3 /tmp/modaudit.py` (modaudit.py from claude/controller-briefs).

## Folders

| Folder | Class before | Class after | Pages looked at | Still old, and why |
|---|---|---|---|---|
| books | MIXED | NEW | Recurring journals, Trial balance (e-invoice), Close, Integrity (1440 and 390) | Recurring page's empty states are the shared `ui/templates/Empty` hairline box inside a card (shared, not mine). Form fields now use the inset token `--color-surface-2`. |
| crm | MIXED | NEW | Opportunity (Timeline panel), Leads, Reports, Quotation, Pipeline (1440 and 390) | Form fields and the leads table now use the inset token or no surface. The three record panels (timeline, attachments, activities) are kit Cards with a SectionHeader. |
| perf | MIXED | NEW | Competency gaps, Competency new, Feedback give, Values manage, Improvement plans (switches turned on at `#/perf-extras`; 1440 and 390) | Sticky first column of the competency table uses `--color-raised` (opaque, so scrolled cells do not show through). Form fields use `--color-surface-2`; row hairlines use `--color-divider`. |
| talentx | MIXED | NEW | Pay proposals, Background check cases, plus the Talent switches page (1440 and 390) | Form fields and filter chips use `--color-surface-2`; row hairlines use `--color-divider`. Nothing else changed. |
| desk | MIXED | NEW | Daily work front (link rows), Building and energy, Office space, Remit, Hiroi (1440 and 390) | Stat strip items are kit `Card as="li" variant="flat" informational`; link rows are `Card as="li" container pad="none"` around the unchanged `RowLink`. The shared `Empty` and `RowLink` are not mine and are unchanged. The shared 'warn' notices and inputs use `--color-surface-2`. |
| entities | MIXED | NEW | Entity profile (1440 and 390), Group view setup, Ledger; letterhead preview NOT seen (see note) | Letterhead preview sides are a `Card variant="flat" informational` inside a plain wrapper that keeps `lang`, `dir` and `data-testid`. The entity switcher menu uses `--color-raised` (the menu token). Form fields and the switch button use `--color-surface-2`. |
| insights | MIXED | NEW | Add data by file (import), Scheduled imports, Campaign insights (1440 and 390) | Selects and the paste box use `--color-surface-2`. The schedules table scrolls inside its own region at 390 px (as the brief allows). |

## Checks (exit codes)

- books: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run tests/unit/books-*` 11 files, 138 tests passed (exit 0).
- crm: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run` on the 14 `crm*` unit files, 222 tests passed (exit 0); and 5 crm-referencing unit files (wiring-crm-stock, wiring-crm-sales, contracts-crm-port, module-boundary, helpdesk-boundary), 38 tests passed (exit 0).
- perf: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run` on the 17 `perf-*` unit files, 207 tests passed (exit 0); and `sec4-competency-forged`, `sec4-switch-undo`, `sec4-values-scope`, 43 tests passed (exit 0).
- talentx: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run` on the 22 talentx/verify/talent unit files, 236 tests passed (exit 0); cross-folder guards boundaries, module-state, leak-routes, 23 tests passed (exit 0).
- desk: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; 72 desk unit files in 4 batches: 293, 207 passed + 1 FAILED, 185, 175 passed. The one failure is `tests/unit/desk-render-building.test.tsx` > 'shows no amount, so Hide amounts has nothing to mask' (a bare `10188` is read as money). It FAILS THE SAME WAY ON THE BASE COMMIT (checked with `git stash`), so it is not caused by this restyle. Not changed (no test edits in this wave); needs an owner decision.
- entities: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run` on the 31 entities unit files, 386 tests passed (exit 0).
- Note: I could not reach the letterhead preview in the demo (the `letterhead-en` block did not render on `#/entities/profile/e-gulf`, `e-digital`); the change there is markup only, so I looked at the profile and ledger pages instead. Left for a look by the owner.
- insights: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run` on the 18 insights unit files, 254 tests passed (exit 0).

## Final measure (modaudit.py on the final commit)

books NEW 0, crm NEW 0, perf NEW 0, talentx NEW 0, desk NEW 0, entities NEW 0, insights NEW 0 (old-CSS count 0 in every folder).

## Scope and notes

- Only files under apps/web/src/{books,crm,perf,talentx,desk,entities,insights} and docs/verification/finish-F07.md changed. Nothing in ui, shell, nav, demo or i18n.
- No test was changed, skipped, or deleted; no allow-list, baseline or golden file was touched.
- No new strings, so no text-changes.md or word-file edits; no visible wording changed.
- Shared pieces that look old but are not mine (reported, not edited): `ui/templates/Empty` draws a hairline box inside cards (seen in books recurring and crm); `ui/RowLink` is used as is for the desk link rows.
- Inputs have no kit component, so form fields use the inset token `--color-surface-2`; row hairlines use `--color-divider`; the sticky competency cell uses `--color-raised`; the entity menu uses `--color-raised` (its menu token).
- The remote answered "This repository moved" on every push (to MubinFlow.git). Pushes still landed on claude/finish-f07 (ls-remote matches HEAD).
- Screenshots were taken to a scratchpad folder and not committed.
