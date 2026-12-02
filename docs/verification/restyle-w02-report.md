STATUS: NOT DONE: the page shell and the lists are still the shared templates (ui/templates: PageHead, FilterList, RecordTabs, KeyValues, StatusPill), and the kit has no templates yet, so "shell and list from the kit" cannot be met in these folders. Cards, headings, stat tiles, status chips and private CSS are converted in all five folders.

Worker: w02. Branch: claude/restyle-w02. Base: origin/claude/join-final at a8cfc09f (unchanged when I merged; no merge needed). Owned folders, in order: esign, exit, expiry, files, hiring (appraisal and growth excluded, as briefed). Changes are confined to those folders; no shell, ui, nav or word file of another module was touched. No pull request, no deploy.

## Folders

| Folder | Done | Commits |
|---|---|---|
| esign | Yes, for the signing blocks, the compact paper row and the paper lists (Card, SectionHeader, StatusChip). Its list screens (profiles, links) are FilterList only, so they are unchanged. | 363c4b1e |
| exit | Yes for the reasons summary (informational Card on the page grid). The list and record are shared templates. | 14016189 |
| expiry | Yes: counts are flat StatTiles, status words are StatusChips (chipTone maps the old tones), the list no longer sits in a second card, government letters drop the same wrapper. | c57fc2fb, a9929596, 8c95a8af |
| files | Yes for the per-person document cards (Card, SectionHeader). The version list sits inside its card. | b168664b |
| hiring | Yes for the request form (five SectionHeaders, draft note as a tinted kit Card, empty cost summary as an informational Card), the budget track (informational Card), the stage list and the verdict (tokens, no private outline). | 789eeda5 (amended) and the summary fix in the same commit |

## Screens

| Page address | File | Kit used | Done |
|---|---|---|---|
| #/people/esign/profiles, #/people/esign/links | esign/Esign.tsx | FilterList (shared) | Not: shared list shell |
| #/people/esign/link/:key, #/me/sign | esign/Esign.tsx, esign/Sign.tsx, esign/PaperRow.tsx | Card, SectionHeader, StatusChip | Yes (PageHead is shared) |
| #/people/exit | exit/Exit.tsx | Card (informational), SectionHeader, StatusChip; FilterList shared | Partly |
| #/people/exit/:id | exit/Exit.tsx | RecordTabs, KeyValues (shared) | Not |
| #/people/papers/expiring | expiry/Expiring.tsx, CountTiles.tsx, tone.ts | StatTile (flat), StatusChip; FilterList shared | Yes, shell shared |
| #/people/papers/gov-letters | expiry/GovLetters.tsx | StatTile (flat), StatusChip; FilterList, RecordTabs shared | Yes, shell shared |
| #/people/papers/waiting | expiry/Waiting.tsx | StatusChip; FilterList shared | Yes, shell shared |
| #/people/files/documents | files/Documents.tsx, files.module.css | Card, SectionHeader; FilterList shared | Partly (list shared) |
| #/people/files/documents/:id | files/Documents.tsx | Card (container), SectionHeader; RecordTabs shared | Yes, shell shared |
| #/people/files/signatures, /:id | files/Signatures.tsx (SignBlock from esign) | FilterList, RecordTabs shared; SignBlock on kit | Partly |
| #/people/hiring/budget | hiring/Budget.tsx | StatTile, Card (already on kit; unchanged this session) | Partly |
| #/people/hiring/requests | hiring/RequestList.tsx | FilterList shared | Not (unchanged) |
| #/people/hiring/requests/:id | hiring/RequestRecord.tsx | Card, track as informational Card | Partly |
| #/people/hiring/requests/new | hiring/RequestForm.tsx | Card, SectionHeader, tinted Card | Partly (ExtrasFields is in hirepol, not mine) |

## Strings added

None. No visible word, label, heading or number was changed. No text-changes entries needed.

## Tests changed

None. No unit or e2e test was edited, skipped or deleted. No allow-list or baseline entry was added.

## Needed outside the owned folders

1. Kit page shell and list templates (PageHead, FilterList, RecordTabs, KeyValues, SheetForm and StatusPill live in ui/templates). The kit has none yet, so every list and record shell here stays on the old look.
2. FilterList row-action cell (expiry rows): the Open, Start renewal and Share with PRO actions stack tall, and the row content is centred against them. This is the shared template's cell layout; my side now wraps the actions in one row.
3. The grey "1 Held" tile on #/people/exit comes from the shared list template, not this folder.
4. hirepol ExtrasFields (the "Package and requirements" block on the request form) is not on the kit.
5. files/files.module.css is imported by time/more (Clock, Corrections, Cover, Encash, LeaveFor). The classes they use (.hint, .stack, .panel, .row, .value, .mark) are kept as they were; only classes used by files alone were removed or changed.
6. Button family (ui/button.module.css) is shared. There is no kit Button, so buttons, the underlined "View" and "Share with PRO" links are unchanged.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0 (after every folder).
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- Unit tests, by area (vitest run on the files that reference each area):
  - esign set: 32 files, 518 tests, exit 0.
  - exit, expiry and files set: 43 files, 708 tests, exit 0. Expiry set on its own (before the status-chip change): 73 files, 1080 tests, exit 0.
  - hiring set, final: 32 files, 618 tests, exit 0.
- Playwright against the preview build (E2E_BASE_URL=http://localhost:4173). The brief's `node scripts/e2e-shard.mjs serve` is not at the repo root, so I ran Playwright directly.
  - esign-provider, hiring, hiring-req, exit-settlement (both projects): 26 passed, 6 skipped (phone-only or desktop-only by the specs' own rules), 0 failed. hiring and hiring-req re-run after the last changes: 11 passed, 3 skipped, exit 0.
  - no-dead-clicks, `--grep self-test`: 3 passed, 3 skipped, exit 0.
  - no-dead-clicks, full suite: NOT completed. The owner-named surfaces and the chart crawl take longer than the tool's 580 s limit. 18 results were green before I stopped it; the rest did not run.
  - phone-no-sideways (phone project): 24 passed, exit 0.
  - exit-files, expiry-papers, esign-d5: 11 passed, 4 failed, 1 skipped. All four failures also fail on the base build (origin/claude/join-final, built in a temporary worktree), so they predate this work: exit-files desktop and phone; esign-d5 phone (the "To sign" segment is not found); expiry-papers phone (the "Labour cards" segment is behind "Filter" on a phone).
- UI conformance (`pnpm ui:conformance --hash ... --list`) on the ten owned screens that it audits: 10 of 10 conforming, 0 failing in every check. No baseline row exists for these screens, so no row was updated and tests/unit/ui-conformance.baseline.json and docs/verification/ui-conformance.latest.json are unchanged.

## Screenshots

Folder docs/design/visual-v2/restyle/w02/, JPEG at quality 70, 1440 x 900 and 390 x 844, light theme, English, signed in as HR (the employee for me/sign). Each file is under 90 KB.

- people-papers-expiring-{1440x900,390x844}.jpg
- people-papers-gov-letters-{1440x900,390x844}.jpg
- people-papers-waiting-{1440x900,390x844}.jpg
- people-exit-{1440x900,390x844}.jpg
- people-files-documents-emp-017-{1440x900,390x844}.jpg
- people-files-signatures-offer-3Aoffer-005-{1440x900,390x844}.jpg
- people-hiring-requests-hreq-005-{1440x900,390x844}.jpg
- people-hiring-requests-new-{1440x900,390x844}.jpg
- me-sign-{1440x900,390x844}.jpg (employee role)

I looked at each desktop shot. Fixed while looking: the request form's cost summary title overlapped its line (negative margin removed); the empty cost summary had no surface (now an informational card); the expiry counts were ad-hoc boxes (now flat StatTiles); a card-in-card on the exit summary, the expiry list, the government letters and the document list (wrappers removed).

Known small issue left: on the document record the hint line above the cards sits 16 px in from the card edge (shared .hint padding).

## Working tree notes

- Commit trailers: each commit ends with the Claude-Session line. The Co-Authored-By line was left out, because the system rules bar model identifiers from commit messages.
- A stray empty-path cleanup created `/tc.log` at the filesystem root (a shell variable was empty during one command). The cleanup was blocked by the safety check and was not retried. It can be deleted by hand.
