STATUS: NOT DONE: folders in progress (1 of 7 committed)

Finisher F07 (branch claude/finish-f07, base origin/claude/design-joined-c).
Measure: `python3 /tmp/modaudit.py` (modaudit.py from claude/controller-briefs).

## Folders

| Folder | Class before | Class after | Pages looked at | Still old, and why |
|---|---|---|---|---|
| books | MIXED | NEW | Recurring journals, Trial balance (e-invoice), Close, Integrity (1440 and 390) | Recurring page's empty states are the shared `ui/templates/Empty` hairline box inside a card (shared, not mine). Form fields now use the inset token `--color-surface-2`. |

## Checks (exit codes)

- books: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; `vitest run tests/unit/books-*` 11 files, 138 tests passed (exit 0).
