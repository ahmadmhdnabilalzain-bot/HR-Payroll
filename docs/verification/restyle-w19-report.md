STATUS: NOT DONE: 8 of 9 folders complete in code (recruiting partly done, pool-match outside the folder); no browser, e2e, screenshot or conformance check run.

# Restyle report, ID w19 (branch claude/restyle-w19)

Base: origin/claude/join-final at a8cfc09f (already an ancestor of this branch; no merge was needed).
Briefs: docs/briefs/RESTYLE.md and RESTYLE2.md on claude/controller-briefs.

## Folders

| Folder | State | Commit(s) | Notes |
|---|---|---|---|
| staffing | done (code, unit tests) | df296b0a | Two screens; Drawer kept as the sheet (no kit sheet). |
| resume | done (code, unit tests) | df296b0a | One screen. |
| hirepol | done (code, unit tests) | f58045cf | Settings.tsx is also rendered by setup/signing/WhoSigns.tsx: setup owner should check for a doubled card. |
| parttime | done (code, unit tests) | a2b13baa | PersonPage (#/parttime/person/<id>) is NOT restyled and still imports hiring.module.css. |
| tempstaff | done (code, unit tests) | b69089fa (final); WIP snapshots before it | Shell, agencies, workers, schedule, sheets, invoices. |
| hirecost | done (code, unit tests) | b69089fa (final); WIP snapshots before it | Four audited routes plus #/hirecost/req/<key>. |
| emirati | done (code, unit tests) | inside WIP 47adc23b / 330e18f6 | #/intel/nafis, #/intel/pension. New PageTop.tsx and pages.module.css. |
| peopleterms | done (code, unit tests) | inside WIP 47adc23b | Five audited routes plus category drill list. |
| recruiting (excl. panels) | PARTLY | inside WIP 475c6c9e | Hub, board, reports, pool and referrals done. #/people/recruiting/pool-match NOT done: it renders apps/web/src/postings/PoolMatch.tsx, outside this folder. Interviews, offers and postings use the shared FilterList template (unchanged). |

Commits marked "WIP" are snapshots pushed by the stop hook while folders were still being converted. They are not per-folder commits and were not verified when they were made. Their contents are the same as the final working tree for the folders marked done. recruiting/Pool.module.css is new and is in 475c6c9e. The final per-folder state is what the table above describes.

## Checks run (exit codes, on the committed tree)

- `pnpm -r typecheck`: exit 0 (no TS errors).
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- Unit tests, each file run alone from apps/web with `npx vitest run <file>`:
  - hirecost-render.test.tsx: 11/11; hirecost.test.ts: 26/26
  - tempstaff-render.test.tsx: 9/9; tempstaff.test.ts: 34/34; tempstaff-hours.test.ts: 10/10
  - peopleterms-render.test.tsx: 12/12; peopleterms.test.ts: 23/23
  - emirati-render.test.tsx: 22/22; pension-render.test.tsx: 4/4 (plus intel-nav, emirati-words, tokens, boundaries, emirati-state, intel-emirati per the emirati agent: all pass)
  - staffing-core.test.ts: 16/16
  - resume.test.ts: 7/7; attpay-render.test.tsx: 6/6
  - hirepol.test.ts: 23/23; guide-titles: 4/4; flow-words: 31/31; kernel-registry: 21/21
  - parttime.test.ts and parttime-render.test.tsx: 26/26 (2 files)
  - recruiting.test.ts: 29/29; postings.test.ts: 17/17; ui-conformance.test.ts: 6/6; hire-extras-url-refusal.test.tsx: 99/99
- Not run: the full web unit suite; the e2e specs (staffing, resume, hirepol, part-time, peopleterms, tempstaff, hire-cost, emirati, recruiting, job-postings, ats-depth, candidate-tags, video-interviews, hire-extras-seats, intel-workforce, hiring-req); the phone-no-sideways spec; the no-dead-clicks self-tests; leak-bank-hidden; the CSP check.

## Not done

- Screenshots at 1440 x 900 and 390 x 844 into docs/design/visual-v2/restyle/w19/: none taken. No screen has been looked at in a browser, so 390 px, Arabic (RTL) and dark theme are unverified.
- ui-conformance rows (apps/web/tests/unit/ui-conformance.baseline.json and docs/verification/ui-conformance.latest.json): not updated; no measurement was run.
- Merge of origin/claude/join-final: nothing to merge at a8cfc09f.
- recruiting #/people/recruiting/pool-match: outside the folder (postings/PoolMatch.tsx).
- PersonPage in parttime: not restyled.
- Shared templates used as they are (PageHead, PageFoot, Empty, FilterList, Guide, Drawer). Kit gaps reported by the agents: no table, no form-field, no button, no sheet, no tab component in the kit index; EmptyArt not exported from ui/kit/index.ts.

## Gaps outside the folders

- postings/PoolMatch.tsx (pool-match route): old table look.
- setup/signing/WhoSigns.tsx renders hirepol Settings.tsx: check for a doubled card.
- people/hiring/Terms.tsx and ExtrasFields.tsx still use people/hiring/hiring.module.css (not on these routes).
- recruiting.module.css is still used by hirecost, candtags, videomeet, hirestages and panels; it was not trimmed beyond what was unused.

## Strings

No visible string was added or changed in any folder, so no word-file or text-changes.md entry was needed.

## Money and totals

No Money or Hide-amounts helper was changed. The hiring totals (1,395,284.67, 340,659.67, 759,600.00, 295,025.00) were not edited; they were not re-verified by a run in this session.

## Other notes

- A stray empty /tmp/x file from a failed command was removed.
- The WIP commit 47adc23b also picked up a hirecost file that was still being edited at the time. Its commit message does not list hirecost, which is a small inaccuracy in history; the final state of that file is in b69089fa.
