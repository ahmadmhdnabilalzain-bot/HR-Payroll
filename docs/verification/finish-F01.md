STATUS: DONE

# Restyle finisher F01: people (branch claude/finish-f01)

Base: origin/claude/design-joined-c (701e6ee6). Brief: docs/briefs/FINISH.md
on claude/controller-briefs. No sub-agents, no pull request, no send_message.

## Folder result (modaudit.py)

| Folder | Class before | Class after | Old CSS files before | Pages looked at (desktop 1440 / phone 390) | Still old and why |
|---|---|---|---|---|---|
| people (whole, incl. sub-folders below) | MIXED | NEW | 14 | see rows below | nothing flagged |
| people/hiring | (part of MIXED) | clean | 1 (4 rules) | Request a hire: 1440 and 390 | none |
| people/appraisal | (part of MIXED) | clean | 1 (4 rules) | Review (apr-cyc-2026-q4-emp-007): 1440 and 390 | none |
| people/team | (part of MIXED) | clean | 3 | Org chart: 1440 and 390; Overview: shot only | none |
| people/expiry | (part of MIXED) | clean | 1 (1 rule) | Expiring papers: 1440 and 390 | none |
| people/talent | (part of MIXED) | clean | 1 (7 rules) | Skills: 1440 and 390 | none |
| people/files | (part of MIXED) | clean | 1 (2 unused rules removed) | E-signatures list (files/signatures): 1440 only | 390 not viewed |
| people/esign | (part of MIXED) | clean | 1 (2 rules) | Signing link (esign/link): 1440 only, shows the "Link needed" state | 390 not viewed; list state not reached |
| people/requests | (part of MIXED) | clean | 1 (4 rules, 3 unused removed) | Sign-off splits: 390 only | 1440 not viewed |
| people/verify | (part of MIXED) | clean | 1 (2 rules) | Check a letter: 1440 and 390 | none |
| people root (DateField, Picker, Profile) | (part of MIXED) | clean | 3 | Employee profile (emp-001): 1440 only | 390 not viewed |

Not restyled: none of the folders was skipped. Every page under people
renders kit blocks and the ui/templates shell already.

## What changed (look only; no logic, text, guard or figure changed)

- Private `var(--color-surface)` card and control fills now use
  `var(--color-raised)`, the token the kit names for raised surfaces
  (sticky action bars, inputs, menus, nodes). There is no kit input
  component, so inputs take the raised token rather than a kit piece.
- Private `box-shadow` rings replaced by an `outline` (no shadow).
- Popover shadows (`--shadow-pop`) replaced by a hairline border on raised
  menus (DateField, Picker).
- Team: the org tree is now wrapped in a kit `Card` (container), and
  the `.group` lists already sat inside `Card` (surface rule removed).
- Talent: the matrix's divider moved from `box-shadow` to logical
  `border-inline-end`; the separate RTL override was deleted.
- Dead rules removed where no TSX referenced the class: files `.panel`,
  `.mark`; requests `.card`, `.card p`, `.card ol`, `.search`; grades
  `.panel`; talent `.plain`.
- `Profile.module.css` is also imported by `src/emirati/ProfileBlock.tsx`
  (outside my folders): its only edits are the cover border and avatar
  ring token, which the emirati block inherits. Look is equivalent; listed
  here so the owner of emirati knows.

## Tests (exit codes read directly, never through a pipe)

Unit tests run per folder, foreground, `npx vitest run <files>`:

| Folder | Test files | Result |
|---|---|---|
| hiring | hire-form-start, hirecost, hiring, desk-hiroi, hirepol, requestGaps | exit 0; 6 files, 105 tests passed |
| appraisal | appraisal, manager-home-decisions, appraisal-outputs, tenant-letterhead | exit 0; 4 files, 56 passed |
| team | team, route-guard | exit 0; 2 files, 25 passed |
| expiry | item-page, home-board, pro-desk, pro-transaction, reflect-where, palette-actions, expiry-feed, pro-render, fleet | exit 0; 9 files, 163 passed |
| talent | talent | exit 0; 1 file, 9 passed |
| files, esign, requests, verify | absence, esign-d5, walkfix8-change-details, requests-wp14, policies-h15, verify-wp27, asks | exit 0; 7 files, 74 passed |
| people root | walkfix-12-settle, walkfix-12-exit, walkfix-12-leave | exit 0; 3 files, 15 passed |

Final whole-repo checks (after the last commit):

- `pnpm -r typecheck` exit 0
- `pnpm lines` exit 0 (line length ok, max 80)
- Not run: the whole web suite, the link walk, the golden shard, e2e specs.
  The brief excludes them; I did not add, skip or edit any test or golden file.
- Unit test files changed: none. Conformance baseline rows: none changed.

## Visual checks

Preview server: `node scripts/e2e-shard.mjs serve` with E2E_PORT=4801
(the build was rebuilt after each folder). Sign-in by
`localStorage.setItem('signedIn','hr')`, then reload. Screenshots are in
the scratchpad, not committed. Sideways overflow measured 0 px on all
shots; no page errors.

Found while looking, not fixed (outside my folders):
- Employee profile, Equipment section (src/it/Equipment.tsx, folder `it`):
  the "Old 7 years" chip and the "Ask for a replacement" button spill past
  the row edge at 1440. Pre-existing, not from these changes; owner of `it`.
- Talent/hiring stage names longer than their input are cut by the input
  box at 390 (normal text-field behaviour, text is still in the field).

## Commits (pushed to claude/finish-f01, no pull request)

- 6ab5f88f people/hiring
- 34e001ec people/appraisal
- de1a4a29 people/team
- 38de81f4 people/expiry
- 71bf5304 people/talent
- ce3c3204 people/files
- d1f2b139 people/esign
- 6571a471 people/requests
- f881b96a people/verify
- 8cc3df42 people root (DateField, Picker, Profile)
- this commit: docs/verification/finish-F01.md
