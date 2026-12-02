STATUS: DONE

# Fix: blank #/review360/requests for eight seats

Branch: claude/fix-review360-blank (from claude/integration-wave6b at 82ad6c99).

## 1. Facts

- The ratchet (e2e/blank-pages.spec.ts) opens every route of a seat's
  shards. A route is bare when `isBare` in e2e/blank-probe.ts holds:
  the page body (main, without nav and header) is under 80 characters,
  or it shows an empty-state element and the body is under 300
  characters. Headers are not counted in the body.
- Reproduced on this checkout (own server, E2E port 4331, build before
  the change). finance_officer opens #/review360/requests and sees the
  heading "My feedback requests" and one shared Empty state, "Nothing
  here / Nobody has asked for your feedback." Its body is 47 characters,
  so the ratchet calls it bare. accountant, branch_manager and
  auditor_readonly show the same page.
- Why these eight: the seeded 360 cycle has raters only for emp-016,
  emp-017 and emp-018 (seed.ts). The seat holders are not raters, so
  they have no requests. pro_coordinator (emp-020) is a rater, so it has
  rows and passes.
- Not a guard leak for the employee and manager seats. Their base role
  is employee or manager. The area `me.feedback-requests` (areas.ts)
  admits hr, gm, manager and employee, and access.ts says every person
  answers requests. The App route guard allows the page. No component
  returns null: Requests always renders its heading and its list or
  Empty state.
- The guard question is the read-only seat. access.ts says the read-only
  chairman and the IT manager see none of 360. Give already refuses a
  read-only viewer. Requests showed the IT manager and the read-only
  auditor the empty list.
- The cause is therefore a missing substantive empty state, plus a
  read-only and IT seat that should be refused.

## 2. Choice

- Employee and manager seats: the standard Empty state, with its why
  line, and a next step where one exists, plus one explanatory
  paragraph. The next step is "Suggest raters for me", shown only when
  the viewer is a subject in an open cycle. Refusing these seats would
  not fix the defect. Any employee with no requests sees the same blank,
  and the seat rules say they may open the page.
- Read-only seats and the IT manager: refused the page with the standard
  "outside your view" page (Outside), as Give refuses them.
  Security assertion: a read-only seat (auditor_readonly) and the IT
  manager may not open #/review360/requests. The reason: access.ts gives
  both none of 360, and Give refuses read-only viewers.
- Caveat for the owner: the probe counts an empty-state screen as blank
  unless its own text is at least 300 characters. The new explanation is
  real content (what the page is for, when results are released, and
  anonymity), not padding. The requests page measures 322 characters
  after the change, a margin of 22. I did not change the probe.

## 3. What changed

- apps/web/src/review360/Requests.tsx:22: IT and read-only viewers
  get `<Outside />`. Lines 46-56: the Empty state carries `reqWhy`, a
  next-step link `reqSuggest` (only for an open cycle where the viewer is
  a subject, `maySuggest`), and the paragraph `reqHow`.
- apps/web/src/review360/Cycles.tsx (sibling): the bare line "No 360
  cycles yet." in a list (line 48 before) is now the Empty state
  (`none`, `cyclesWhy`) and the paragraph `cyclesHow`. The ratchet found
  that the first version made branch_manager's #/review360 bare, because
  the old list item had counted as a row. The paragraph fixed it.
- apps/web/src/review360/words.en.ts and words.ar.ts: new keys reqWhy,
  reqHow, reqSuggest, cyclesWhy, cyclesHow. The Arabic is covered by the
  file's existing "NEEDS NATIVE REVIEW" header.
- apps/web/tests/unit/review360-requests.test.tsx (new, 11 tests): one
  outcome per seat (7 non-read-only seats get the empty state, the
  read-only auditor is refused), the IT manager is refused, and two
  branch managers get the cycles empty state.
- Not touched: e2e/golden, blank-allow.ts, any baseline, any existing
  test.

Default-page text added: none. The new strings show only in the empty
states of the requests and cycles pages.

Other sibling pages: CyclePage, SubjectPage, NineBoxPage and Give return
`<Outside />` for refusals. The other `null` returns in the module are
cell or line level (FeedbackLine, aggregate, ninebox, audit). NineBoxTab
was not checked for an empty state.

Feature switch: review360 is switched by the tenant module. The view
`guarded` in views.tsx shows NotOn ("... is not on for your company"),
which the probe counts as a wall, not blank. Checked by reading the
code, not by a run with the switch off.

## 4. Tests and exit codes

- `pnpm install --frozen-lockfile`: exit 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1`: exit 0
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 (rm not refused)
- `npx vitest run` on tests/unit/review360*, route-guard*, ui-conformance,
  module-state, blank-allow, arabic-parity, arabic-audit,
  audit-approved-wording and tokens: 11 files, 87 tests, exit 0
- Focused blank-pages run, desktop, grep on the eight seats and manager,
  review360 shard only (`[^]]*review360`): 9 of 9 passed, exit 0.
  Shards: finance_officer, accountant, office_admin, compliance_officer,
  fleet_manager, recruiter, branch_manager, auditor_readonly, and manager.
  The first run of this set failed for branch_manager (#/review360 bare)
  before the Cycles paragraph was added. The run after the fix passed.

## 5. Not run

- The full blank-ratchet shard (not requested).
- The other shards of the eight seats. One run of all 114 of their tests
  was started and stopped after about 25 minutes, as too slow for the
  check. The change touches only #/review360 pages, which sit in the
  review360 shards I ran.
- The golden shard and leak-bank-hidden. The golden files contain only
  the nav label "My feedback requests" and none of the new strings, but
  I did not run the golden shard.
- review360.spec.ts (the e2e flows). The employee and manager rows that
  spec uses are unchanged, but it was not run.
