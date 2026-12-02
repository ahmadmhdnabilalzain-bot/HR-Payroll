STATUS: DONE

# walkfix-7: attendance notice sheet (employee) and the counsel note

Branch: claude/walkfix-7-consent. Scope: the "Log arrival" first-use sheet
(Home and the phone clock), and the "Demo controls" block under it.

## 1. Facts found first

Code and word keys behind the sheet (before any change):

- Sheet: `apps/web/src/clock/Sheets.tsx` `NoticeSheet` (was lines 16-44).
  Opened from `apps/web/src/clock/useClock.tsx:83-84` (`begin`, when
  `state.clockConsent[me]` is undefined) and rendered at
  `useClock.tsx:90`.
- Disclosure lines: `packages/demo-data/src/clock.ts:96-124`
  (`clockNotice`), read through `apps/web/src/demo/data/clock.ts`.
- Counsel note: `packages/demo-data/src/clock.ts:86` (`NOTICE_REVIEW`) and
  `:89-93` (`NOTICE_QUESTIONS`), shown through key `swMisc.clockQuestions`.
- Keys: `swMisc.clockNoticeTitle`, `swMisc.clockQuestions`,
  `swMisc.clockAgree`, `swMisc.clockWithoutPhoto` (en and ar `swMisc.ts`).
- Settings that choose the photo: `apps/web/src/clock/ClockLog.tsx`
  `Settings` (HR only, `{hr && <Settings />}`). IT cannot open that page
  (Time area roles are TEAM), so it is not the place for an IT seat.
- Setup area for attendance: "Attendance devices" (`setup.devices`,
  `apps/web/src/setup/structure/Devices.tsx`). HR, GM and IT can open it.
  Page access is not changed; the note is gated on the content.
- Demo controls: `apps/web/src/clock/ClockCard.tsx` `DemoControls`
  (inside the clock card; `<details className={s.demo}>`).
- Golden walks (`apps/web/e2e/golden/*.txt`) contain neither the counsel
  note nor "Demo controls". They do contain the Setup devices page (see 6).

## 2. Full text before the change

Sheet title: "Before you log attendance".

Nine paragraphs, with photo and location on (`clockNotice`,
packages/demo-data/src/clock.ts:96-124; with the photo off, the photo
paragraph is absent; with the photo on and location off, the location
paragraph is absent):

1. "{company} records when you start, break and finish work."
2. "While you are logged as working, a bar says: Time tracking is on. You can pause it there at any time."
3. "When you log arrival and departure, the front camera takes one photo with the time and the site written on it. It is a record that a person may look at. It does not prove who you are, and no face matching is done."
4. "At the same moment your location is read once, to check whether you are at a site. It is never read at any other time."
5. "Never recorded: screen pictures, keystrokes, or a track of where you go."
6. "You see your own records. Your manager sees whether you are in and the site's name. HR sees exceptions and, by default, the photo. Every look at a photo is logged."
7. "Photos are deleted after {days} days. If you decline, you can still log attendance: HR is told why there is no photo."
8. "You may withdraw your agreement at any time on this page. Logging attendance never depends on the photo."
9. "It is not used to work out pay by itself: a person reviews it before it affects attendance or overtime."

Counsel note (one paragraph, key `swMisc.clockQuestions`):
"Provisional wording. Not reviewed by counsel. Questions for counsel: Is an attendance photo biometric or sensitive personal data? Does consent hold when the employer requires the photo? Which retention period fits the purpose?"

Buttons: "Agree and continue" (always); "Continue without the photo" (only
when the photo setting is not off).

## 3. Where each sentence ends up

| Before | After |
| --- | --- |
| Title "Before you log attendance" | Unchanged: sheet heading (focused on open via the first choice) |
| Paragraphs 1 to 9 | Unchanged words, moved behind the "How this is used" disclosure (`NoticeSheet` in Sheets.tsx; text still from `clockNotice`) |
| Counsel note | Removed from the employee sheet. Shown on Setup > Attendance devices, HR and IT only, same words (`AttendanceNotice.tsx`) |
| "Agree and continue" | Photo on: replaced by "Continue with the photo" (same consent action). Photo off: kept as "Agree and continue" (single button, same action) |
| "Continue without the photo" | Unchanged label; each choice now has one line under it |
| (new) lead | "Logging arrival records the time." (photo on or off), or "... and your location is read once." (location on) |
| (new) choice lines | Photo: "A photo is taken when you log arrival and departure." (with location: "... and your location is read once."). No photo: "No photo is taken. HR is told why there is no photo." (with location: "No photo is taken and your location is not read. HR is told why there is no photo.") |

Nothing the employee was told is now untrue. Paragraph 1 and the time
statement in the lead are both true. The "HR is told why" claim is kept
exactly, as in paragraph 7.

## 4. Changes (file:line)

- `apps/web/src/clock/Sheets.tsx:14-80` NoticeSheet rewritten: lead,
  photo choice (fieldset, two buttons, `aria-describedby` to one line
  each), "How this is used" (`aria-expanded`, `aria-controls="clk-how"`,
  real button), disclosure with `hidden`. Focus: `useEffect` focuses the
  first choice after the dialog opens. Escape: unchanged native path to
  `onClose` (no consent is written). Focus returns to "Log arrival" (the
  native dialog restores the opener; verified in e2e).
- `apps/web/src/clock/AttendanceNotice.tsx` (new): `mayReadNoticeWording`
  (hr, it) and `AttendanceNoticeWording` (drafting note card).
- `apps/web/src/setup/structure/Devices.tsx:1-35`: renders
  `<AttendanceNoticeWording />` under the list.
- `apps/web/src/clock/ClockCard.tsx:28-46`: `DemoControls` gets a
  "demo only" label (summary) and one line inside the box.
- `apps/web/src/clock/clock.module.css`: `.demo` now a dashed box on
  `--color-surface-2` (apart from the real controls); new `.lead`, `.wide`
  (48 px tap target), `.choices`, `.choice`, `.how`, `.how[hidden]`.
- `apps/web/src/i18n/en/swMisc.ts` and `ar/swMisc.ts`: new keys
  `clockNoticeTime`, `clockNoticeTimePlace`, `clockPhotoChoice`,
  `clockWithPhoto`, `clockWithPhotoLine`, `clockWithPhotoPlaceLine`,
  `clockWithoutPhotoLine`, `clockWithoutPhotoPlaceLine`, `clockHowUsed`,
  `clockSetupNoticeTitle`, `clockDemoNote`; changed `clockDemoControls`
  ("Demo controls" to "Demo controls (demo only)").
- `docs/design/visual-v2/text-changes.md`: each line added to the table.
- Not changed: attendance logic, what is stored (`clock-consent` action,
  `clockConsent`), when the photo is taken, `packages/demo-data`, the
  golden files, the shard list, page access.

## 5. Tests

New unit tests (all pass):
- `apps/web/tests/unit/clock-notice-sheet.test.tsx`
  - "never shows the counsel note, in any capture mode"
  - "leads with one sentence on what logging records"
  - "says location is read once only when that setting is on"
  - "offers the photo as a choice, each with one line on what happens"
  - "with the photo off, offers no photo choice, only agree"
  - "is a real button, closed, controlling the text region"
  - "holds every line of the existing text, unchanged"
  - "uses the photo-off text when the photo is off"
- `apps/web/tests/unit/clock-notice-setup.test.tsx`
  - "is HR and IT only"
  - "shows HR and IT the note, with the same wording as before"
  - "is absent for the General manager, managers and employees"
  - "keeps the note's three counsel questions verbatim"
  - "makes no claim that the wording is reviewed, compliant or final"

New e2e tests in `apps/web/e2e/clock.spec.ts` (run on desktop and phone):
- `notice-focus-disclosure-and-escape-logs-nothing`: focus on the first
  choice, the note is absent, disclosure aria-expanded toggles, Escape
  closes and logs nothing, focus returns to "Log arrival".
- `notice-buttons-fit-a-phone-with-the-disclosure-closed`: at 390 x 844,
  each button is at least 44 px tall and inside the screen. It waits for
  the slide-in to settle before measuring (see 7).
- `counsel-note-on-setup-for-hr-and-not-for-the-gm`.

Existing tests updated (each with its reason):
- `apps/web/e2e/clock.spec.ts`, helper `clockIn`: the expectation
  `/Provisional wording/` on the employee sheet became
  `/Logging arrival records the time/`. Reason: the counsel note moved off
  the employee sheet, so the test checks the new lead instead.
- Same helper: the button name "Agree and continue" became "Continue with
  the photo". Reason: the photo-on label changed (see section 3).
- No unit test was changed or removed. No test was skipped; the diff adds
  no `skip` or `.only`.

## 6. Golden walk: visible lines added (golden files NOT edited)

The HR golden walk visits Setup > Attendance devices, so the HR golden
gains the card below (the controller regenerates from this list):
- "Attendance notice wording" (card title, heading level 2)
- "Provisional wording. Not reviewed by counsel. Questions for counsel: Is an attendance photo biometric or sensitive personal data? Does consent hold when the employer requires the photo? Which retention period fits the purpose?"

The GM walk: no change (the card is absent for the GM seat).
The Demo controls label and note: not in the golden files, so no golden
change. The clock sheet text: not in the golden files.

## 7. Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: exit 0 (run before
  and after the last e2e edit)
- `rm -rf apps/web/e2e-progress; pnpm lines`: rm succeeded; lines exit 0
  ("line length ok (max 80)"). Two over-long lines of mine were split first.
- Unit, the touched files (`clock-notice-sheet`, `clock-notice-setup`,
  `clock`): exit 0, 38 passed.
- Unit, full `npx vitest run tests/unit`: exit 0, 598 files, 7211 passed,
  1 skipped. The skip predates this change (no skip was added).
- `E2E_PORT=4290 node scripts/e2e-shard.mjs serve`: exit 0 (built this
  checkout; port 4173 not used). Stopped afterwards: exit 0.
- `apps/web/e2e/clock.spec.ts`, desktop: exit 0, 10 passed.
- `apps/web/e2e/clock.spec.ts`, phone: exit 0, 10 passed.
- `apps/web/e2e/phone-no-sideways.spec.ts`, phone: exit 0, 24 passed.
- `apps/web/e2e/red-flags.spec.ts`, desktop (it clicks "Demo controls"):
  exit 0, 1 passed.

First run of the fit test failed at 788 px on the right edge. The
measurement was taken while the sheet was still sliding in from the edge
(the dialog animates). The fix waits until the sheet has settled at x=0,
then measures. The threshold did not change.

## 8. Not run, and open points for the controller

- The golden shard and `leak-bank-hidden` were not run (not in the checks
  set for this task). The golden files were not edited; see 6.
- No screenshot was taken of the Demo controls box or the sheet. The
  dashed box and tint come from CSS tokens only; please look at it.
- Arabic: all new Arabic strings are marked NEEDS NATIVE REVIEW (the
  file-level header in `ar/swMisc.ts`, and each row in text-changes.md).
  The nine disclosure paragraphs are English-only, as before; they are
  not translated here (an existing gap, not new).
- Design choice to confirm: the counsel note is on the Setup attendance
  devices page, not on the photo/location Settings card. That card is
  HR only and IT cannot open the page that holds it. If HR should see it
  next to the photo setting as well, that is a one-line addition.
- Wording change to confirm: "Agree and continue" is replaced by
  "Continue with the photo" in the photo modes (the consent action is the
  same).
