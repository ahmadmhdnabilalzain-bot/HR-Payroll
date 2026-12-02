STATUS: NOT DONE: 5 of 11 folders are not page folders and cannot become NEW (pension, videomeet, theme, autofix, components); the grid spreadsheet view was not reached in the browser, so it is not visually checked.

# Finisher F15 report

Branch `claude/finish-f15`, base `origin/claude/design-joined-c` (701e6ee6). One commit per restyled folder, pushed after each. No pull request, no deploy, no send_message, no sub-agents (the brief says none).

## Folders

| Folder | Class before | Class after | Pages looked at | Still old, and why |
|---|---|---|---|---|
| warnings | MIXED | NEW | `#/warnings` (1440), `#/warnings/settings` (1440 and 390) | Nothing in the folder. New local `Block.tsx` (a kit Card with SectionHeader head) replaces the old div-and-h2 blocks. Private row and list styling removed. |
| wfhagent | MIXED | NEW | `#/wfh-agent/people` (1440). The 390 shot was taken but not viewed. | Nothing. Field background moved to the inset token. |
| workflow | MIXED | NEW | `#/workflow` (1440). The 390 shot was taken but not viewed. | Nothing. Chip surface moved to the inset token. |
| pension | MIXED | MIXED | none (sections only) | Renders sections inside other owners' pages (emirati/PensionPage, reports, hrflags, pay). It owns no page shell, so it cannot get the templates import the rule asks for. Its sections already use kit Card and SectionHeader. It imports `intel/workforce/intel.module.css`, which is outside my folders. Left alone. |
| videomeet | MIXED | MIXED | none (sections only) | Same as pension: `VideoBlock` and `VideoBookLink` are sections inside recruiting panels. Already on kit Card. Left alone. |
| theme | OLD | OLD | none | `tokens.css` defines the tokens the kit reads (`--elev-*`, `--card-line`); removing them would break the kit. `shell-motion.css` styles the shared `ui/glide` segment indicator used app-wide, outside my folders. Left alone. |
| asks | OLD | NEW | `#/me/ask` (1440, 390 shot). Request form `#/me/ask/new/hr-letter-salary` taken, not viewed. | Nothing new. Request cards are kit Card links; form sections are kit cards; surfaces moved to tokens. |
| autofix | OLD | OLD | none | Renders one chip (`FixChip`), not a page. Its only flagged rule is a button background. Left alone. |
| components | OLD | OLD | none | `components/explain` is the shared explain drawer used on many pages (a drawer, not a page). Left alone; it is outside the scope of one finisher. |
| grid | OLD | NEW | `#/people` in list view only (1440). The spreadsheet view was not reached. | Spreadsheet view NOT visually verified. Sheet wrapped in a kit container Card; private surfaces moved to tokens; cell change and error rings became outlines; sticky bar drops its resting shadow. |
| item | OLD | NEW | `#/item/okr/kr-q4-017-1` (1440, 390 shot taken, not viewed) | Nothing. Blocks, next steps and history are kit Cards. |

## Checks (real exit codes, foreground)

- `pnpm -r typecheck`: exit 0
- `node scripts/check-line-length.mjs` (`pnpm lines`): exit 0
- `npx vitest run` batch A (warnings x5, wfhagent x2, workflow x3): exit 0, 10 files, 125 tests passed
- `npx vitest run` batch B (asks x5, grid x2, item x1): exit 0, 8 files, 68 tests passed
- Sideways overflow at 390 px: 0 px on every page shot.
- Console page errors during the shots: 0.
- e2e specs were not run (the FINISH brief does not ask for them).

## Strings, tests, goldens

- No visible string changed. No new strings.
- No test changed, skipped or deleted. No allow-list, baseline or golden file touched.
- New file: `apps/web/src/warnings/Block.tsx`.
- Two new CSS classes: `warnings.module.css` `.bare` and `asks.module.css` `.cardStack`.
- Grid: `box-shadow` on `.cell[data-changed]`, `.cell[data-bad]` replaced by `outline` (state indicator, not a card). `.bar` `box-shadow` removed.

## Mistakes to know about

- My shell command wrote an empty file to `/blockify.py` at the filesystem root, and a log to `/serve2.log`. Both are outside the repo and not committed. A later `rm` of `/blockify.py` was refused by the safety check. Please delete both by hand.

## Not done

- Grid spreadsheet view not checked on screen.
- Phone (390) screenshots for wfhagent, workflow, asks request form, item were taken but not viewed.
- Five folders (pension, videomeet, theme, autofix, components) stay MIXED or OLD, as explained above. They need the controller to say whether they should be counted as page folders at all.
