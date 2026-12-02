STATUS: DONE

# F13 restyle finisher: report

Branch `claude/finish-f13`, base `origin/claude/design-joined-c` (701e6ee6).
Folders: payables, payhist, peopleterms, pos, postings, pro, purchase,
recon, residency, resign, review360. No sub-agents, no pull request.

## Folders

| Folder | Class before | Class after | Pages looked at (1440 and 390) | Still old, and why |
|---|---|---|---|---|
| payables | MIXED (1 old CSS) | NEW | #/payables | Tab pills and inputs use the inset surface token now. Inputs are not kit pieces (the kit has no field component). |
| payhist | MIXED | NEW | #/payhist (import page, guard note) | Note moved into a kit Card (informational). Textarea and tab pill use the inset token. |
| peopleterms | MIXED | NEW | #/pterms | Inputs and textarea use the inset token. |
| pos | MIXED | NEW | #/pos (Overview, empty sign-offs) | Till product tiles are pressable buttons, not kit Cards; they use the inset token. Empty state is the shared Empty template, unwrapped. |
| postings | MIXED | NEW | #/careers (both sizes) | Job rows are kit Cards (li, container). Thank-you state is a tinted kit Card; NOT viewed (needs a submitted application). #/postings is not a route in this build. |
| pro | MIXED | NEW | #/people/papers/pro list; case pc-101 Email tab | Email section is a flat kit Card. PRO portal #/pro is a private link and refuses the HR seat, so it was not viewed. |
| purchase | MIXED | NEW | #/purchase/performance, #/purchase/commitments | Drill-down row and select use the inset token. |
| recon | MIXED | NEW | #/pay-run/recon | File tiles are pressable (aria-pressed) inset controls, not Cards. Selected state is the border and accent tint only (the inset ring was removed). |
| residency | MIXED | NEW | #/residency (1440 only) | Textarea uses the inset token. |
| resign | MIXED | NEW | #/resign | Input, letter editor and step marker use the inset token. |
| review360 | MIXED | NEW | #/review360, #/review360/ninebox/cyc-2026-q4 (manager seat) | Each nine-box cell is a flat informational kit Card inside the li (data-n and data-box kept). Inputs use the inset token. |

Audit (`modaudit.py`): before, all 11 folders MIXED with one old CSS file each.
After, all 11 are NEW with 0 old CSS files.

Notes on the swap: `--color-surface` on form fields, table cells and pills
became `--color-surface-2` (the kit's "inset" surface); `--card-line`
borders became `--color-divider-strong`. Boxes that were cards became kit
Cards. Header bars lost their surface. The inset ring on the recon file
tile was removed.

Text, figures, sign-off steps, refusals and guards are unchanged. No
test was edited or skipped, and no allow-list or golden file was touched.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0 (run before and after the final pos fix)
- `pnpm lines`: exit 0, "line length ok (max 80)"
- `npx vitest run` in batches over the 44 unit test files whose names
  or imports name the folders (fixtures excluded):
  - batch 1: exit 0, 22 files, 299 tests passed
  - batch 2: exit 0, 22 files, 329 tests passed
  - after the pos fix: exit 0, 5 pos files, 70 tests passed
- Preview server (`E2E_PORT=4311`, not 4173): started and stopped cleanly.
- Pages: no sideways scroll at 390 (scrollWidth equals clientWidth on
  every page checked); no page errors.

## Not done or not checked

- The FINISH brief's e2e and golden checks were not run (not in its check list).
- ui-conformance rows were not updated (RESTYLE.md only; not in FINISH.md).
- Screenshots are kept outside the repo and not committed.
- Shared `ui/templates` (Empty, the field template) still use
  `--color-surface` and sit outside the owned folders. The Empty box still
  shows inside a list container on resign and in the nine-box placement
  history; that is a template issue.
- Commits were pushed at the end of the folder run, not after each folder.
