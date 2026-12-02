STATUS: NOT DONE: in progress (1 of 11 folders)

Restyle finisher F08. Base: origin/claude/design-joined-c (701e6ee6).
Measure: `python3 modaudit.py` from origin/claude/controller-briefs.

| Folder | Class before | Class after (script) | Pages looked at (1440 and 390) | Still old, and why |
|---|---|---|---|---|
| shifts | MIXED (3 CSS files) | NEW | Roster, Open shifts and swaps, Coverage, Patterns and rules | - |

Exit codes (real, foreground):
- shifts: typecheck=0 lines=0; vitest tests/unit/shifts.test.ts shift-change.test.ts rotation.test.ts audit-coverage.test.ts desk-cover.test.ts = 0 (79 tests)
