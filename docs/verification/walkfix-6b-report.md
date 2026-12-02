STATUS: IN PROGRESS (1 of 7 groups)

# Walk-fix 6b: no form starts on a value the person did not choose

Branch: `claude/walkfix-6b-no-preset`, from `claude/walkfix-6-no-preset`.
Rules: WORKER-RULES.md (origin/claude/controller-briefs), the visual v2
README and walkfix-6-report.md section 4.

## 1. The mechanism (shared, opt-in)

`apps/web/src/ui/templates/ApprovalForm.tsx` gains one optional field
property, `pick` (the words shown while the field is unchosen).

- A field with `pick` starts empty. A select shows `pick` as a disabled
  placeholder option; an input shows it as its placeholder.
- While any `pick` field is empty, Send is `aria-disabled` (not removed),
  so a tap explains what is missing.
- After a tap, each unchosen `pick` field shows its `pick` words in a
  paragraph beside it, and the field gets `aria-invalid`.
- Forms without `pick` are unchanged (30 forms use ApprovalForm; only the
  forms that opt in change).

New strings: `apps/web/src/i18n/en/fixPick.ts` and `ar/fixPick.ts`
(Arabic marked NEEDS NATIVE REVIEW, the existing header).

## 2. Forms

| # | Page | File:line (before) | Result |
|---|---|---|---|
| 1 | `#/time-off/more/corrections` | `time/more/Corrections.tsx:122,125-130` | Fixed: person, state, day, both clock times and reason start empty and gate Send. |

## 3. Tests

| Test file | Covers | Result |
|---|---|---|
| `tests/unit/walkfix6b-corrections.test.tsx` (new, 3 tests) | opens with nothing chosen; Send disabled and messages on tap; Send enabled once chosen | pass |
| `tests/unit/amount-fields-hidden.test.tsx` (run as a regression, unchanged) | ApprovalForm money fields | pass |

## 4. Checks

- Group 1: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0.
