STATUS: NOT DONE: only three slices of the Arabic walk fix are built;
Home, sign-in and the page-level English check remain (see below).

# WALKFIX-9: English on Arabic screens

Branch: claude/walkfix-9-arabic (from claude/v2-integration, c85585e).

## 1. Step 1: why each example is English

K1 = interface text that bypasses the word files (hard-coded, missing
ar entry, or concatenated English). K2 = seeded demo content.

### Employee Home (#/home, employee seat)

| String | Where (apps/web/src unless marked) | Kind | Key / seed id |
|---|---|---|---|
| Log arrival | clock/useClock.tsx:14 (phone bar, not edited) | K1 | swMisc.clockWordIn exists in ar, unused |
| Your shift today: ... | clock/ClockCard.tsx:93 | K1 | none (now swMisc.clockShiftToday) |
| Head office day | packages/demo-data/src/time.ts:50 | K2 | shift sh-hq |
| 08:00 to 17:00 | packages/demo-data/src/time.ts:33-46 | K1 | literal " to " |
| Weekly team stand-up | meetings/model.ts:117 | K2 | MT-0001 |
| One-to-one: Arjun and Jose | meetings/model.ts:125 | K2 | MT-0002 |
| Annual home-leave ticket | packages/demo-data/src/wpe-requests.ts:187 | K2 | seeded request |
| What is the overtime line on my payslip? | packages/demo-data/src/wpe-requests.ts:232 | K2 | ticket subject |
| Mobile number | packages/demo-data/src/wpe-requests.ts:55 | K2 | change field |
| Change of details | me/requests-model.ts:71 | K1 | no key, not in ar |
| Waiting | people/requests/words.ts:18 | K1 | no key, not in ar |
| Emergency contact | packages/demo-data/src/wpe-requests.ts:58 | K2 | change field |
| Record updated | people/requests/words.ts:19 | K1 | no key, not in ar |
| Overtime days for September | packages/demo-data/src/fill-requests.ts:88 | K2 | HR question |
| Send your residence visa papers to HR | packages/demo-data/src/wp10.ts:199 | K2 | task template |
| October salary date and cut-off | packages/demo-data/src/wp10.ts:533 | K2 | notice-001, English only |
| In at, Worked so far, Late, Early out | clock/ClockCard.tsx:94-100 | K1 | no key (now translated) |
| Air ticket, IT request, Question to HR | me/requests-model.ts:55-66 | K1 | no key |
| Start break, End break, Log departure | clock/useClock.tsx:15-16 | K1 | keys exist, unused |

Date and month helpers on Employee Home (format.ts:70, 77-85) are
locale-aware already.

### Manager Home (#/home, manager seat)

Every card label, status chip and tile is K1 from home/board/words.ts
and home/board/tiles.ts (for example B.teamBoardTitle, B.boardLede,
STATUS_WORD, B.myTeam). None has an ar entry; the file header says
"English; Arabic hidden" (words.ts:19) and Board.tsx has no language
check, so English shows in Arabic. Team-today strings are literals in
home/inbox/team-today.ts:18, :22.

### HR Home (#/home, HR seat)

- "Joined, sick day unpaid", "Loan deduction": K2, reason codes in
  packages/demo-data/src/pay.ts:233, :242, :243, shown raw at
  home/NetTrend.tsx:190-192.
- "Loan deduction capped", "Bank details missing", "Overtime above
  the daily limit": K2 issue titles in packages/demo-data/src/issues.ts
  (:122, :190, :101). Bank-details K1 copy at item/resolve-pay.ts:18.
- "June 2026:" chart label: K1. Built as `${t.label} 2026` at
  demo/data/pay.ts:152 from an English month word (pay.ts:41-43); not
  locale-aware. NetTrend.tsx:27-35 has its own English MONTHS.
- "Ordered by urgency: overdue and expired first.": K1,
  home/board/words.ts:24.
- Filter chips: "All N priorities" keyed (en/home.ts:210, ar/home.ts:242);
  "All N" keyed (en/home.ts:257, ar/home.ts:289). The Arabic template
  has parentheses, so it renders "الكل (8)". "All" is English-only in
  home/extra/words.ts:36, :75, :148, :187 (no ar).
- Phone chip height: List.module.css `.all` at lines 38-41 was
  min-block-size 24px. The 24 px tap height is K1 CSS, not a word.

### Checks before pay (#/pay-run/gate)

Check labels and detail sentences are English literals in
pay/gate/checks.ts (gateChecks, line 47+), rendered raw by
pay/gate/Checks.tsx:76, :82. Kind K1. Titles and the other chrome are
already keyed (swPay.ts:394-406).

### Sign-in page and persona names

- Sign-in chrome uses t() with ar entries (en/shell.ts:29-33).
- Persona names come from demo/data/people.ts:95 as
  `{ en: fullName, ar: fullNameAr ?? fullName }`. Seed names without
  fullNameAr (Vikram Rao, Jose Reyes, James Whitfield) stay English.
  This is K2. The convention is already in place (SignIn.tsx:38).

### Existing English-on-Arabic checks

- Word-file audit: packages/glossary/src/audit.ts (leaks, forbidden,
  auditCatalogs), tests/unit/arabic-audit.test.ts, and parity in
  tests/unit/arabic-parity.test.ts.
- Source scan: scripts/find-hardcoded-english.mjs, used by
  arabic-audit.test.ts ("finds none in apps/web/src").
- Rendered Arabic pages: tests/unit/arabic-shell.test.tsx, page list
  TEN at lines 189-190 (#/home, #/people, #/pay-run/review, ...). It
  checks Arabic letters and direction, and does NOT look for English.
- e2e: e2e/arabic-rtl.spec.ts VIEWS (lines 20-22) checks direction,
  the toggle and sideways scroll; it has no English detector.

No existing test flags English words on rendered Arabic pages.

## 2. What changed

| File | Change |
|---|---|
| apps/web/src/clock/ClockCard.tsx:92-104 | shift, in-at, worked, late and early-out sentences use t() |
| apps/web/src/i18n/en/swMisc.ts:133-137 | new keys clockShiftToday, clockInAt, clockWorkedSoFar, clockLate, clockEarlyOut |
| apps/web/src/i18n/ar/swMisc.ts:139-143 | Arabic for those keys; native-review header kept |
| apps/web/src/pay/gate/checks.ts:4, :9-10, :54, :60, :69 | labelKey on the iban, variance and corrections checks; label kept in English |
| apps/web/src/pay/gate/Checks.tsx:76-77 | renders t(labelKey) when present |
| apps/web/src/i18n/en/swPay.ts:395-397 | gateLabelBank, gateLabelVariance, gateLabelCorrections |
| apps/web/src/i18n/ar/swPay.ts:451-453 | Arabic for those keys; native-review header kept |
| apps/web/src/home/today/List.module.css | `.all` gets min-block-size 44px in `@media (max-width: 760px)` |

Notes:
- Desktop look unchanged: the 44px rule is inside the phone media query.
- List.module.css has no 760px breakpoint; the only one is 1100px at
  line 222. The 760px rule matches the phone width used elsewhere
  (base.css, Board.module.css). Say if you want 1100px instead.
- No English text changed. No figure, golden file or allowance changed.
- Log arrival phone bar (clock/Bars.tsx, clock/useClock.tsx): not edited.

## 3. Still open (not done in this branch)

Kind 1, to do:
- Manager and HR Home board words (home/board/words.ts, tiles.ts) need
  keys and ar entries. The HR "June 2026" chart label needs a
  locale-aware month (NetTrend.tsx MONTHS).
- Employee Home: ClockCard WORDS in clock/useClock.tsx (phone bar,
  owned elsewhere), me/requests-model.ts:55-71, people/requests/words.ts.
- Checks before pay: detail sentences (checks.ts:54-81) still English.
- home/extra/words.ts "All" (no ar).
- Arabic-only extras are not in place: nothing new is shown on the
  sign-in page.

Kind 2, for the controller to decide (no seed Arabic mechanism exists):
- Meeting names (meetings/model.ts:117, :125), request titles
  (wpe-requests.ts:55, :58, :187, :232; fill-requests.ts:88), the
  visa task (wp10.ts:199), notice-001 (wp10.ts:533), shift label
  "Head office" (time.ts:50), HR reason codes (pay.ts:233-243), issue
  titles (issues.ts:101, :122, :190), persona names without fullNameAr
  (Vikram Rao, Jose Reyes, James Whitfield).
- The only seed Arabic mechanism is labels (labels-ar.ts, demoLabel)
  for company, department, location and job labels. It does not cover
  notices, Home items or meetings. Per the brief, no new mechanism was
  built.

Not done:
- The page-level English check. arabic-shell.test.tsx (TEN) and
  arabic-rtl.spec.ts (VIEWS) do not yet look for English words. Adding
  one now would fail on the K2 items above, and an allowance is not
  permitted, so the controller must first decide the K2 items.
- The phone e2e (arabic-rtl, phone-no-sideways) was not run this turn.
- Golden files: untouched. The golden walk is English, so these keys do
  not move it. Arabic default-page lines that change: none yet.

## 4. Checks (real exit codes)

| Check | Result |
|---|---|
| pnpm install --frozen-lockfile | exit 0 |
| pnpm -r typecheck (log /tmp/tc.log) | exit 0 |
| rm -rf apps/web/e2e-progress | refused by the permission system; not run |
| pnpm lines (run after the refused rm) | exit 0, "line length ok (max 80)" |
| check-line-length.mjs | exit 0 |
| vitest: tests/unit/arabic-audit.test.ts, arabic-parity.test.ts | exit 0, 19 passed |
| vitest: tests/unit/hrflags.test.ts, payroll-extras.test.ts | exit 0, 36 passed |
| e2e (serve, desktop and phone, phone-no-sideways) | not run |

No test was weakened, skipped or deleted. No allow-list or baseline
entry was added.
