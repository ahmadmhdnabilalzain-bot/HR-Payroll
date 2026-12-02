STATUS: DONE

# Fix: a raw route key shown for a moment (setup/rule-change)

Branch: claude/fix-golden-flicker. Fix commit: bd929cfc (source and
unit test). This report is the commit after it.

## Cause, with evidence

`setup/rule-change` is the route key of `#/setup/rule-change`, the
S09 rule change preview. It is not wording. Chain of events:

1. In the HR walk, `#/setup/rule-change` comes immediately before
   `#/setup/rules/packs` (`apps/web/e2e/leak-routes.d/setup-rule-change.json`
   then `setup-rules.json`; index 498 and 499 of the merged list).
2. The preview screen is a lazy chunk. Until it loads, it shows
   `SetupLoading` (a skeleton with no heading):
   `apps/web/src/setup/rule-change/index.tsx`, `apps/web/src/setup/wait.tsx`.
3. `pageLabel()` (`apps/web/src/nav/IndexSheet.tsx`, before the fix at
   line 249) read the page heading, and when there was none it returned
   `location.hash.replace("#/", "")`, which is `setup/rule-change`.
4. Its caller `useTabs` (`apps/web/src/shell/tabs/useTabs.ts:81`, before
   the fix) set the active tab's title from that label 300 ms after the
   route changed. It ran once per navigation and never again, so the key
   stayed in the tab until the next navigation. A second caller,
   `useRecent` (800 ms), recorded it as a Recent entry.
5. A slow chunk load makes the 300 ms look come before the heading
   exists. This is the likely reason one HR run in three showed the line
   (a slow run is the inference; the repro shows the mechanism).

Reproduction, before the fix. A throttled Chromium (CDP CPU rate 6x)
opened `#/setup/privacy/run`, then `#/setup/rule-change`, and read
`document.body.innerText` on every animation frame for 1.5 s (script in
the session scratch folder, not in the repository):

- 7 of 10 runs showed the key. It was first seen 878 to 1168 ms after the
  route changed, in the tab bar (`nav[data-tabs]`, aria-label "Open
  pages"), as a label span (`span._text_…`).
- Still there at 2.5 s, when the heading "Rule change preview" was
  already on screen. The key was stuck, not passing through.
- At 1x speed: 0 hits in one run (a single check, not a series).

After the fix, the same script: 0 of 10 runs at 6x showed the key, and
the tab no longer carries it.

`settled()` was not the cause. The key stayed the same from read to read,
so `settled()` read a stable page. Its check is correct, so it is
unchanged (the brief allowed a change only if it missed a pending state,
and it did not).

## Step 1 facts: every path a route key can reach the screen

| Where | What it does | Can show the key? |
|---|---|---|
| `nav/IndexSheet.tsx` `pageLabel()` (before fix) | hash fallback | Yes. This was the cause. |
| `shell/tabs/useTabs.ts` (before fix, line 81) | tab title from `pageLabel()` at 300 ms, once | Yes. Seen in the repro. |
| `shell/useRecent.ts` (before fix, line 21) | Recent label from `pageLabel()` at 800 ms | Yes, when the Index sheet is open. |
| `nav/IndexSheet.tsx` "save this page" | saves `pageLabel()` on click | Yes, if clicked before the heading. |
| `shell/tabs/titles.ts` `guessTitle` | nav area short label, else section word | No. It never uses the key. |
| `i18n/t.ts:55` `createT` | a missing key returns the key | Not for this id; see Remaining. |
| `setup/rule-change/index.tsx`, `wait.tsx` | lazy screen, skeleton with no heading | The window in which the fallback fired. No text. |
| `nav/areas/rule-change.ts:10` | area id `setup.rule-change` | No. Used for matching only. |
| `shell/groupTabs.ts`, `useRecent.ts` key | internal joins | No. Not rendered. |

No word-file entry is missing: the area label "Rule change preview"
exists in English and Arabic (`nav/areas/rule-change.ts`), so the
word-file branch of the brief does not apply.

## What changed

- `apps/web/src/nav/IndexSheet.tsx:249-258`: `pageLabel()` returns the
  heading, or `""` while there is none. It never returns the hash.
- `apps/web/src/shell/pageHeading.ts` (new): `onPageHeading(use, wait)`
  calls `use` with the heading once there is one. It looks first after
  `wait.first` ms, then every `wait.every` ms, up to `wait.tries` looks.
  If no heading comes, `use` is not called and the wording already on
  screen stays. Returns a cancel function.
- `apps/web/src/shell/tabs/useTabs.ts:6` (import) and `:79-83`: the tab
  title uses `onPageHeading` (300 ms, then every 100 ms, 50 tries).
- `apps/web/src/shell/useRecent.ts:5` (import) and `:16-25`: the Recent
  entry uses `onPageHeading` (800 ms, then every 100 ms, 50 tries).
- `apps/web/tests/unit/page-heading.test.ts` (new, 7 tests): `pageLabel`
  is the heading, `""` while loading (never the route key), and `""`
  with no `main`; `onPageHeading` waits and never reports the key, reports
  at the first look when the heading is there, gives up with no label
  and no timer left, and stops when cancelled.

Timing is the same as before for a page whose heading is ready at the
first look (the usual case), so the walk's text does not move. On a slow
page, the tab now shows the heading when it arrives, not the key.

Not changed: golden files, `settled()`, allow-lists, existing tests, who
can open any page, figures.

Unit test against the old code: with the old `IndexSheet.tsx` restored,
`tests/unit/page-heading.test.ts` fails 4 of 7 tests (exit 1). It fails
on the element that showed the key.

## Checks (exit codes)

| Check | Exit | Note |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | |
| `pnpm -r typecheck > /tmp/tc.log 2>&1` | 0 | |
| `rm -rf apps/web/e2e-progress; pnpm lines` | 0 | rm was not refused |
| `vitest run` page-heading, shell-nav, i18n, arabic-parity, setup-rules, rule-change | 0 | 6 files, 52 tests |
| `vitest run` page-heading against old `IndexSheet.tsx` | 1 | expected: 4 fail |
| Golden walk HR, run 1 / 2 / 3 (`GOLDEN_WRITE=1`, `GOLDEN_DIR` scratch) | 0 / 0 / 0 | `-g "unchanged: hr"`, desktop |
| Golden walk HR on the base code (fbbe732e `IndexSheet`, `useTabs`, `useRecent`) | 0 | for comparison |

## Three-run comparison (HR seat)

| Run | Output | Lines | sha256 |
|---|---|---|---|
| 1 | scratch `golden-run1/hr.golden.txt` | 77049 | 97607fba…a6de |
| 2 | scratch `golden-run2/hr.golden.txt` | 77049 | 97607fba…a6de |
| 3 | scratch `golden-run3/hr.golden.txt` | 77049 | 97607fba…a6de |

`cmp` gives exit 0 for runs 1 vs 2, 1 vs 3 and 2 vs 3: byte-identical. No
line equals `setup/rule-change` exactly. The base-code walk (run 4, the
same build with the old `pageLabel`) is also byte-identical to these runs.
So the fix changes no golden text and no figure.

## Found, not changed (pre-existing)

- The committed `apps/web/e2e/golden/hr.golden.txt` at this base
  (fbbe732e, 75622 lines) does not match what this base's own walk produces
  (77049 lines): 1433 lines added and 6 removed, counting repeats (226
  distinct lines added, 6 distinct removed). The golden-final report lists
  the same 1433 additions, so the committed file predates the code at this
  base. The golden files are not edited here, per the rules; the
  controller regenerates them.
- `i18n/t.ts:55`: `createT` returns the key when an entry is missing. This
  is not the cause (the id is not a dot-form message key, and the area
  label exists), so the brief's clause on the missing-key fallback did not
  apply. It is a general leak path worth a follow-up with a test.

## Remaining

- "Save this page" (`IndexSheet.tsx`) saves `pageLabel()`. If clicked
  before the heading exists, it saves an empty label. It never shows the
  key.
- The tab wiring has no rendering test. The helper and `pageLabel` are unit
  tested, and the throttled repro (not in the repository) shows the tab
  is fixed.
- No allow-list or baseline entries were added, and no test was skipped
  or weakened.
