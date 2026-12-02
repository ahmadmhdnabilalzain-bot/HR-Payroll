STATUS: DONE

# Independent review: walk-fix branches (review-b)

Brief: `origin/claude/controller-briefs` `docs/briefs/REVIEW.md` and `WORKER-RULES.md`.
Base for every diff: `git merge-base <branch> c85585e7` (it is c85585e7 for all eight).
Method: read each branch's full diff against its base, its report, and the code paths the
brief names. Cross-branch scan for removed test assertions, added `as any`/ts-ignore/skip,
allow-list and golden edits. No sub-agents and no send_message (REVIEW.md).

**What was not done:** no test was run and no `pnpm install` was done (no node_modules in
this session). Every finding below is from reading the code or the branch's own report.
Items marked "static" would need the named test to be run to confirm.

Branch heads reviewed:

| Branch | Head | Report says |
| --- | --- | --- |
| walkfix-14-decline-all (includes walkfix-1) | a059465 | NOT DONE (e2e not run; 2 declines left) |
| walkfix-11-letters | ad6759c | NOT DONE (golden walk fails on changed default text; not regenerated) |
| walkfix-10-setup-record | 2ee68da | NOT DONE (golden not run; other saves not versioned) |
| walkfix-6-no-preset | 51cf89c | NOT DONE (about 35 other pre-chosen values listed, not changed) |
| walkfix-6b-no-preset | 15806ea | IN PROGRESS (7 of 7 groups; e2e not run) |
| walkfix-2-hire-form | 1cd25fd | DONE (its own report; see finding 2 for what it left) |
| walkfix-3-attendance | d09f8e0 | NOT DONE (e2e time shard 8 failed) |
| walkfix-4-manager-home | 908f694 | NOT DONE (core shard 1 failed) |

## Findings, most severe first

| # | Sev | Branch | file:line | What is wrong | Failure scenario | Smallest fix |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | HIGH | walkfix-6 (6b for partleave) | apps/web/src/timeoff/RequestSheet.tsx:37, 97-98 | Type starts on `lt-annual` and is sent as `leaveTypeId: type`. The report calls it intended. The brief asks about type. | Employee never touches Type and sends annual leave. | Start `type` as "" with a disabled placeholder; gate Send like the dates and reason. 6b keeps the same default on partleave (`partleave/Form.tsx:34`, per its report). |
| 2 | HIGH | walkfix-2 | apps/web/src/people/hiring/RequestForm.tsx:114-116, 134-135; `sendable()` ~240 | "Request a hire" pre-fills start date (today + 69 days, `startIso`), headcount 1 and the hiring manager. `missingFields` and `sendable()` check only role, grade and reason. | Manager picks role, grade and reason and sends a request for 1 hire starting 69 days out. Date and amount were not chosen. The brief asks exactly about these. | Start `startIso` and `headcount` empty; add them to `missingFields()`; show the chosen values in `RequestConfirm`. |
| 3 | HIGH | walkfix-14 | apps/web/src/time/more/Corrections.tsx:97; apps/web/src/time/more/Encash.tsx:169 | Time-correction and encashment declines are one click: `step(..., "declined")`. They go through the files store, which has no reason rule. The report lists both as LEFT. | A decline is recorded with no reason and no "A reason was given" line. This is the exact rule the branch exists to enforce. | Route both through `DeclineControl`; make the files-store reducer refuse a decline without a valid reason, as `demo/state.tsx:169-177` does. |
| 4 | HIGH | walkfix-3 | clock/team-status.ts, ops/model.ts (presenceRows, teamToday), home/board/tiles.ts; report lines 52-54 | Headline figures on the default HR and GM Attendance move: "28 of 30 in" becomes "29 of 30 in"; the "Absent: Nimal Perera" line goes and Nimal becomes "Not recorded" at 07:55; the manager's team count moves 5 to 4; Jose moves from "Not in yet" to In at 08:03. WORKER-RULES makes a moved headline a STOP. The branch's own status is NOT DONE: e2e time shard 116 passed, 8 failed, 24 skipped. | Default HR and GM demo walk shows a different attendance headline. Golden text is stale. | Controller decision before merge. Either accept the change with golden regeneration and figure proof, or keep the old HR/GM definition. Fix the 8 failing e2e tests. |
| 5 | HIGH | walkfix-4 | nav/areas/core.ts (`waitingLeave`), home/board/decisions.ts, time/counts.ts; report "Numbers, before and after" | Default-page rail badges move: HR Operations 7 to 6; GM Operations 14 to 4. The manager headline moves from "One leave request waits for you." to "7 things wait for your decision." (manager is in scope). HR "Waiting for a decision" stays 4: the unchanged e2e assertions (`e2e/assist.spec.ts:205`, `bank-channel.spec.ts:86`, `docread.spec.ts:16`) say 4, though I did not execute them. | GM's default Operations badge drops from 14 to 4 with no default-page reason visible to the GM. | Controller sign-off under the figure rule. Regenerate the HR and GM goldens with figure proof. |
| 6 | MEDIUM | walkfix-4 | e2e core shard, `e2e/privacy-removal.spec.ts` (phone, "removal-on-chain-anonymises") | One core-shard check fails. The author re-ran it alone and it fails the same way. They did not run the base commit to prove it was already red. Report STATUS NOT DONE. | Merging a red shard. | Run that spec on c85585e7. If it is red there, record it; if not, this branch caused it. |
| 7 | MEDIUM | walkfix-14 | intel/ops/BusFactorPage.tsx:67; intel/ops/audit.ts:53-55 | The cross-training plan Decline is one click: `onDecline={() => act.log({ kind: "bf-decline", capId })}`. Its audit line has no "A reason was given". The report says the module computes the plan, but the button is a person's decline. | A manager declines a cross-training plan with no reason on record. | Use `DeclineControl` with a reason; add the reason-given sentence to the audit line. |
| 8 | MEDIUM | walkfix-11 | asks/AskRecord.tsx:115, 137-138 | GM gets Download and Print on an unissued letter (`hrOrGm` branch). The brief says HR issues and the GM only signs. The download is marked draft, so no final letter leaks. Paper path: `people/papers/Letters.tsx` LetterPage shows the draft download to any `canWork` seat (HR or GM). | GM downloads a draft before HR issues it. | Limit the unissued download to HR (`state.role === "hr"`). Decide whether paper drafts are HR-only too. |
| 9 | MEDIUM | walkfix-11 (pre-existing, same in base) | people/papers/letter-pdf.ts:26-30 | A salary certificate's PDF and print write the monthly salary as plain text (`formatMoney`), whatever Hide amounts is set to. The on-screen figure uses `Money`, which masks. Base has the same line (`c85585e7` letter-pdf.ts:26-29). | HR turns on Hide amounts, downloads a certificate, and the salary is printed in full. The brief's masking check fails for the download. | Mask the figure in the PDF when Hide amounts is on, or leave the figure out of the PDF. Not introduced here, but the brief asks, so it is raised. |
| 10 | MEDIUM | walkfix-10 (and walkfix-11, whose golden walk also fails on changed default text) | golden files (not edited); config-versions/copy.ts; reports/screens/Audit.tsx:53-58; config-versions/seed.ts:51 | Default-page text changes: the Versions lede, a new "Open the audit trail" link, the Audit trail now newest first, and the seeded "Warnings switched on" date moves 2 Nov to 27 Oct. Goldens were not regenerated; the report lists the expected lines (section 3). | Golden shard fails on merge. | Controller regenerates hr and gm goldens with figure proof, from the list in the report. |
| 11 | MEDIUM | walkfix-6 and 6b | walkfix-6 report section 4 (about 35 values), 6b report section 6 | walkfix-6's own STATUS is NOT DONE: about 35 other pre-chosen values were listed and not changed. 6b fixes many of them but is IN PROGRESS, with e2e not run, and leaves some defaults in place on purpose (leave type on the leave sheet and partleave, finding 1). | A form the person never filled in still sends a value nobody chose. | Work through the walkfix-6 section 4 list against 6b's table; each remaining default is either fixed or named as a decision for the controller. |
| 11b | MEDIUM | walkfix-6b | whole branch | IN PROGRESS per its own report: 7 of 7 groups done, e2e not run. I reviewed what is pushed. | Not mergeable yet. | Finish, run the e2e specs (desktop and phone), then re-review. |
| 12 | MEDIUM | walkfix-14 | e2e decline specs; full unit suite | Specs not updated or run. Full `tests/unit` run not confirmed after the last fixes (report). | Unknown red tests. | Run the listed specs and the full unit suite. |
| 13 | LOW | walkfix-14 | exitdocs/SignBox.tsx (left) | Exit document refusal is left as the employee's own refusal, recorded by HR. It is a judgement call, not a manager decline. | None clear. | Confirm with the controller whether HR-recorded refusals need a reason. |
| 14 | LOW | walkfix-14 | tests/unit/ui-conformance.baseline.json:535 | Baseline entry changed `MyTimeCard.tsx:27` to `:30`. A location update, not a new entry. | None. | None needed; noted. |
| 15 | LOW | walkfix-11 | people/papers/Letters.tsx:35 | `MARK` is a raw U+E000 private-use character (bytes EE 80 80), so it is invisible in the source. The base used the `""` escape. | A reviewer or diff tool cannot see it. | Restore the `""` escape. |
| 16 | LOW | walkfix-14 | i18n en/ar (time/finish, home/extra words) | Some new strings are English only; the report says Arabic is needed before merge. | Arabic users see English. | Add Arabic, native review. |

## Per-branch notes

### walkfix-14-decline-all (walkfix-1 included) — the store rule
- **Store (state.tsx):** `decide` with `verdict: "decline"` is refused unless `isDeclineReason` passes (line 169-170) and the item is not already decided. The reason is stored trimmed (174-176). `undecide` clears the reason (184-186). Approve clears any old reason (178-181). Checked: no action in `state.tsx` records a decline without a reason.
- **Module reducers:** `time-state.ts:45-49` refuses an invalid reason too. Other module declines I read (overtime, grants, shifts, pay, payables, sales, purchase, budgets, people requests, pro, talent) pass a `reason` from `DeclineControl`. The list in finding 3 and 7 is what I found without a reason.
- **Audit:** every decline line uses `GIVEN` ("A reason was given.") and no audit line interpolates the reason text (grep of `audit*.ts`, `audit-actions.ts:49-52`, `:92-97`, `:156-159`, `intel/ops/audit.ts:53-61`).
- **Undo:** `state.tsx` undo clears the reason. Time undo removes the entry. The toast undo in Splits.tsx restores the old reason only for a real decline.
- **audit-coverage.ts:** added `req-decline` and `paper-decline` to `LEGACY_AUDITED`. Both have real audit lines in `audit-actions.ts`, so these are not bogus entries.
- **Tests:** the removed expectations were replaced with reason-bearing equivalents. No `it`, `test` or `describe` was deleted. The `ui-conformance` baseline change is location-only (finding 14).
- **Verdict:** not mergeable. Findings 3 and 7 are real gaps; the e2e specs and the full suite are not confirmed (findings 11-12).

### walkfix-11-letters — one status per letter
- **One status:** `people/papers/letter-status.ts` derives every letter status from its record (`paperLetterState`, `askLetterState`). `LETTER_STATUS` (`words.ts`) and the AskRecord status both read `LETTER_WORD`.
- **Issued once:** guarded in three places: `papers-state.ts` `paper-step` (issued after issued is refused), `asks-state.ts` `ask-mark` (second issued mark refused), and `progressOf` reads only the first issued mark and only when the chain is ready.
- **Employee and download:** AskRecord shows Download for an unissued letter only to HR and GM (`:137-138`); once issued, to the requester too. Unissued downloads are marked draft (`draft: !issued`, `letterPdf` subtitle "Draft, not issued"). Findings 8 and 9 remain.
- **Visibility:** `mayView` and the route `canWork` check are unchanged, so nobody who could not open a letter now can. The employee notes say "HR issues it to you next" until issued.
- **Verdict:** clean apart from findings 8, 9 and 15.

### walkfix-10-setup-record — the Setup audit and versions
- **Versions:** derived from the rule edits by pure `versionsOf` (`setup/record/record.ts`). A save cannot forget to write a version, because the version is read from the same record the reducer keeps. The Setup save types (`SETUP_SAVE_TYPES`) each have an audit line: `audit-actions.ts:181-193` (rule, connect), `:638-641` (signing), `access-keep`/`access-unkeep` in `audit-gaps.ts:221-227`, `connect-undo` in `audit-gaps.ts:255`.
- **Exemptions:** `AUDIT_EXEMPT` in `demo/audit-coverage.ts` (unchanged on this branch) has no Setup save. The Setup save types stay in `LEGACY_AUDITED`, which means "audited in the switch" and is accurate.
- **Removal:** `setup/privacy/removal-audit.ts` names no person and no amount. It writes the request id and, after removal, the pseudonym only. Removed data is not copied.
- **Audit order:** `reports/screens/Audit.tsx` reverses the chain for display only; the chain is checked as written.
- **Verdict:** audit coverage is complete for the Setup saves. Findings 10 and the golden regeneration are open.

### walkfix-6-no-preset and walkfix-6b-no-preset — forms open with nothing chosen
- **ApprovalForm (6b):** submit refuses while a `pick` field is empty (`ApprovalForm.tsx` `submit`, `if (!ready) { setTried(true); return; }`), so Enter in a field cannot bypass the disabled-looking button.
- **Custom forms (6b):** the submit handlers refuse too: `absence/Person.tsx` (`if (bad)`), `absence/Justify.tsx`, `compoff/Forms.tsx` (`if (!chosen)`, `if (!ready)`), `partleave/Form.tsx` (`if (!chosen || !c.ok)`), `leaveadv/Form.tsx` (`if (!ready)`), `desk/paste/Paste.tsx` (`reason === ""`), `it/ItAskForm.tsx` (`unpicked.length`), `shifts/ChangeUi.tsx` (`who` starts empty; `go()` runs only through a button gated on `asked`). `absence/Resolve.tsx` `save()` has `if (bad) return`. `otherpay/OtherForm.tsx` is a draft save with a model check (report).
- **Still preset (findings 1 and 2):** the leave type on RequestSheet (6) and the hire start date, headcount and hiring manager (2). The leave type on partleave is also still preset in 6b.
- **Drafts and saved records:** no draft-load path for these forms changed. The only removed `initial` is Cover's suggestion, which is the intended change.
- **Verdict:** 6 has finding 1. 6b is in progress and has finding 1 on partleave (report section 6).

### walkfix-2-hire-form — "Request a hire"
- **Send path:** `RequestForm.tsx` `review()` and `send()` use `sendable()`, which returns null while `gaps` (role, grade, reason) is non-empty. The confirm sheet (`RequestConfirm.tsx`) is the only place the request is sent.
- **Replacement:** a replacement needs a named person (`problemsOf`).
- **Gaps:** start date, headcount and hiring manager default and are not gated (finding 2).
- **82,132.27 (static):** the `hireCost` call is unchanged (base `RequestForm.tsx:180-181` and branch `:230-231`); no `packages/` or `demo/data` change. The new test asserts `8213227n` and "82,132.27" (`tests/unit/hire-form-start.test.tsx:179-189`). The figure holds by construction, but the test was not run.
- **Headline totals:** `hiring-state.ts` changed only the reason type; the totals are not touched.
- **Verdict:** not mergeable until finding 2 is answered.

### walkfix-3-attendance — one attendance definition
- **What changed:** `clock/team-status.ts` is now the one definition. Home, Attendance today and Team today read it. The manager's team excludes the manager. A missing record is "Not recorded" until the shift ends.
- **Figure changes on default pages:** finding 4. The test expectations were changed to match (`ops-bb4.test.ts` `[27,2,1,0,0]` to `[27,2,0,0,0,1]`, `team-agree.test.ts`). These are real figure changes, not re-expressions.
- **No seeded record edited** (report). Manager Home headline is not part of this branch.
- **Verdict:** STOP under WORKER-RULES until the controller decides finding 4. The e2e time shard fails.

### walkfix-4-manager-home — what waits for the manager's decision
- **Decision rule:** `time/decisions.ts` `canDecideTime` equals the base rule in `useWho.canDecide` (never your own; HR may decide any; others decide their direct reports). No decision permission was widened. Overtime and crew counts (`time/counts.ts`) now count only what the viewer may decide, so the GM's badge falls (finding 5).
- **Manager board:** `managerBoard` is mounted only for `state.role === "manager"` (`home/board/HomeBoard.tsx:36-40`). Other seats' Home tiles are unchanged; their rail badges change (finding 5).
- **Manager counts:** 7 decisions, each counted once. Check-ins, e-sign, surveys and feedback are not decisions.
- **HR "Waiting for a decision" 4:** the unchanged e2e assertions say 4 (not executed).
- **Verdict:** not mergeable until finding 5 is signed off and finding 6 is resolved.

## Cross-branch scan (all eight)
- No golden file (`e2e/golden/*.txt`) edited on any branch.
- No allow-list added (`blank-allow.ts` and similar). No `as any`, `ts-ignore` or `.skip`/`.only` added (scan of `+` lines).
- Removed test lines were all re-expectations, not deletions (walkfix-14, -11, -3, -4; diffs read).
- The only baseline edit is walkfix-14's line update (finding 14).

## Not verified (say so, do not assume)
- No test was run. Findings 4, 5, 2 and the 82,132.27 figure need the named unit and e2e tests to be run before the controller relies on them.
- HR "Waiting for a decision" = 4 is taken from unchanged assertions, not executed.
- The walkfix-6b branch is in progress; its e2e specs were not reviewed as passing.
