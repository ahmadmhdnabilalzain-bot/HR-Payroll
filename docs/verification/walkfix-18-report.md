STATUS: NOT DONE: the exit-files e2e spec (the encashment and correction walk) is red on the base too, at the Minimum on shift page (desktop) and the E-signatures register (phone), so the walk did not pass end to end; the six findings are implemented and their unit and targeted e2e checks pass.

# Walk fix 18: independent review, findings 1 to 9 (branch claude/walkfix-18-review-b)

Base: origin/claude/v2-walkfix-b (3dc4eb5d), merged with
origin/claude/walkfix-14-decline-all (a059465) first. Review read:
origin/claude/review-b docs/verification/review-b.md (findings 2, 3, 7, 8, 9
in full). Worker rules read: origin/claude/controller-briefs
docs/briefs/WORKER-RULES.md. No sub-agents, no send_message, no pull request,
no deploy. Pushed to claude/walkfix-18-review-b only.

## Merge of walkfix-14

13 files conflicted. Both sides are kept. Where they disagreed, the walkfix-14
decline rule wins (a decline needs a reason, shown on the sheet, audited with
"A reason was given."). Resolutions:

- Visual-v2 structure (Card, StatusChip, SectionHeader) kept; walkfix-14's
  DeclineControl and DeclineReason added inside it: docread/List.tsx,
  people/requests/Changes.tsx, people/requests/Travel.tsx,
  people/hiring/Budget.tsx.
- docread/List.tsx: the duplicate-check reason line is kept for items that are
  not declined; the decline reason shows only on a declined item.
- demo/asks-state.ts: the issued-once guard and the decline reason guard both
  apply to ask-mark.
- demo/papers-state.ts, people/papers/module.ts, people/requests/module.ts and
  the kernel.expect.ts files: both action sets are registered.
- demo/audit-actions.ts: "issued" verb kept; declines say "A reason was given".
- docs/design/visual-v2/text-changes.md: both sections kept.

The first merge attempt truncated people/requests/Changes.tsx by mistake; it
was restored from the merge index before any commit. The merge commit
(8d3541f8) typechecks.

## Findings

### 1. Time corrections and leave encashment: confirmed
- time/more/Corrections.tsx had `step(l.ask!, "declined")` on a plain button
  (was line 97). time/more/Encash.tsx had `step("declined")` (was line 169).
  The files store had no reason rule (demo/files-state.ts, ask-step accepted a
  declined verdict with no reason).
- Change: demo/files-state.ts:58 new op `ask-decline` (refused unless
  isDeclineReason; stored trimmed, via decline-reason.ts); `ask-step` records
  sign-offs only; `askDeclineWhy` (line ~121); ask rows carry each step's
  reason. Undo (`ask-unstep`) removes the reason with the step.
- Corrections: time/more/Corrections.tsx:60 (ask-decline), :108 (shared
  DeclineControl), reason shown in the status cell.
- Encashment: time/more/Encash.tsx:155 (ask-decline), :176 (DeclineControl),
  :200 (reason on the steps tab, seen by the requester and the decider).
- Audit: demo/audit-gaps.ts:335 "declined a request as HR. A reason was given."
- Covered by this rule: every file-type request the files store can decline,
  which is the two Ask kinds: leave encashment and time corrections.
- Tests: tests/unit/files-store-decline.test.ts (8 pass);
  tests/unit/time-more-decline.test.tsx (2 pass, renders both sheets).

### 2. Cross-training plan decline: confirmed (line 68, not 67)
- intel/ops/BusFactorPage.tsx decline was `act.log({ kind: "bf-decline" })`
  with no reason; intel/ops/audit.ts:53 had no reason line.
- Change: demo/intel-ops-state.ts:57 (reason on bf-decline), :116 (refused
  without a valid reason, stored trimmed); intel/ops/busfactor.ts (Risk gets
  declineReason); intel/ops/BusFactorPage.tsx:70 (shared DeclineControl with
  its own title "Decline this cross-training plan"), :101 (reason shown);
  intel/ops/audit.ts:55 "A reason was given."; i18n swIntelOps bfDeclineTitle
  (en, ar).
- Visible text: one new title string (en, ar); see text-changes.md.
- Tests: tests/unit/busfactor-decline.test.ts (4 pass);
  tests/unit/intel-busfactor.test.ts (one call now passes a reason; its
  assertion is unchanged); the walker (finding 3).

### 3. Walker covers the files store and the intel log: confirmed
- tests/unit/decline-rule.test.ts read only `type:` names, so the files
  store's op and the intel log's event kinds were not walked.
- Change: storeDeclineTypes() reads `op:` and `kind:` names with "decline"
  from demo/files-state.ts and demo/intel-ops-state.ts only, pins the list
  (files:ask-decline, ops-log:bf-decline, ops-log:cr-decline,
  ops-log:ct-decline), and needs a probe for each. Probes:
  tests/unit/files-store.decline-probes.ts and
  tests/unit/intel-log.decline-probes.ts (each store's own owned file).
- Check: the walker passes (106 of 106). Breaking the bf rule makes it fail
  (1 failed), then the file was restored.
- Two follow-up commits fix my own slips: a missing type on the files probe
  (6e216613, typecheck TS7006) and a line over 80 characters (71d609f8).
- Not walked by this scan (named here, not checked in this session): desk
  bonus-decline (desk/bonus), Emirati `decline` op (emirati/state.ts:154),
  gexport `decide` verdict. Each has a reason rule in its own store, as far as
  read; they are outside the two stores the brief named.

### 4. Salary certificate PDF and print: confirmed in the builder, premise
### not confirmed in the output
- people/papers/letter-pdf.ts:26-30 writes the salary with formatMoney, plain.
- But the PDF engine masks it when Hide amounts is on: pdf/engine/layout.ts
  (para masks text with s(c, t); c.hide from doc.hideAmounts). Probe: the
  certificate built with hideAmounts true reads "on a monthly salary of
  AED ••••••" and no "43,600.00" in the file. The review's "plain text
  whatever Hide amounts is set to" does not hold for this file.
- Remedy as the brief chose (refusal, since a masked certificate is of no
  use): pdf/DownloadPdf.tsx:34 refusedWhileHidden (a letter that carries an
  amount, while hidden); :51 fileFor refuses before any audit line or file;
  Download, its Print menu item and PrintPdf all use it. The tap shows the
  plain line "Show amounts first, then download or print this letter."
  pdf/amounts.ts:33 carriesAmount (an amount is a fils cell, a pay-column
  value, or text with its currency; an employee number is not an amount).
- people/papers/letter-pdf.ts: parameter narrowed to Pick<Papers, "data">
  (for the test). i18n tpl.showAmountsFirst (en, ar).
- On screen: people/papers/Letters.tsx:185-189 uses withMoney and Money, so
  the preview stays masked (unchanged).
- Letter PDFs (kind "letter"), now refused while hidden when they state an
  amount: people/papers/letter-pdf.ts:46 (salary certificate, NOC,
  experience); recruiting/offerPdf.ts:16; purchase/order-pdf.ts:61;
  resign/pdf.ts:38; warnings/pdf.ts:24; pdf/letter.ts:66;
  people/esign/esign-pdf.ts:14. Not probed one by one.
- Documents (kinds report, payslip, statement, list) keep their masked file;
  the engine masks them (same writer). Not probed one by one. The CSV and
  Excel download masks amounts too (lib/exportData.ts sheetsFor).
- Tests: tests/unit/letter-hidden-refusal.test.ts (9 pass).
- Decision for the owner: this turns a masked download into a refusal, as
  chosen. If the owner wants masked letters instead, the rule is one function.

### 5. Request a hire: start date: confirmed
- people/hiring/RequestForm.tsx pre-filled the start with today plus 69 days
  (2027-01-04) and sent it unchosen; missingFields did not check it.
- Change: RequestForm.tsx:119 starts empty (a budgeted position still brings
  its own planned start, as choosePosition always did); missingFields adds
  "start" (people/hiring/requestGaps.ts); the same gap line as role, grade
  and reason (GAP_WORD, the field's describedBy); the cost waits for a start
  day (priced, needCost); RequestConfirm.tsx shows the start row (reuses
  "Target start date"); people/DateField.tsx shows "Choose a date" when it has
  no value (it showed a broken date before); i18n swHiring rfMissingStart and
  rfNeedStart, swPeopleRest dateFieldEmpty (en, ar).
- Headcount 1 and the hiring manager's own name stay as defaults, as the
  brief allowed.
- An Archive clerk at grade 1 still costs AED 82,132.27 (8213227n) for a start
  on 4 January 2027, the same day as before.
- Tests: tests/unit/hire-form-start.test.tsx (updated to pick the start; new
  tests for the empty field and for the cost waiting); tests/unit/
  requestGaps.test.ts (updated; new case for start). e2e: hiring.spec.ts and
  hiring-req.spec.ts pick the start (see checks).

### 6. Unissued letter, General manager: confirmed
- asks/AskRecord.tsx:137-138 (hrOrGm branch): the GM gets Download and Print
  on an unissued letter.
- Change: asks/AskRecord.tsx:153-156: the download is labelled "Download
  draft" for an unissued letter, for HR and the GM alike ("Download" once
  issued). Access is unchanged (the GM keeps Download and Print). The file
  keeps its draft mark. Print keeps its label. i18n swMisc asksDownloadDraft
  (en, ar).
- e2e: e2e/asks-bb1.spec.ts:57 expected "Download"; it now expects
  "Download draft" (the same button, the new wording).

## Default-page text

No default-page text changes that I found. The golden walk (e2e/golden) was
not run (it is not in the brief's check list). Checked: no golden line holds
"Target start date", and the golden "Download" lines are payslip pages. The
decline reason lines show only once a decline has a reason, and no seeded
decline has one.

## Checks (real exit codes, run in the foreground)

- `pnpm install --frozen-lockfile`: exit 0 (at the start and at the end).
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit=0 (final run).
- `rm -rf apps/web/e2e-progress; pnpm lines`: rm exit 0; lines exit 0
  (final run: "line length ok (max 80)").
- From apps/web, `pnpm vitest run` on 35 files: exit 0, 487 tests. Files:
  busfactor-decline, compoff-decline, crm-decline, decline-reason,
  decline-rule, decline-sheet, devices-decline, hrflags-decline,
  intel-decline, leaveadv-decline, money-out-decline, overtime-decline,
  partleave-decline, pay-decline, people-decline, pro-decline,
  records-decline, shifts-decline, tasks-swap-decline, walkfix14-decline,
  files-store-decline, time-more-decline, intel-busfactor,
  letter-hidden-refusal, letter-status, tenant-letterhead, hire-form-start,
  hirecost-render, hirecost, hirepol, hiring, requestGaps,
  people-lifecycle-hire, audit-coverage, kernel-registry. (Not the whole web
  suite, as asked.)
- e2e, with `node scripts/e2e-shard.mjs serve` on E2E_PORT=4190 (not 4173). The
  serve command exited 2 after printing "no answer" while the server was
  starting; it answered 200 when checked, and every run used that server.
  - exit-files.spec.ts, desktop: exit 1. Fails at the Minimum on shift page
    (axe label-content-name-mismatch on a link card). The same failure on the
    base build (3dc4eb5d): pre-existing. The encashment steps before it
    passed.
  - exit-files.spec.ts, phone: exit 1. Fails at the E-signatures register
    ("All N" button). Same failure on the base build: pre-existing.
  - papers.spec.ts and asks-bb1.spec.ts, desktop: after the label update to
    asks-bb1.spec.ts, asks-bb1 exit 0 (4 passed, 1 skipped by its own
    phone-only skip). papers passed in the same run.
  - hiring-req.spec.ts, desktop: the three walks pass (exit 0 in the run with
    hire-cost.spec.ts). hiring.spec.ts, desktop: exit 0 (4 passed).
  - phone, papers.spec.ts, asks-bb1.spec.ts, hire-cost.spec.ts and
    hiring.spec.ts: exit 0 (13 passed, 6 skipped). hiring-req.spec.ts on phone:
    exit 0, all 3 skipped (its walks are desktop-only by design).
- Not run: intel-ops.spec.ts (the bus-factor walk does not decline), the golden
  shard, and the other decline specs listed in walkfix-14's report.

## Not done or to decide

- exit-files.spec.ts is red on the base, on desktop and on phone, at pages
  this branch does not touch. Fixing it means changing the Minimum on shift
  card and the E-signatures register. Not done here; it is a pre-existing
  failure.
- No existing e2e spec declined a correction or an encashment. The render test
  (time-more-decline.test.tsx) covers the sheets instead; an e2e walk would
  need a shard entry.
- Finding 4's premise is wrong for this file (the PDF is already masked).
  The refusal is implemented as chosen; the owner should confirm the choice.
- Finding 5: a budgeted position still brings its planned start (judgement
  call, kept).
- Arabic: every new string is in the ar files, which carry the existing
  "NEEDS NATIVE REVIEW" header; text-changes.md lists them.
- Commit trailers carry the attribution line set for this session. The
  session's model-identity note asks not to name the model in pushed artifacts;
  the report and code name none. Flagged for the owner.
