STATUS: NOT DONE: the core e2e shard has one failing check (phone, e2e/privacy-removal.spec.ts "removal-on-chain-anonymises"); it is outside this change and I did not build the base commit to prove it was already failing there.

# Walkfix 4: the team manager's Home counts what waits for the decision

Branch `claude/walkfix-4-manager-home`. Commits: `688f6c6` (first commit: decision counts, cards, reviews), `dfcdb51` (module boundary fix), `4a7cbeb` (module tile ids and tenant test).

## Step 1: where each number came from (before)

Seat: Team manager, Arjun Menon (emp-016), demo day 27 October.

- **Home headline** ("One leave request waits for you."): `home/ManagerHome.tsx`, `n` = leave requests with state waiting and approverId = me = 1.
- **"My team's requests" card** (`home/board/tiles.ts` `myRequestsTile`): count 1; status was "Watch" because the leave starts 20 days out (rule: Action only within 7 days).
- **"Reviews due" card** (`myReviewsTile`): count 4 = team reviews not yet sent by the manager (both not-started and ready); status "Watch".
- **Rail, Operations 7** (section `time`, `nav/areas/*`): time.requests 1 (waiting leave, Rafiq's, also counted under Requests), time.overtime 2 (claims), time.crew 1 (crew request raised by Arjun himself, awaiting emp-001), okr.checkins 3 (his own key results at risk or due a check-in; `okr/notes.ts` says "nothing here is a decision").
- **Rail, Requests 1** (`nav/areas/home-me.ts` requests.waiting): leave waiting for him.
- **Rail, Me 6** (section `me`): me.team-reviews 2, me.sign 2 (his own policy acknowledgements), me.engage-surveys 1 (an open survey), me.feedback-requests 1 (a 360 feedback request to give).
- **Rail, Pay 2** (not in the brief's list): purchase.requisitions 2 (`purchase/areas.ts`), two requisitions asked of him as head of CC-130.
- **Reviews page** ("Reviews to do: 2."): `reviewsToDo(all)` = 2 (team ready to rate), with the 4 rows of which 2 not started.
- **Attendance** "Attendance logged today 1": time.today, a look-only exception (absent, none or late). Not a decision (already excluded from the badges); it stays on the "My team today" card, which I did not touch.

## Step 1: the decisions waiting for the manager (demo day)

| Type | Count | Who / what | Page that decides |
| --- | --- | --- | --- |
| Leave | 1 | Rafiq Hossain, 16 to 20 Nov (lr-004, ap-002) | #/time-off (requests.waiting) |
| Overtime claims | 2 | Rafiq Hossain (ot-6, ot-7) | #/time-off/overtime |
| Crew overtime | 0 | the one open crew request (pre-1) is Arjun's own, awaiting emp-001 | not his |
| Purchase requisitions | 2 | asked of him as head of CC-130 | #/purchase/requisitions |
| Team reviews to rate now | 2 | self review sent, manager's not yet | #/me/team-reviews |
| **Total** | **7** | | |

Not decisions (not counted, not on the decision badges): OKR check-ins 3 (own key results; now a Watch card), e-sign 2 (own policy acknowledgements), open survey 1, 360 feedback 1, attendance look-only 1 (My team today card), and the crew request above (his own).

## What changed (file: line)

Line numbers are the current file lines.

- `apps/web/src/home/board/decisions.ts` (new): one source for the manager's decisions. `leaveWaitingForMe` (:37), `moduleDecisionTiles` (:49, the module tiles flagged `decision`), `managerDecisions` (:60), `decisionTotal`, `managerHeadline` (:79).
- `apps/web/src/home/board/tiles.ts`: `myRequestsTile` (:563, Needs action whenever it waits), `myOvertimeTile` (:584, claims plus crew), `myReviewsTile` (:605, rate-now count, not-started shown as waiting on the employee), `managerBoard` (:687, adds module tiles, passes language). Core no longer imports OKR or purchase.
- `apps/web/src/home/ManagerHome.tsx`: headline from `managerHeadline`; waits for the Time data (`use(loadTimeSource())`).
- `apps/web/src/home/board/HomeBoard.tsx`: passes the page language to the manager board.
- `apps/web/src/home/board/words.ts`, `words-ar.ts` (new, native-review marked): card words and Arabic for the new keys (English fallback elsewhere).
- `apps/web/src/home/extra/TeamReviews.tsx`: `teamReviewCounts` (the same numbers as Home), lede "N to rate now", status "Waiting on the employee".
- `apps/web/src/people/appraisal/progress.ts`: `teamRateNow` and `waitingOnEmployee`, the one rule for both pages and the Me count.
- `apps/web/src/time/decisions.ts`: `canDecideTime`, the one "may decide" rule (used by the pages and the counts).
- `apps/web/src/time/counts.ts`: `claimsToDecide`, `crewToDecide`; `claimsWaiting` and `crewWaiting` now count only what the viewer may decide.
- `apps/web/src/time/shared.tsx`: `useWho.canDecide` uses `canDecideTime`.
- `apps/web/src/nav/areas/core.ts`: `waitingLeave` for HR and the General manager only (a manager's leave is counted once, under Requests).
- `apps/web/src/nav/areas/home-me.ts`: `waitingForMe` reads `leaveWaitingForMe`.
- `apps/web/src/nav/short.ts`: `okr.checkins`, `me.sign`, `me.engage-surveys`, `me.feedback-requests` are not decisions.
- `apps/web/src/okr/notes.ts`: `okrNeeding`; `okr/homeTile.ts` (new, the Watch card); `okr/module.ts` registers it.
- `apps/web/src/purchase/decisions.ts` (new): `purchaseWaits`, `purchaseToSign`; `purchase/areas.ts` reads `purchaseToSign`; `purchase/homeTile.ts` (new, the decision card); `purchase/module.ts` registers it with `decision: true`.
- `apps/web/src/kernel/define.ts`: `TileDef.decision?: boolean`; `provide(d, s, lang?)`.
- `apps/web/src/i18n/en/home.ts`, `ar/home.ts`: headline keys (`teamTitle`, `teamNoneAny`, `teamOneOvertime`, `teamOneCrew`, `teamOneThing`, `teamOneReview`).
- `apps/web/src/home/extra/words.ts`: `rateNow`, `waitOnEmployee`.
- `docs/design/visual-v2/text-changes.md`: every changed visible line, old and new, per seat.

## Numbers, before and after

**Manager (Arjun)**
- Headline: "One leave request waits for you." becomes "7 things wait for your decision."
- Rail: Operations 7 becomes 2; Requests 1 stays 1; Pay 2 stays 2; Me 6 becomes 2. Decision total (all rail): 16 becomes 7 (the 7 above).
- Home cards: "My team's requests" 1, Watch becomes Needs action; "Reviews due" 4 "to finish" (Watch) becomes 2 "to rate now" (Needs action); new "Overtime to decide" 2 (Needs action); new "Purchases to sign off" 2 (Needs action); new "Check-ins" 3 (Watch, not a decision).
- Reviews page: "Reviews to do: 2." becomes "2 to rate now."

**Other seats (rail badges only; Home unchanged)**
- HR: Operations 7 becomes 6 (its own key results); "Waiting for a decision" stays 4.
- General manager: Operations 14 becomes 4 (claims and crew requests that are not his to decide are removed); Inbox 4 unchanged.
- Employee: Operations 3 becomes 0; Me 5 becomes 0 (own items, not decisions).
- IT: unchanged.

## Text lines that changed per seat
Full list with EN and AR old and new: `docs/design/visual-v2/text-changes.md`, section "Walkfix 4". Summary:
- Manager: headline; "My team's requests" status; "Reviews due" unit, count, status, fact; new cards "Overtime to decide", "Purchases to sign off", "Check-ins"; reviews page lede and not-started status.
- HR and General manager: none on Home. Rail numbers only (above).
- Employee: rail numbers only.
- Golden: `e2e/golden/*.txt` was not edited. The HR and General manager golden walks read the rail badges, so the golden text for the Operations badge changes (HR 7 to 6; General manager 14 to 4). The controller should regenerate it.

## Tests
New: `tests/unit/manager-home-decisions.test.ts` (12 tests): total equals the sum of decision cards and equals 7; total equals the rail count, each badge exact; leave counted once; claims of the team only; decision cards Needs action; Watch only for check-ins; reviews number same on Home and page (2); not-started reviews waiting on the employee; headline names the total or the one item; employee has no decision badge; HR Home count still 4; HR board keeps its tiles.

Updated expectations (reason: the manager's cards changed, nothing else):
- `tests/unit/home-board.test.ts` "manager-sees-their-team-their-requests-and-reviews": card ids now include `my-checkins`, `my-overtime`, `my-purchase`.
- `tests/unit/tenants-three.test.tsx` "the inbox and the providers leave it out": Purchase and OKR each add a manager card (`my-purchase`, `my-checkins`), so the list is four ids and the count six (was two and four).
- `e2e/appraisals.spec.ts`: "Reviews to do: 2" becomes "2 to rate now".

No test was weakened, skipped or deleted.

## Checks (exit codes)
- `pnpm install --frozen-lockfile`: 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit=0 (final).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit=0 (final).
- Full unit suite `npx vitest run tests/unit` (final run): 597 of 597 files, 7210 tests passed, 1 skipped, exit=0.
- `node scripts/e2e-shard.mjs serve` (E2E_PORT=4291): built and started, exit=0.
- Core shard: 214 passed, 13 skipped, 1 failed, exit=1. The failure: `e2e/privacy-removal.spec.ts` on phone, waiting for `getByRole('button', { name: /^Answered/ })`. The button is named "1 Answered: show these" (a count precedes the word, from `ui/templates/FilterList.tsx`, not changed here). I re-ran it alone on phone: it fails the same way. I did not run the base commit to confirm it failed there before.
- `e2e/phone-no-sideways.spec.ts` on phone: 24 passed, exit=0.

## Not done or open
- The core shard failure above (not fixed; outside this change).
- Arabic: the manager card words are in `words-ar.ts`; the rest of the board and the reviews page are English-only by their existing design (their word files say so).
- The single-item headline for a module decision reads "One thing waits for your decision." (the card names it).
- The Operations index still shows "N waiting" beside non-decisions (traffic fines, check-ins, attendance) because its page counts are not badges. I left those labels unchanged.
- Crew request raised by Arjun, waiting on emp-001, is not shown on his Home (it is his own item).
- Not run: the `leak-bank-hidden` and golden shards (not in this brief's check list).
