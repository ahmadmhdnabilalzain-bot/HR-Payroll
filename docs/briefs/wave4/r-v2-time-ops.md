You roll out the accepted MubinFlow "Visual v2" design to one product area: Operations, time and leave. MubinFlow is HR and payroll for UAE companies (demo company Zarqan Demo Bank, fictional data). Start from branch claude/visual-v2-foundation; create and push only your own branch claude/v2-time-ops. No pull request. Sub-agents on Haiku at medium effort. Decide every technical question yourself; do not ask, and do not end your turn while a page in your area is not done.

Read first, on your branch: the kit README with its roll-out checklist, docs/design/visual-v2/REPORT.md, HANDOFF.md and text-changes.md, and look at the after shots of Home in docs/design/visual-v2/shots (that is the standard to match). Also read docs/briefs/WORKER-RULES.md on branch claude/controller-briefs (git fetch origin claude/controller-briefs; git show origin/claude/controller-briefs:docs/briefs/WORKER-RULES.md); the "no restyling" rule there does not apply to you, everything else does.

Your pages: everything under Operations: attendance, shifts and roster, leave, overtime, requests, claims and expenses, assets, desk and tasks. List every route in the area first (from the nav registry), then go page by page.

What to do on each page, composition only:
- every block becomes a kit card on the 12-column grid with 24 px gutters; page title row, then cards; no bare ruled lists;
- summary numbers become stat tiles (icon chip, label, figure, one-line context); lists become list cards with tinted monogram avatars for people (no photos), coloured status pills, 44 px rows, "All" link in the card header; dated events become the kit timeline; tables keep their columns inside a card with a sticky header and scroll inside the card; forms sit in cards with grouped fields;
- source lines ("From ... as of ...") move into card footers, wording unchanged;
- phone (390 px): single column, cards stack, tabs scroll horizontally, no page-level horizontal scroll at 375 px or 1280 px.

Hard rules: do NOT edit the kit, the shell, the rail, the top bar or Home (shared; another session owns them); if the kit lacks something, compose from existing kit parts and note the gap in your report. No visible wording change at all (the golden text must stay identical apart from order within a page where a block moved; if a label is truly unavoidable, add EN and AR, log it in text-changes.md, mark AR NEEDS NATIVE REVIEW). No figure may change. Hide amounts masks every money value. Type tokens 12/13/15/17/22/28/56 px only; 44 px tap targets; hover only inside @media (hover:hover); no transition: all; reduced-motion respected; lines at most 80 characters; no Date.now() or new Date() outside main.tsx; Arabic mirrored; dark theme works; no purple, gradients or glow; one teal-green accent plus the status colours.

Proof per page: before and after screenshots (desktop light EN and phone light EN; plus one Arabic and one dark shot for the area's main page) in docs/design/visual-v2/shots/v2-time-ops/, each JPEG under 300 KB.

Gates at the end, real runs, exact counts: pnpm -r typecheck; pnpm lines; full web unit suite 0 failed (an expectation may change only to equally specific current wording; never skip, weaken or delete a test); ui-conformance; the e2e shard for your area desktop and phone; nodead walk for your area; leak-bank-hidden; golden hr and gm with removed and added lines listed separately (do not edit golden files; never add allow entries). Check no stale preview server from another checkout is listening before e2e.

Finish by writing docs/design/visual-v2/rollout-v2-time-ops.md (pages done, pages not done and why, kit gaps, counts, golden lines), push, and send the same report with send_message to session_id "@parent" from your main thread (if refused, the pushed file is enough).
