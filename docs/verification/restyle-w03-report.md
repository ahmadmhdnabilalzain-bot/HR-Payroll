STATUS: NOT DONE: 9 of 9 folders committed, but most screens still show shared-template or old looks; no screenshots, no e2e runs.

# Restyle report, w03 (people/more, moves, papers, referrals, requests, safety, talent, team, verify)

Branch: claude/restyle-w03. Base: origin/claude/join-final at a8cfc09f.
Re-merge with join-final: not yet done (join-final has not moved since the base).

## Folders (one commit each)
| Folder | Commit | Restyled | Left |
|---|---|---|---|
| more | 6c476f18 | NewEmployee sign-off block | cover (home/extra/Cover.tsx, outside folder) |
| referrals | 573c6074 | stat tiles, status chips, avatars | FilterList frame, row buttons |
| safety | 2f232aee | policies (versions, read list) | iloe, incidents, insurance |
| talent | e398b5ec | skills, one survey, one course | surveys and training lists |
| papers | c2ef4d57 | status chips, history, visas, warnings | calendar, compliance, emiratisation, pension, letters list; expiring, gov-letters, waiting, pro (people/expiry) |
| requests | 01192766 | KitStatus adapter, cards, status chips | access, changes, helpdesk, splits, travel lists; reply form |
| verify | d302e6d2 | check, expiry, intake list, letter record | intake Take sheet, letter history |
| moves | fe65d45b | board, end, joiners, leavers, offers, requisitions, transfers | referrals page (in referrals folder) |
| team | 7f3a5dba | grades, role sheet, cost centre total, positions status | org chart, overview, sites |

## Screen table (page address, status, kit used)
- #/people/more/cover: NOT DONE (outside folder)
- #/people/more/new: PARTLY (sign-off Card, SectionHeader, StatusChip; FilterList and ApprovalForm shared)
- #/people/moves/board, end, joiners, leavers, offers, requisitions, vacancies, transfers: PARTLY (StatusChip, Card, flat StatTile; FilterList, Sheet, RecordTabs shared)
- #/people/moves/referrals: PARTLY (see referrals)
- #/people/papers/*: PARTLY (see folder table)
- #/people/requests/access, changes, helpdesk, splits, travel: PARTLY (Card, SectionHeader, StatusChip; lists on shared FilterList and RecordTabs)
- #/people/safety/iloe, incidents, insurance: PARTLY or NOT DONE; policies: MOSTLY
- #/people/talent/skills: DONE for own markup (flat StatTile, Card, Avatar, StatusChip; PageHead and tabs shared); surveys and training: NOT DONE
- #/people/team/grades, org/emp-017: DONE for own markup; cost-centres, positions: PARTLY; org, overview, sites: NOT DONE
- #/people/verify/check, expiry: DONE for own markup; intake: PARTLY; letters: list and record DONE, history NOT DONE

## Kit pieces used
Card (all variants), SectionHeader, StatTile (flat and tile), StatusChip, Avatar, ProgressBar. New local adapters: people/requests/KitStatus.tsx, people/verify/Person.tsx, people/more/more.module.css.

## Gaps (outside folders, not fixed)
- Shared templates keep the old look: FilterList, RecordTabs, KeyValues, Sheet, ApprovalForm, PageHead, ReportPage, MonthCalendar, Paper, RowDecision, files/common SheetForm and Field.
- Kit has no Button, list-row, form field, dropzone or Timeline export for EmptyArt; buttons still use ui/button.module.css.
- papers/History.tsx and papers/Status.tsx are shared by other folders (me, time, item); their pills change look there too.
- Checklist.tsx and Settlement.tsx are imported by pay/more/Exit.tsx and resign/Leaving.tsx.
- requests/requests.module.css is imported by me/MyHelp.tsx and me/policies; .card and .cards stay.
- expiry/Screens.tsx serves the expiring, gov-letters, waiting and pro routes (not in this folder).
- perf/competency/* imports talent.module.css; its plain surface stays.

## Tests changed
None. No test was weakened, skipped or deleted; no allow-list entries; e2e/golden untouched.

## Strings added
None.

## Conformance files
docs/verification/ui-conformance.latest.json and apps/web/tests/unit/ui-conformance.baseline.json were not edited. Screen measures probably moved and were not re-measured.

## Checks (exit codes)
- pnpm -r typecheck: exit 0
- node scripts/check-line-length.mjs (pnpm lines): exit 0
- apps/web: npx vitest run tests/unit: exit 0; Test Files 755 passed (755); Tests 9342 passed, 1 skipped (pre-existing skip, none added)

## Not done
- Screenshots (1440x900 and 390x844) into docs/design/visual-v2/restyle/w03/: not taken.
- E2E specs for these pages (desktop, phone, phone-no-sideways, no-dead-clicks): not run.
- Security review flagged KitStatus.tsx as unreviewed at one point (untracked at the time); it is committed now.
