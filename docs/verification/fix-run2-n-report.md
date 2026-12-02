STATUS: DONE

# Fix run 2 (n): three failing browser tests

Branch `claude/fix-run2-n`, from `fbbe732e` (`claude/integration-final`).
Serving: `E2E_PORT=4290 node scripts/e2e-shard.mjs serve --rebuild`,
then `E2E_BASE_URL=http://localhost:4290 pnpm exec playwright test ...
--project=<p> --workers=1 --trace off`. Port 4173 was not used.

Git history note: in this repository the files involved
(`src/session/*`, `src/bankchan/*`, `src/me/policies/*`, `src/ui/button.module.css`
and the three specs) each have one commit (`50037b15`), so `git log -p`
shows no merge that changed them. Causes below rest on the code and on
measurements taken in the browser, not on a merge diff.

---

## A. Session reminder: amounts still masked after Escape (phone)

Test: `e2e/session-reminder.spec.ts`, "asks, hides amounts, and Escape stays
signed in", line 32. Shard `session`. Failed on **phone** only.

**Cause (app, timing):** `SessionReminder.tsx` restored the Hide amounts
choice in a `useEffect` that ran *after* the dialog had closed. That put the
restore one whole-app render later than the dialog closing. The test reads
`aria-pressed` the moment the dialog is hidden, so on the phone layout it
read `true`. Probe on the old build (phone, 360 px): dialog closed at 2 ms,
`aria-pressed` still `true` until about 214 ms, then `false`. The final
state was already correct, so this was not a privacy leak: the mask was
being removed late, never kept on. Snapshot after failure showed amounts
visible.

Not a deliberate stricter behaviour: the component's own comment says
"staying turns it back to what it was", and the code restores only the
person's earlier choice (`masked` ref, only when the reminder itself turned
the mask on). A person who had Hide amounts on before the reminder keeps it
on (unchanged).

**Change (app):** `apps/web/src/session/SessionReminder.tsx:70-76` adds
`stay()`, which calls `unmask()` and then `idle.stay()` in the same event.
`IdleDialog` now gets `onStay={stay}` (line 93). Escape and "Stay signed
in" both go through `onStay`, so the dialog closes and the amounts return
in one render. The effect at lines 82 onward stays for the other-tab path.

**Expectation:** unchanged (`masked(page)` must be `"false"`). The test was
not weakened.

Probe after fix: `aria-pressed` `false` at 3 ms, same as the dialog.

**Exit codes / runs (after fix):** the spec passed on desktop and phone,
twice each (four runs, `exit=0`); then again in the final four-spec run
(`exit=0` on desktop and phone, twice each).

---

## B. Bank status page: IT sees "Not available" (desktop and phone)

Test: `e2e/pay-extras-bank.spec.ts`, "status: the IT manager is refused the
status page", line 81, shard `pay-extras`. Expected `/^This page is (for |outside your view)/`.

**Cause (app):** the route guard refuses the IT seat (`mayOpen` in
`nav/registry.ts`), and `App.tsx` then shows the section's *module refusal
page* (`refusalOf("bankchan")`). That page, `BankChannelRefused` (in
`bankchan/module.ui.tsx`), had its own words ("Not available" / "The bank
channel is for HR and the General Manager. Your seat does not open it."). It
was the only refusal of its kind in the product for this section, and it
came before the switch check, so the switch-off state also showed "Not
available" to IT. The product pattern (`kernel/ui.ts`: a section with no
refusal of its own "shows the shared 'This page is for ...' page") is the
standard seat refusal, and "not on" is the standard switched-off page.

The test setup was correct: `rowOn` turns the Setup row on in tab-scoped
storage (sessionStorage, which survives the reload in `as()`), and
`?on=bank-status` is on the URL. So the test runs with the switch ON, and
the app result was wrong. The test was not changed here.

**What IT sees, before and after** (checked by probe, desktop and phone
give the same text):

| Switch state | IT before | IT after | HR after |
|---|---|---|---|
| ON (`#/bankchan/status`) | "Not available" (confirmed by the failing test) | "This page is for HR" + "It is for someone else..." | the status page |
| OFF (`#/bankchan/status`) | "Not available" (from the code path: refusal before switch; not run) | "Direct bank payment status is not on for your company" | the same switched-off page |
| Supplier batch and "Bank channel" pages (switch irrelevant) | "Not available" | "This page is for HR" | the page |

IT sees no pay, no batch and no "Demo connector" text in any state. The
guard itself is unchanged: IT is still refused by URL.

**Change (app):**
- new `apps/web/src/bankchan/gate.ts`: `STATUS_MODULE` and `statusOn()`
  moved out of `BankChannelView.tsx` so the refusal can use them without an
  import cycle.
- `apps/web/src/bankchan/Refused.tsx` (whole file): the refusal now takes
  the route `rest`. If the route is `status` and the switch is off, it
  renders the standard `NotOn` page for every seat; otherwise it renders the
  shared `Outside` page. This is the switch-first order.
- `apps/web/src/bankchan/BankChannelView.tsx:298` passes `rest={p.rest}`;
  line 33 imports from `./gate`; the local `statusOn` and the `featureOn` /
  `enabled` imports were removed.
- `apps/web/src/bankchan/words.ts`: `na.title` and `na.body` removed (EN and
  AR; only the old refusal used them). Words shown now come from the shared
  `Outside` and `NotOn` pages.

**Sibling test that asserted the old text:**
`e2e/bank-channel.spec.ts:90`, IT on `#/bankchan/supplier/batch-s2`.
- old: `heading(page, "Not available")`
- new: `heading(page, /^This page is for HR$/)`
This is an equally specific expectation for the same refusal (exact standard
heading, not a looser match). Its other checks (no money, no "PB-0002") are
unchanged.

**Exit codes:** `pay-extras-bank.spec.ts` and `bank-channel.spec.ts` passed
on desktop and phone, twice each (in the final four-spec run; `exit=0`).

---

## C. Help card walkthrough: axe `color-contrast` (time shard)

Test: `e2e/time-finish.spec.ts:70`, "help cards open a step-by-step
walkthrough, no video". Shard `time`. The error context from the failing run
is not in this container, so the element was found by reproduction.

**Reproduction:** a loop of the test's own steps (open walkthrough, Next, axe)
on desktop failed 2 of 14 runs. Both failing nodes were the same element:

    button.quiet "Back"  foreground #767c85  background #ffffff
    contrast 4.2:1, font 15 px, needs 4.5:1

**Cause (app, transition, not a token value):** `#767c85` is
`--color-disabled-text`. "Back" is disabled on step 1 and enabled on step 2.
`.btn` (`ui/button.module.css:48`) transitions `color` over 120 ms, so
when the button becomes enabled it fades from the disabled ink to the
enabled ink, and axe samples it mid-fade. The enabled ink is
`--color-text-muted`, which the contrast table already passes (light: 6.33:1
on surface, dark: 7.03:1). The timing explains why the failure is
intermittent (the triage notes already record colour-contrast flakes under
load). I could not reproduce the phone-only run of this failure; the desktop
run and the loop share the same element and mechanism.

**Change (app):** `apps/web/src/ui/button.module.css:149`, in `.quiet`:
`transition: text-decoration-color var(--d-hover, 120ms) var(--ease);`
(a comment explains it). The colour no longer fades, so the word takes its
enabled colour at once. No colour token value changed. Axe rule not
disabled, no element excluded, no allow-list.

Loop after fix: 0 of 24 runs with a violation.

**Exit codes:** `time-finish.spec.ts` (all four tests) passed on desktop and
phone, twice each, in the final run.

Side effect (visible, not text): every quiet button in the app (underlined
words) now changes colour at once on hover and press instead of fading over
120 ms. Their underline still fades. Hover rules remain inside
`@media (hover: hover)`.

---

## Checks

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | exit 0 |
| `pnpm -r typecheck > /tmp/tc.log 2>&1` | exit 0 (run twice) |
| `rm -rf apps/web/e2e-progress` | exit 0 |
| `pnpm lines` | exit 0 (run twice; line length ok, max 80) |
| Unit tests | none touched, so none run (per instruction) |
| `session-reminder.spec.ts` | pass, desktop and phone, twice each |
| `pay-extras-bank.spec.ts` + `bank-channel.spec.ts` | pass, desktop and phone, twice each |
| `time-finish.spec.ts` | pass, desktop and phone, twice each (after final CSS fix) |
| `pnpm contrast` (root) | exit 0, all four themes pass |

Note: one earlier desktop run of `time-finish` failed the colour-contrast
check (the reproduction above). The final two passes on each project are
clean.

Golden files (`apps/web/e2e/golden`) untouched.

## Default-page text

No text changes on the default HR walk. Text removed: "Not available" and
"The bank channel is for HR and the General Manager. Your seat does not open
it." (EN and AR), shown only to seats refused the bank channel pages.

## Not done / notes

- Commit trailer: the reminder asks for a `Co-Authored-By` line with the
  model name. The model-identity rule forbids a model identifier in commit
  messages, so that line was left out; the `Claude-Session` line is kept.
- No pull request, no deploy.
