STATUS: IN PROGRESS (5 of 7)

# WALKFIX-9b: Arabic on Home, Checks and sign-in

Branch: claude/walkfix-9b-arabic (from claude/walkfix-9-arabic, 38309b5).

## Step 1: Home boards (done)

| File | Change |
|---|---|
| home/board/HomeBoard.tsx | reads useLocale; titles via t(K.boardCompanyTitle), t(K.boardTeamTitle) |
| home/board/words.ts | English `B` constant removed; K.nudge, K.nudged, K.hrFixingRow, K.teamAway, K.teamNoRecord |
| home/IssueRow.tsx | nudge, nudged, hrFixingRow via t(K.*); fill import removed |
| i18n/en|ar/home.ts | boardNudge, boardNudged, boardTeamAway, boardTeamNoRecord |
| home/inbox/team-today.ts | statusLine(): status line keyed for rows the clock does not decide (English text unchanged) |
| packages/demo-data/src/wp10.ts | TeamTodayRow gets clockTime (HH:MM or null); seed statusText kept |

Board words and tiles already read K.* through tr(); the board stayed English
only where the components used B.* constants and the seed's English status line.

## Step 2: "All" label and the Arabic chip templates (done)

| File | Change |
|---|---|
| home/extra/words.ts | `all` removed from X.cover, X.claim, X.kpi, X.grow; exported ALL_LABEL = "home.extraAll" |
| home/extra/Cover.tsx, MyExpenses.tsx, MyKpis.tsx, TeamReviews.tsx | filter "All" label is t(ALL_LABEL); useLocale added. The segment id stays "all" |
| i18n/en/home.ts | extraAll: "All" |
| i18n/ar/home.ts | extraAll: "الكل"; fixAll "الكل {count}" (was "الكل ({count})", the English form is "All {count}"); decAll "كل الأولويات: {count}" (was "كل الأولويات ({count})") |

Arabic only: the other words in X remain English (out of scope for this step).

## Step 3: HR chart month label (done)

| File | Change |
|---|---|
| home/NetTrend.tsx | already reads formatMonth / formatMonthName (chart labels, lines 89-147); no private list left. Checked, no edit |
| demo/data/pay.ts:41-46 | private MONTHS list removed; monthName uses formatMonthName(keyOf(m), "en") from i18n/format; a month outside 1-12 gives "" as before |

Note: the pay view records (demo/data/pay.ts) are built once, so their month
text stays the English name. Those strings are listed under "Left" below.

## Step 4: request labels and statuses (done)

Already keyed in the first part, with Arabic entries checked: change of
details (swRequests.kindChange), waiting (colWaiting), record updated
(wordRecordUpdated), air ticket (swIntelPay.depAirTicket), IT request
(swRecon.revItRequest), question to HR (swRequests.kindQuestion).

| File | Change |
|---|---|
| me/requests-model.ts:52-63 | "Letter" and "Expense claim" kinds via tr(); letter title and status via tr(LETTER_KIND_KEY / LETTER_STATUS_KEY) |
| people/requests/words.ts | LETTER_KIND_KEY and LETTER_STATUS_KEY added (same wording as the papers words) |
| i18n/en|ar/swRequests.ts | kindLetter, kindExpense, letterSalaryCert ... letterDeclined (16 keys) |

The papers screens still use LETTER_KIND and LETTER_STATUS in
people/papers/words.ts (English). See "Left".

## Step 5: checks before pay, detail sentences (done)

| File | Change |
|---|---|
| packages/demo-data/src/wpe-payroll-extras.ts:730-756 | ContractMismatch gets `reason` and `values` (formatted amounts); `text` kept |
| packages/demo-data/src/index types: demo/data/payroll-extras-types.ts | ContractMismatch re-exported |
| pay/gate/checks.ts | MISMATCH_KEY; detailParts (one keyed sentence per finding); not-full uses absence.checkNotFullNone / checkNotFullSome with {n} {m}; `detail` (plain text) field removed; labelKey on not-full, contracts, holds |
| pay/gate/Checks.tsx | detail rendered from detailParts or detailKey; notFull passes counts, not a translated sentence |
| i18n/en|ar/swPay.ts | gateLabelNotFull, gateLabelContracts, gateLabelHolds, gateDetailBasicDiffers, gateDetailBasicBand, gateDetailAllowances |

English output is unchanged (the English keys carry the same sentences).

## Checks (step 1)

| Check | Exit |
|---|---|
| pnpm install --frozen-lockfile | 0 |
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 ("line length ok (max 80)") |
| apps/web vitest: home-board, home-inbox, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n (7 files, 75 tests) | 0 |
| apps/web vitest: tenant-words-follow (4 tests) | 0 |
| packages/demo-data vitest: wp10 (15 tests) | 0 |

## Checks (step 2)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: home-board, home-inbox, home-links, setup-home, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n, tenant-words-follow, desk-render (11 files, 111 tests) | 0 |

## Checks (step 3)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: home-trend-drivers, arabic-audit, arabic-parity, arabic-shell, arabic-surfaces, i18n, and the pay view tests that import demo/data/pay (explain-figures, arabic-docs-g2, pay-effects-golden, exitdocs-page, pay-wp6, ledger, payslips-list) (13 files, 165 tests) | 0 |

## Checks (step 4)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: reflect-where, arabic-audit, arabic-parity, arabic-shell, i18n (5 files, 56 tests) | 0 |

## Checks (step 5)

| Check | Exit |
|---|---|
| pnpm -r typecheck | 0 |
| rm -rf apps/web/e2e-progress | 0 |
| pnpm lines | 0 |
| apps/web vitest: payroll-extras, hrflags, hrflags-render, pay-effects-render, payfx-cutoff-review, flow-render, figures, explain-figures, arabic-audit, arabic-parity, arabic-shell, i18n (12 files, 149 tests) | 0 |
| packages/demo-data vitest: wpe-payroll-extras (16 tests) | 0 |

Note on tests: tests/unit/payroll-extras.test.ts (from part 1) still asserts
the parameter, not the rendered sentence. Not changed here; see "Left".
