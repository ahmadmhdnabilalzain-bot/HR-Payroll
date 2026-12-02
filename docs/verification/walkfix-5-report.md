STATUS: NOT DONE: text still scrolls under the bar mid-page (fixed overlay).

# Walk fix 5: the phone clock bar

Branch: claude/walkfix-5-phone-bar

## Step 1: facts

- Component: `PhoneClock` in `apps/web/src/clock/Bars.tsx` (mounted in
  `apps/web/src/App.tsx`, the `{phoneClock && <PhoneClock />}` line).
- Old rule: `apps/web/src/App.tsx` (was line 129-130): shown on every
  page except `#/me/clock` and employee Home. That is why it sat on
  profiles, lists, forms and Setup.
- Why not translated: the label was `WORDS[next]` in
  `clock/useClock.tsx`, a fixed English constant. The translated keys
  (`swMisc.clockWordIn` and the others) existed but only the capture
  sheet used them. `ClockCard.tsx` had the same bug on its buttons.
- States (phase, from `packages/time-client/src/clock.ts`):
  - not in: "Log arrival"
  - working: "Start break" (from the code: the bar shows the first
    allowed action, so
    "Log departure" is not offered on the bar, only on the card)
  - on break: "End break"
  - done: no button
- Covering: the bar is `position: fixed`, 65px from the bottom, a
  hard-coded offset not tied to the bottom bar's real height (61px).
  The page's bottom room was 132px (`.padded`). Content scrolls under
  the bar mid-page (see STATUS).
- Seats (checked in a browser at 390 px, English, manager and HR; GM
  follows the same rule): the bar is on Home and Me > Attendance, and
  not on Me > Clock, a person's record or a list. Employee: no bar on Home (the Home clock
  card is there), bar on Me > Attendance. Before the fix the bar also
  showed on every other page for every seat. IT gets the same rule as
  the others; I did not check its own time records.

## What changed

- `apps/web/src/clock/phoneBar.ts` (new): the rule `phoneClockShows`
  (line 16) and `isTextEntry` (line 35). `OWN_TIME_PAGES` (line 14) is
  attendance and timecard.
- `apps/web/src/App.tsx:18`, `:131`: the rule replaces the old
  expression.
- `apps/web/src/clock/Bars.tsx:35` `useTextFocus` (the bar steps aside
  while a text field has focus); `:58` `PhoneClock` (translated label,
  `data-phone-clock` hook, the bar is hidden while typing; the sheets
  stay mounted).
- `apps/web/src/clock/words.ts` (new): `ACTION_WORD` (line 9), one
  translated word per clock action, used by the card, the bar and the
  capture sheet.
- `apps/web/src/clock/useClock.tsx`: the English `WORDS` constant is
  removed.
- `apps/web/src/clock/ClockCard.tsx:107`, `apps/web/src/clock/Sheets.tsx`
  (lines 124, 154): use `ACTION_WORD`.
- `apps/web/src/App.module.css:54-55`: `--phone-nav-h` and
  `--phone-bar-h` (61px each) on `.shell`, the one place for the bottom
  stack.
- `apps/web/src/clock/clock.module.css:180-187`: `.phone` sits directly
  above the bottom bar and is 61px tall (border-box). `:335`: `.padded`
  = bar + bottom bar + safe-area inset. Both inside phone-only media.
- `apps/web/src/shell/TopBar.module.css:445`: the bottom bar's block
  size is now the token (61px + safe-area inset), not implied by content.
- `apps/web/scripts/e2e-shards.mjs:69`: new shard `phone-clock-bar`
  (phone project).
- `apps/web/e2e/phone-clock-bar.spec.ts` (new), `apps/web/tests/unit/
  phone-clock-bar.test.ts` (new).
- `docs/design/visual-v2/text-changes.md`: three rows added.
- Not touched: `apps/web/e2e/golden/*`, `e2e/phone-no-sideways.spec.ts`,
  any test expectation, any attendance logic or figure.

## Where the bar appears now

| Seat | Home | Me > Attendance, Me > Time card | Me > Clock | Other pages |
| --- | --- | --- | --- | --- |
| Manager, HR, GM | yes | yes | no (card) | no |
| Employee | no (card on Home) | yes | no (card) | no |
| IT | same rule as the others (not checked) | | | |

Desktop: the bar is `display: none` above 767 px, so desktop shows
nothing new. The new padding and block sizes sit inside the phone
media queries.

## Text lines that changed (default demo)

- English: none. The English words are the same four ("Log arrival",
  "Log departure", "Start break", "End break"), and the card keeps them.
- Arabic (existing words, now shown in Arabic instead of English; the
  word file header already says NEEDS NATIVE REVIEW): تسجيل الوصول,
  تسجيل الانصراف, بدء الاستراحة, إنهاء الاستراحة. These show on the
  phone bar and on the clock card.
- Removed (phone only): "Log arrival" and the other clock words on
  pages that no longer show the bar (profiles, lists, records, forms,
  Setup).
- Golden: `e2e/golden/*.txt` has no "Log arrival" or clock button text
  (the walk does not capture the phone bar), so no golden line changes.

## Tests

Unit (`apps/web/tests/unit/phone-clock-bar.test.ts`):
- "shows on Home for the managers and HR, not the employee"
- "shows on the person's own Me time pages"
- "stays off Me > Clock, where the full clock card is on screen"
- "never shows on another person's record"
- "never shows on lists, forms, Setup or other Me pages"
- "never shows on a page that does not exist"
- "treats text inputs and text areas as text entry"
- "does not treat buttons, toggles or nothing as text entry"

E2E (`apps/web/e2e/phone-clock-bar.spec.ts`, phone project, 390 px):
- "home in en: the last line clears the phone clock bar at the end of
  the page, and the bar sits above the bottom bar"
- "home in ar: ..." (same title, Arabic)
- "home in en: the phone clock label is in en"
- "home in ar: the phone clock label is in ar"
- "another person's record shows no phone clock bar"
- "the phone clock bar comes after the page content in tab order"

Mutation check: with the bottom room cut to 8 px, the two "last line"
tests fail; restored, all pass.

## Exit codes

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1`: 0
- `rm -rf apps/web/e2e-progress; pnpm lines`: 0 ("line length ok (max 80)")
- Full unit suite `npx vitest run tests/unit` in apps/web: 0
  (597 files, 7206 passed, 1 skipped; the skip was already there)
- Touched unit tests (phone-clock-bar, clock): 0 (33 passed)
- `node scripts/e2e-shard.mjs verify`: 0
- `node --test scripts/e2e-shards.test.mjs`: 0
- E2E `phone-clock-bar` shard (phone project): 0, 6 passed
- E2E `phone-no-sideways.spec.ts` on the phone project
  (`--project=phone`): 0, 24 passed
- Golden shard and the desktop suite: not run in this session.

## Not done, and limits

1. "No heading or control sits under it at any scroll position" is
   not met. The bar is an overlay on the window scroll, so content still
   passes beneath it while a page scrolls (the bottom bar does the same).
   At rest and at the end of the page nothing is covered. Meeting the
   literal rule needs the page to scroll in a box that ends above the bar,
   a shell layout change across all phone pages. I did not make it.
2. The "hide while typing" rule is unit-tested for the field check only;
   the focus hook is not covered by an e2e test (no clock bar sits next
   to a text field on the pages I checked).
3. The sheet and toast wording for clock actions ("Arrival logged") is
   still English. It is not on the bar.
4. IT seat: the rule is unchanged for IT; I did not check its records.
