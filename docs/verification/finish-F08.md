STATUS: IN PROGRESS (2 of 11 folders)

Restyle finisher F08. Base: origin/claude/design-joined-c (701e6ee6).
Measure: modaudit.py from origin/claude/controller-briefs, run from the repo root.

| Folder | Class before | Class after (script) | Pages looked at (1440 and 390) | Still old, and why |
|---|---|---|---|---|
| shifts | MIXED (3 CSS files) | NEW | Roster, Open shifts and swaps, Coverage, Patterns and rules | - |
| assist | MIXED (2 CSS files) | NEW | Assistant (ask), Assistant rules, Scan receipt | - |

Decisions made in this pass:
- Card wrap: a private card box (list, panel) is replaced by a kit Card (`pad="none" container`) around the same markup; the old rule is deleted.
- Form controls (input, select, textarea, chip, switch, control) had `background: var(--color-surface)`. They are not cards; they now use `--color-raised`, the same white in light themes, so they keep their look.
- Hairlines between rows used `--card-line`; they now use `--color-divider` (the kit's flat-card line).
- Shadow-as-outline (focus, flag and hover marks) became `outline` with a negative offset, same width and colour.

Exit codes (real, foreground), latest run: typecheck=0, lines=0. Vitest assist: tests/unit/assist-rules, assist-ai-ui, assist-ai-model, assist-receipt, assist-draft, style-rules = 0 (89 tests). Vitest shifts: 0 (79 tests).
