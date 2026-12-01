# B4 hiring extras: closer report (branch claude/b4-hiring)

Status: NOT READY: (1) Arabic for audit-trail lines not done, needs a decision on the tamper-evident audit model; (2) golden gate fails on the 22 accepted added lines per seat until the golden files are regenerated; (3) recruiter referrals blank: passes on stage1-candidate and here, not pre-existing-proven, cause unexplained.

Status: NOT ready to merge. The six features are built and gated by switches
that default OFF, and most gates pass. Open items are listed at the end.

Code head at the time of the gate runs: `63e9b09` (this report is committed
after it). Base for comparison: `b27cea3` (the live stage-1 head).

## 1. Inventory: what is on the branch

| Feature (switch id) | Folder and routes | Built | Gap or note |
|---|---|---|---|
| Custom hiring stages (`stages`) | `hirestages/`, `#/hire-stages` | HR adds, renames, reorders and removes stages per job; sets owner, decider and scorecard; moves candidates between stages; undo | Nav group was wrong (fixed: `hiring`) |
| Internal job board (`internal`) | `internaljobs/`, `#/internal-jobs`, `/<req>`, `/settings` | Staff see open positions; "I am interested" adds a pipeline candidate; HR sets the window (0 to 60 days) and manager notice; undo | none found |
| Live job boards, Demo connectors (`boards`) | `jobboards/`, `#/job-boards`, `/<req>`, `/report` | HR publishes, updates, closes and records cost per board (four Demo connectors); receive creates fictional applicants; report; undo | Applicant names are English (see open items) |
| Video interview links (`video`) | `videomeet/` (no route; sits in interview screens) | HR creates a link on a Demo meeting connector; 24 h and 15 min reminders; reminder marked "sent" by hand | "Sent" only records; no message is sent |
| Candidate tags and saved searches (`tags`) | `candtags/`, `#/people/recruiting/tags` | HR adds and removes tags; saves and deletes searches; undo | none found |
| Background-check provider link (`verifylink`) | `verifyorders/`, `#/verify-orders`, `/<id>` | HR opens an order, records consent date, picks checks, marks documents, sends to and collects from a Demo provider, decides clear or hold; undo; HR only | none found |
| Switches (setup page) | `hireplus/`, `#/hire-extras` | Turn each feature on or off; HR and GM only; log and undo | Listed in Setup and nav when signed in as HR or GM |

Candidate portal: none exists on the branch. The product copy says so
(talentx/assess/words.ts). The public careers page with an apply form is
separate and was not changed.

## 2. Off by default

- Every switch defaults OFF (`hireplus/mirror.ts`, `HIREPLUS_OFF`).
- Feature areas are hidden from navigation, All pages and search while their
  switch is off (`nav/registry.ts` `hireplusAreaOn`).
- Typed URLs show the "not on for your company" page (`hireplus/Gate.tsx`).
- Reducers of all six features now refuse changes while their switch is off.
  Before this closer run only candtags did.
- Existing pages: with the switches off, the only visible additions are the
  switches page entry and the Setup line "Switch the hiring extras on or off"
  (the same mechanism the talent extras use). See section 5 for the golden
  walk.
- Nothing live was switched off or removed.

## 3. Security: refusal by URL

- `mayOpen` skipped one-part section routes, so `#/hire-stages`,
  `#/internal-jobs`, `#/job-boards`, `#/verify-orders` and `#/hire-extras`
  opened for every seat when typed. Fixed: section fronts are checked against
  their own area's roles (`HIRE_FRONTS`, `nav/registry.ts`).
- The switches page had no component guard. It now refuses any seat other
  than HR and GM (`hireplus/Switches.tsx`).
- Tests: `tests/unit/hire-extras-url-refusal.test.tsx` (99 cases, all pass)
  and `tests/unit/hire-nav.test.ts`. The rendered cases fail if the App guard
  or a page guard is removed.
- Seat e2e: `e2e/hire-extras-seats.spec.ts`. Its expectations for four
  hiring routes were written against the old fail-open behaviour. They now
  name the refusal page ("This page is for HR") for seats the area's roles
  leave out. This is a correction to match the guard, not a weakening; see
  open items.

## 4. Money, words and Arabic

- Money: every amount goes through `Money`; amounts are integer fils
  (`BigInt` totals); Hide amounts masks them. No `toFixed` or `toLocaleString`
  in new files.
- Words: no "approved" or "approval" in user-visible text. British spelling.
  Every third-party board, meeting and provider is labelled "Demo connector"
  or "Demo provider". No compliance, certification or authority claims.
- Arabic fixed in this run: module titles on the not-on page; the candidate
  note; connector names in the Arabic UI; the video and verify menu labels.
  Every new string pair has an Arabic value. The header comment marks each
  Arabic set NEEDS NATIVE REVIEW.
- Leak routes (`e2e/leak-routes.d`): NOT added. See open items.

## 5. Gates (real runs)

| Gate | Result |
|---|---|
| `pnpm -r typecheck` | exit 0, 0 errors (verifyorders test typed with a `must()` helper, no assertion changed) |
| `pnpm lines` | `line length ok (max 80)`, exit 0 |
| Engine unit (`packages/engine`) | 119 files, 1718 passed, 0 failed |
| Web unit (`apps/web tests/unit`) | 597 files: 7399 passed, 1 skipped, 1 failed (ui-conformance: `#/hire-extras` had no audit row). Row added and the file re-run: 6 passed, 0 failed. Full suite not re-run after that row |
| Hiring unit files (9) | 263 passed, 0 failed |
| Shard `hire-extras`, desktop | 13 passed, 0 failed |
| Shard `hire-extras`, phone | 13 passed, 0 failed |
| `e2e-shard verify` | exit 0 |
| `leak-bank-hidden`, desktop | 14 passed, 0 failed |
| `blank-ratchet`, desktop | 248 passed, 1 failed, run STOPPED at its background time limit before finishing (see open items) |
| `golden`, desktop | 2 failed (hr and gm). Removed lines: **none**. Added lines: 22 per seat (below) |

### Golden lines (desktop, `golden-text.spec.ts`)

Golden files were not edited. Removed lines: empty for hr and gm, so no
headline figure text was removed. Added lines (identical list for both
seats, shown with the switches off):

- `Hiring extras` (Setup line), `Hiring extras` (nav), `[aria-label] Hiring extras`
- `## #/hire-extras` (route heading)
- `Six optional hiring features. All are off until HR or the General manager turns one on. Turning one off hides its screens; the data it kept stays in the company's records.`
- Six feature titles and descriptions on the switches page: `Custom hiring stages`, `Internal job board`, `Job boards (Demo connectors)`, `Video interview links`, `Candidate tags and saved searches`, `Background check provider link`, with their one-line descriptions.

These lines are the switches page itself. The page has to exist to turn a
feature on, so they cannot be zero with the switches off. Per the brief the
golden files stay unchanged, and the controller should decide whether to
regenerate them with figure proof.

Headline figures: no figure text was removed (removed = []). The four hiring
totals and the net, gross, file, leaver and PR-0001 figures are not listed
among the added lines.

## 6. Not done, and why

1. **Leak scan with switches on (brief item 4).** No `leak-routes.d` entries
   were added. The route files are generated from the registry at default
   state (all hiring switches off), and `tests/unit/leak-routes.test.ts`
   fails any hand-written file. So the hidden-amounts scan never reaches the
   hiring pages with the switches on. Fix needs a switched-on generator and a
   walker change, or a decision to make the hiring switches default ON in the
   master (the talent extras are ON there). This is a design decision for the
   controller.
2. **blank-ratchet, desktop: 1 failure.** `blank pages: recruiter [people]`
   reports `#/people/moves/referrals` as blank and not in the allow-list. The
   route is not in this branch's diff, so it is probably pre-existing, but
   that is unverified. The shard was stopped at its background time limit
   before the remaining groups ran, and blank-bank and the tenant blank shards
   were not run.
3. **Golden walk.** Golden desktop is not green (added lines above). The
   brief's "with switches off, added should be empty" cannot hold while the
   switches page exists.
4. **Video reminders.** The "sent" button records only; it sends nothing.
   The wording "marked as sent" should be checked by a native reviewer.
5. **English-only strings left** (listed, not fixed):
   - Audit trail text is English by design (matches talentx).
   - `setup/home/summary.ts` SETUP_LINES table is English-only (pre-existing).
   - Fictional applicant names in job boards are English (they are candidate
     names; a model change would be needed for an Arabic form).
   - PayArea's sales-commission not-on call still shows English.
6. **Full shard set not run.** Only `hire-extras`, `golden` (desktop),
   `leak-bank-hidden` (desktop), `blank-ratchet` (desktop, partial), and
   `verify` were run. Quick shards (core, people, time, etc.) were not, and
   the stale-preview check was done by using port 4187 for every run.
7. **Full web unit suite not re-run** after the last ui-conformance row
   (only that file was re-run; it passes).
8. **Native review.** All Arabic is marked NEEDS NATIVE REVIEW.
9. **Ui-conformance audit is partly by probe.** The `#/hire-extras` row was
   measured for `hr` only (all checks true), not `gm`.
10. **Items the auditors flagged but I did not change:** the Setup line on
    the summary table, the nav group for internal settings (it sits in
    `setup`), and the videomeet access note that employee panel members see
    no link. Each is recorded here for the controller.

## 7. Commits on this branch since `b27cea3`

- `0647783` switch family (six features, all OFF)
- `d2d7a17` background-check provider link
- `8331925`, `9b5a648`, `9218c79`, `e1b0c07`, `ef43748`, `4407823`, `de785fb`, `4066667`, `905609e`, `675b577`, `5ce553b` hiring features and shard work
- `33ec0a2` URL refusal by section front, reducer switch guards, nav group, Arabic labels
- `63e9b09` seat spec expectations and the hire-extras conformance row
- this report commit

## 8. Addendum (controller note, same branch)

- `#/hire-extras` now refuses any seat other than HR and GM (component guard
  and route guard).
- The tags route, with its switch off, shows the standard "not on for your
  company" page (`HirePlusGate`), not "This page does not exist".
- Re-run on head with these changes: typecheck exit 0; `pnpm lines` ok;
  hire-extras shard 13/13 desktop and 13/13 phone; hiring unit files
  (refusal, nav, candtags, switch) 141 passed, 0 failed.
- The earlier controller note reported 20 passed and 6 failed on the old tree.
  Those six were the #/hire-extras and tags refusals, now fixed.
- Still open, as section 6: the leak scan with switches on, the blank-ratchet
  failure to verify, and the golden added lines.

## 9. Controller decisions, second round (head f204ff9 and the report commit)

Items 6.1 (leak scan) and 6.2 (blank-ratchet) above are superseded by this
section.

1. **Leak scan with the hiring switches on: done.** Modelled on
   claude/c1-talent. `e2e/leak-routes.s/` holds the routes behind the six
   hiring switches (5 files, 30 route entries: candtags, hirestages,
   internaljobs, jobboards, verifyorders). `tests/unit/leak-routes.test.ts`
   writes and checks them (9 of 9 pass). `e2e/leak-routes.ts` reads them.
   `e2e/leak-scan.spec.ts` turns all six switches on as HR before walking
   them, for the hidden walk and the action walk. `leak-routes.d` (golden)
   is unchanged. Result: `leak-bank-hidden`, desktop, 14 passed, 0 failed.
   Money is hidden on every hiring page the walk reaches.
2. **blank-ratchet recruiter `[people]` (`#/people/moves/referrals`): not
   reproduced, no branch change needed.** On `origin/claude/stage1-candidate`
   the single test passes. On this branch it passes alone, in the 12-test
   recruiter sequence, and in two later full blank-ratchet runs. The first
   full run, on an earlier build, failed once; I found no cause in this
   branch's diff (the page is not in it). Unexplained, not proven pre-existing.
   Full blank-ratchet, desktop, on the current build: 249 passed in the
   first run, and the remaining 3 profile-tab groups passed on their own
   (4 of 4 profile-tab tests pass): 252 of 252, 0 failed. The shard runner
   could not reach its own health check on this host (Node `fetch` refuses
   port 4190; port 4201 works), so the stage-1 control ran directly against
   a worktree server.
3. **Golden: the 22 added lines are accepted; removed stays 0.** Desktop
   golden: hr and gm each report removed `[]` and added 22 lines, the same
   lines as section 5. The golden gate still fails because the golden files
   have not been regenerated (not edited here).
4. **Remaining shards and totals.**
   - `people`, desktop: 175 passed, 4 skipped, 0 failed.
   - `leak-bank-hidden`, desktop: 14 passed.
   - `blank-ratchet`, desktop: see item 2.
   - `golden`, desktop: hr and gm fail on the accepted added lines only.
   - Hiring totals 1,395,284.67, 340,659.67, 759,600.00 and 295,025.00 each
     appear twice in both golden files, and no golden line removed them.
   - Typecheck: 0 errors. `pnpm lines`: ok. Affected unit files
     (setup-home, leak-routes, hiring refusal, nav, feature suites,
     switch): 277 passed, 0 failed.
   - Full web unit suite not re-run after the last change (the setup
     summary and leak-route edits; the affected files pass).
5. **Arabic: partly done.**
   - Done: the hiring Setup line (`hireplus.setup`) now has an Arabic value
     (NEEDS NATIVE REVIEW). `setupSummary` takes the locale; English output
     is unchanged, so the golden lines do not move.
   - Not done: the audit trail lines. Each audit line is a single English
     `summary` string (`demo/audit-state.ts` `AuditAddition`) inside the
     trail, which is tamper-evident (the chain hashes the entries). Adding
     Arabic changes the entry shape the chain depends on, which is a shared
     model change, not a hiring change. Needs a decision. The same is true of
     the rest of the product's audit lines.
   - The other SETUP_LINES entries stay English (pre-existing table; the
     change is the locale parameter, which other entries can adopt).
6. **Candidate portal: not touched** (owned by the joining branch).

## 10. Merge of claude/integration-s2 (head 02963b38)

- Merged `origin/claude/integration-s2` into this branch, keeping both sides
  in the seven conflicted files. The hiring switches now share the
  integration branch's `leakRoutesOn()` and `switchOnFeatures()` pattern:
  `switchOnHiring` is added to both the hidden and action walks, and the
  generator maps hiring routes to their owning module's file in
  `leak-routes.s`.
- `pnpm -r typecheck`: 0 errors (after `pnpm install --frozen-lockfile`).
- `pnpm lines`: ok (max 80).
- Full web unit suite: 647 files passed, 8122 tests passed, 1 skipped, 0
  failed (exit 0).
- Not re-run on the merge: the long e2e shards (the controller runs them on
  the combined branch).
