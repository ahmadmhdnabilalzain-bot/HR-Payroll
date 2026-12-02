STATUS: NOT DONE: code restyled in all five folders, but the browser checks (e2e, phone no-sideways-scroll, no-dead-clicks, screenshots at 1440 and 390, Arabic and dark render) were not run; the ui-conformance rows were not updated.

Base commit: a8cfc09f. Branch: claude/restyle-r5b.

## Screens

| Screen (page address) | File(s) | Kit / templates used | Done |
|---|---|---|---|
| #/hire-extras (HR, GM) | hireplus/Switches.tsx, Switches.module.css | PageHead, Card (container), StatusChip (quiet), Button, Empty | Yes (markup, not rendered) |
| #/people/recruiting/tags | candtags/TagsScreen.tsx, candtags.module.css | PageHead, Card (container), SectionHeader, Avatar, StatusChip, RowLink | Yes |
| Candidate profile tag section | candtags/CandTagSection.tsx, ChangeRows.tsx | Card (flat, container), SectionHeader | Yes |
| #/candidate/<token> (outside candidate) | candidateportal/Page.tsx, candidate.module.css | PageHead, Card (informational / container), SectionHeader, StatusChip, IconChip, icons | Yes |
| #/candidate/<bad token> (refused) | candidateportal/Page.tsx | PageHead only (as before) | Yes |
| #/preboarding/board (HR) | preboarding/Board.tsx, board.module.css | PageHead, Card (container / informational / section), SectionHeader, Button, flat Card, ProgressBar, StatusChip | Yes |
| #/preboarding/join/<token> (joiner) | preboarding/Joiner.tsx, board.module.css | PageHead, Card (informational / section), SectionHeader, ProgressBar, StatusChip | Yes |
| DayOne (employee record) | preboarding/DayOne.tsx | Card sections, SectionHeader, Card informational, Button | Yes |
| Requisition panel | recruiting/panels/ReqPanel.tsx (+ module.css) | Card, SectionHeader; shared Tabs.tsx kept | Yes |
| Offer record (HR/GM) | recruiting/panels/OfferPanel.tsx (+ module.css) | Card, SectionHeader, StatTile flat, StatusChip | Yes |
| Candidate Offer tab | recruiting/panels/CandidateOffer.tsx (+ module.css) | Card, SectionHeader, StatusChip | Yes |
| Candidate Decision tab | recruiting/panels/CandidateDecision.tsx (+ module.css) | Card (informational, tinted notice), SectionHeader, StatusChip | Yes |
| Candidate record panel | recruiting/panels/CandidatePanel.tsx (+ module.css) | Card, SectionHeader, KitIcon | Yes |
| Interview panel | recruiting/panels/InterviewPanel.tsx (+ module.css) | Card, SectionHeader | Yes |
| Reminder panel | recruiting/panels/RecPanel.tsx (+ module.css) | Card, SectionHeader | Yes |
| Add candidate sheet | recruiting/panels/AddCandidate.tsx (+ module.css) | Card | Yes |
| Portal link (HR, in candidate profile) | recruiting/panels/PortalLink.tsx (+ module.css) | Card | Yes (link logic unchanged) |
| Scheduler | recruiting/panels/Scheduler.tsx (+ module.css) | Card | Yes |
| Tabs (shared by panels) | recruiting/panels/Tabs.tsx (+ module.css) | own tablist markup (RecordTabs is a full-page template, not used) | Yes |

Not used on purpose: Timeline (no dated history on these screens), EmptyArt (its default kicker adds visible text), ApprovalForm, RowDecision, Sheet (panel shells belong to Board/Drawer and the behaviour does not match).

## Strings added

None. words.ts files are unchanged in every folder.

## Tests changed

None. 26 unit test files reference these folders; they check logic, data-feature, roles and text, not classes. None needed an update.

## Visible presentation change to review

- candtags candidate rows: the stage and tags used to read as one line with commas; the stage is now a StatusChip and each tag is its own pill. Wording unchanged, separators gone.
- recruiting OfferPanel: the offer total moved from the facts list into a StatTile above it. Text unchanged, position changed.
- preboarding pack card: the progress sentence appears twice (as the ProgressBar label and as visible text); a screen reader may read it twice.

## Needed outside the owned folders (not edited)

- apps/web/src/tenant/NotOn.tsx: the "not on" page shown to a typed hire-extras route while the switch is off still uses the old templates look. Shared with other folders; needs its own owner.
- apps/web/src/recruiting/Scroll.tsx still imports the shared recruiting.module.css (ScoresBlock table). Owned by the recruiting board owner.
- apps/web/src/recruiting/Board.tsx: AddCandidate now sits as a card inside the Sheet; Board may want to drop the sheet body padding if it looks doubled.
- apps/web/src/talentx/switch/switch.module.css is still used by other talentx screens; left in place.

## Outside-facing links: review request

- candidateportal Page: PageHead still renders a "Home" crumb to #/ on the candidate's private page (this was already there). The controller may want to decide whether an outside candidate should see it. Not changed.
- Every access check on #/candidate/<token> and #/preboarding/join/<token> (token lookup, refusal, switch check, readOnly and disabled guards, typed-name checks, uploads, handlers) is unchanged.

## Exit codes

- `pnpm -r typecheck`: 0
- `pnpm lines`: 0 (max 80)
- `cd apps/web && pnpm vitest run` on the 26 unit files referencing these folders: 0 (26 files, 501 tests passed)

Not run: the full web unit suite, the e2e specs (desktop and phone), phone-no-sideways.spec.ts, the no-dead-clicks self-tests, the golden shard, and `node scripts/e2e-shard.mjs serve`. The ui-conformance baseline and latest rows were not updated.

## Screenshots

Not taken. The brief's docs/design/visual-v2/restyle/r5b/ folder is empty. Screens were not rendered or measured at 390 or 1440 px, in Arabic (RTL), or in dark theme. Layout is unverified.

## Risks

- No browser render for any screen; phone width, Arabic RTL and focus order are unverified.
- The sub-agents' reports were read, not the rendered pages; the markup is checked only by typecheck, lines, and unit tests.
