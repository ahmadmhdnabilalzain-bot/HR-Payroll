STATUS: DONE

# Independent review: four branches against fbbe732e

Reviewer branch: `claude/review-a`, cut from `claude/fix-run2-m`. This file is the only change. No code was changed or pushed to any other branch.

Base for every diff is `fbbe732e` (`claude/integration-final`). For `claude/w1b-dead-clicks` the diff is from its own merge base `04efb9f3`, and finding 2 covers the base drift.

Method: the whole diff of each branch was read against the base code it touches. The branch reports were read after the code. Only read-only git was used (`diff`, `grep`, `show`, `merge-tree`). No unit or e2e tests were run in this review (see "Not run").

## Findings, most severe first

No HIGH findings. Three MEDIUM, five LOW.

| # | Sev | Branch | Where | What is wrong | Failure scenario | Smallest fix |
|---|---|---|---|---|---|---|
| 1 | MEDIUM | fix-deadlinks-strict | `apps/web/e2e/leak-routes.d/setup-access.json:37`; `leak-routes.s/c4.json` (its `it` key removed); `leak-routes.t/elnilein.json`, `mirsal.json`, `najma.json` (one line each) | The IT walk entries for `#/setup/connections/hooks` and `hooks/new` are removed from hand-edited generated files. The leak scan no longer walks IT on the webhook pages. The refusal itself is still enforced (`SetupAccess.tsx:31`), but no e2e check now looks at what IT sees there. | A later change loosens `SetupAccess` or the gate, IT opens the record, and no leak scan goes red. | Put the IT entries back, so the refusal page must pass the scan. Or add an explicit e2e check that IT on those two URLs shows the refusal and no pay or event data. |
| 2 | MEDIUM | w1b-dead-clicks | Branch base (cut at `04efb9f3`) | `git diff fbbe732e origin/claude/w1b-dead-clicks` is 1,313 files, +4,561 / −96,919. Read against current base, all of base's later work looks deleted. A trial three-way merge onto `fbbe732e` is clean (`git merge-tree`, exit 0, no conflicts). None of the nine touched files changed on base. | A PR or a review against `fbbe732e` shows the deletions. A copy or reset landing would revert base. | Merge `fbbe732e` into `claude/w1b-dead-clicks` before any PR or merge. |
| 3 | MEDIUM | w1b-dead-clicks | `apps/web/e2e/no-dead-w1b.spec.ts:11` | The new spec skips the phone project (`laptop guard`). WORKER-RULES says the spec must pass alone on desktop and phone. The existing dead-click walks are laptop-only too, so this follows repo practice, but it is still a gap against the rule. | A phone-only regression in the three fixed controls (Details sheet, File it, Discounts waiting) goes unseen. | Remove the phone skip, or have the controller waive it in writing. |
| 4 | LOW | fix-run2-m | `apps/web/e2e/b7-finance-switch.spec.ts:45-52` | The Setup-home "no Demo connector" check is narrowed from the whole page to two `listitem`s matched by regex, with a structural `toHaveCount(2)`. The three hits it used to match are other features' Setup rows (`src/setup/home/summary.ts:115, 151, 154`), which are listed while off by design. The narrowing is justified, but the locator is brittle. | A nested list or a renamed row changes the count. Or a finance demo label added to another Setup row goes unnoticed. | Assert on the finance rows by their row id (`data-feature`). Keep a page-wide check for finance-only words. |
| 5 | LOW | fix-run2-m | `apps/web/e2e/clock-geofence.spec.ts:95`; `apps/web/src/i18n/en/geofence.ts:58-66` (and `ar`) | The base scenario "a reason rule asks for a reason before the clock-in" is replaced by a flagged-only scenario. That is correct for the app: the reason prompt is only on the geofence-off path (`src/clock/Sheets.tsx`, `needAway = !geoOn && ...`). But no test now covers a reason path if it returns. The per-site rule strings `ruleFor`, `ruleBlock`, `ruleReason`, `ruleFlag` and `noRule` are unused. | None today. | In a separate cleanup, delete the unused keys in EN and AR. Note in the ledger that the reason path was removed by design. |
| 6 | LOW | fix-run2-n | `apps/web/src/bankchan/Refused.tsx:21-24` | With the status switch off, IT sees the module-off page ("not on for your company", with the module title) before the seat check. No pay, batch or other content is shown. | Information only: IT learns the module exists and is off. | Accept and record it. |
| 7 | LOW | fix-run2-n | `apps/web/src/ui/button.module.css:149` (base `.btn` transition at line 48) | `.quiet` now sets its own `transition`, which replaces `.btn`'s for every quiet button. Their colour, background, border, transform and opacity no longer animate. This is the intended fix for a mid-fade axe sample, but it is an app-wide motion change. The report says the contrast failure was intermittent. | Quiet links change colour at once instead of fading. | Accept. Re-run the contrast check several times to confirm the fix holds. |
| 8 | LOW | fix-deadlinks-strict | `apps/web/src/nav/registry.ts:197` and `:198-205` | The doc comment "Live, allowed for the role…" now sits above `pageGateOpen`'s doc. `isReachable` has lost its doc. | Documentation drift only. | Move line 197 back above `isReachable`. |

## Answers to the brief's questions

### 1. `claude/fix-run2-m` (three test groups, no app code changed)

- **Geofence, refuse test** (`geofence-180m-outside-is-refused-…`): test-only change. The app was right. The per-site rule was removed by design (Ruling A; `src/clock/geo-rules.ts` `decideClockIn`). The refuse control now lives on the Feature switches row (`src/feature-switch/FeatureRow.tsx:46-55`, `data-testid="geo-refuse"`). The test was re-pointed to that row. Not loosened.
- **Geofence, 180 m band** (`200 to 500 m`): the app was right. `src/clock/demo-fix.ts:40` places the fix at radius + 180 m from the centre. `distanceBand` (`packages/contract/src/time-clock.ts:38-43`) reads 200–500 for that distance. The old `50 to 200 m` was stale. Not loosened.
- **Geofence, register test**: `1 flagged for HR` matches the count line format (`i18n/en/geofence.ts:34-35`). Fine.
- **Webhook key**: the app has been random since sec-5 (`src/setup/access/hookSign.ts:19-24`). The new expectation `^whsec_demo_[0-9a-f]{64}$` is as specific as the old one. Not loosened.
- **Finance "Demo connector"**: the test was narrowed (finding 4). The app is unchanged.
- **Question: with the finance switches OFF, what is still visible?** The three finance switch rows (Accounting connectors, Reports by SFTP, E-invoicing exchange) show "off until switched on". Their pages show "not on". No finance connector, destination or outgoing-invoice content is shown. The Setup home also lists three other features' rows whose wording contains "Demo connector": Feature switches (`summary.ts:115`), Directory sync (`:151`) and Chat notices (`:154`). These are switch holders, listed while off by design, and the base spec's own comment says so. So this is a narrowed locator, not a visible-feature leak.

### 2. `claude/fix-run2-n` (reminder, bank refusal, contrast)

- **Can Escape reveal amounts hidden before the reminder?** No. Escape (`IdleDialog.tsx:52-57`) calls `onStay`, which is now `stay()` in `SessionReminder.tsx:70-74`: `unmask()`, then `idle.stay()`. `unmask()` returns at once unless `masked.current` is true. `masked` is set only when the reminder itself turned the mask on at warning start. A person who had Hide amounts on before the warning has `hide` true when it starts, so `masked` stays false and neither Escape nor "Stay" reveals their amounts. `unmask` also dispatches only when `hide.current` is true. The fix only moves the existing restore into the same event that closes the dialog.
- **What IT sees on `#/bankchan/status`:**
  - Switch ON (module and `bank-direct` on): `App.tsx:205` renders `BankChannelRefused` with `rest=['status']`. `statusOn()` is true, so it renders the shared `Outside` page: "This page is for HR", with the access-request action. No figure, batch or `PB-` id.
  - Switch OFF: the `NotOn` page, "not on for your company", with the module title. No content.
  - IT is refused in both. The route guard is unchanged. The other caller (`bankchan/module.ui.tsx`) also gets `rest`, because `App.tsx` passes it.
- The sibling test change (`bank-channel.spec.ts:90`) is on the supplier URL, not the status page. The new expectation `/^This page is for HR$/` is exact, so it is not loosened. The removed `na.title` and `na.body` keys in `bankchan/words.ts` have no other bankchan references. The `na.*` keys in `assets/` belong to a different module.
- **Contrast**: the CSS fix is finding 7. No colour token and no test was changed.

### 3. `claude/fix-deadlinks-strict` (hard checks first)

- **`hookGate.ts` must not admit IT: PASS.** The file is byte-identical to base (empty diff). `HOOK_SEATS` is `["hr", "gm"]` (`hookGate.ts:11`). IT is not admitted.
- **`webhook-gate.test.ts` must be unchanged: PASS.** The file is byte-identical to base (empty diff). Its input `hookGate.ts` is also unchanged, so its result equals base's.
- **Links hidden, pages not opened to IT: PASS.** `pageGateOpen` (`registry.ts:205-213`, used at `:227`) hides the webhook areas from IT. `SetupAccess.tsx:31` already refused IT by address at base, so this adds no access. Directory-sync run and log links are gated with `featureSectionOn` (`SetupPage.tsx:156, 160`), and `setup-feature-links.test.tsx` covers them. The notifications sheet closes on `hashchange`.
- Findings 1 and 8. The report says DONE. The last commit's subject line says "(draft)", but the report is complete.

### 4. `claude/w1b-dead-clicks` (dead-click fixes, four removed lines)

- **The four removed lines are two `CARRIED` entries** (`no-dead-clicks.spec.ts`, base lines 217-220): `#/people/verify/intake` with `/scan-0412/`, and `#/me/hr-requests` with `/Air ticket|Letter/`. `CARRIED` is an exemption list, applied per path and text (line 439). Removing the entries is stricter: those rows are now checked. Both rows are fixed in the app (`people/verify/Intake.tsx` "File it" for `employeeId === null`; `me/MyAsks.tsx` Details sheet and `rowHref`), so they pass. This is an exclusion removed, not a check removed.
- **POS "Discounts waiting"**: `useOptionalToast` is optional, so no crash if there is no toast. `ov.signNone` exists in EN and AR. `waiting` is in scope.
- **Identifiers**: `LIST`, `setSheet`, `Sheet`, `meDetails`, `meAsksColKind` and `meAsksColSent` all exist.
- **Shards**: `shards.d/pos.json` adds the new spec, as the rule requires.
- Findings 2 and 3.

## Checks across all four branches

- No added line over 80 characters in `src`, `e2e` or `tests`.
- No added "approved" in `src`, `e2e` or `tests`.
- No headline figure in added lines (933,730 / 938,680 / 908,430 / 25,300 / 19,669 / 191,702 / 1,395,284 / 340,659 / 759,600 / 295,025, "Waiting for a decision", "2 stop pay").
- No added `.skip`, `.only`, `ts-ignore` or `as any`, except the phone skip in finding 3.
- No branch touches `e2e/golden`, an allow-list or a baseline file.
- Money and headline figures: no branch changes a figure.

## Not run

- No unit or e2e test was run in this review. Findings came from reading the code. Each branch report lists its own runs; I did not re-run them.
- Not verified here: the Playwright counts in finding 4, and the three geofence tests on phone.
