# B8 directory sync, chat notices and signature providers: closer report

Status: NOT READY: golden hr and gm differ (removed lines must be 0; hr 6 removed and 703 added, gm 6 removed and 727 added, cause not isolated); switched-on and leak-bank-hidden walks, blank shards, and a unit re-run on the latest commits are not done.
Branch: claude/b8-directory-channels. Last commit: see git log.

## Features and switches (all OFF by default)

| Feature | Switch (feature-switch slice id) | Setup route | Pages behind the switch |
|---|---|---|---|
| Directory sync (Demo connector) | `directory-sync` | `#/directory-sync/setup` | `/run`, `/log` |
| Chat and messaging notices (Demo connector) | `notice-channels` | `#/notice-channels/setup` | `#/notice-channels` (own opt-in), `/log` |
| Signature providers (Demo connector) | `esign-provider` | `#/esign-provider/setup` | `/send`, `/status`, `/status/<doc>` |

- Each switch is a `FeatureRow` on the feature's own Setup page. HR and the
  General manager can flip it, with undo of the last change.
- The switch lives in the shared feature-switch slice (`featureOn`). The
  nav, search and All pages hide the feature's pages while off; views refuse
  them by URL (`views.tsx`, `featureSectionOn`); the Setup route stays open.
- Refusal by URL is asserted per seat in `tests/unit/b8-switch-seats.test.ts`.
- The feature modules no longer write their own on/off events. Engine
  setting types still carry an `on` field (see "Not done").

## Gates run

| Gate | Result |
|---|---|
| `pnpm -r typecheck` / `tsc --noEmit` (web) | passes, 0 errors |
| `node scripts/check-line-length.mjs` (`pnpm lines`) | passes, max 80 |
| Web unit suite (`npx vitest run tests/unit`) | 620 files passed, 7,500 tests passed, 1 skipped, 0 failed |
| Engine unit suite | not run in this session |
| E2E: `b8-switches`, `directory-sync`, `notice-channels`, `esign-provider` | NOT run (desktop and phone) |
| Shard `switched`, `leak-bank-hidden`, blank shards, golden hr and gm | NOT run |

## Golden lines

Not measured. The golden walk has not been run, so added and removed lines
are unknown. Known effect on the default walk: `apps/web/e2e/leak-routes.d/esign-provider.json`
lost IT's walk of `#/esign-provider/setup` (the setup area is now IT-refused).
No golden file was edited.

## Not done

- E2E specs have not been run on desktop or phone, so the selectors in the
  three feature specs and `b8-switches.spec.ts` are unverified.
- The golden walk and the leak-bank-hidden, shard and blank gates have not been
  run. Added Setup-row text may change the golden walk, which the brief says must
  show no added lines with switches off.
- Engine setting types still carry `on` (`packages/engine`); the app now derives it.
- Unused CSS classes (`.switchRow`, `.switch`, `.track`, `.knob`) remain.
- Arabic strings are marked NEEDS NATIVE REVIEW.
- No `@parent` message has been sent.

## E2E run in this session (desktop, 4 specs, one worker)

- \`b8-switches.spec.ts\`: 4 of 4 passed on desktop.
- \`directory-sync.spec.ts:43\` ("off: the run and log routes show the not-on
  page"): FAILED on desktop. The cause is not yet read.
- The run then stalled on the next test and was stopped. Notice-channels and
  esign-provider specs, and all phone runs, have not finished.
- The \`switched\` shard runner stalled after its build with no Playwright
  process, so the specs were run directly with E2E_BASE_URL on port 4190.

## Session results (latest)

- E2E, desktop and phone, one file at a time: b8-switches 4/4 and 4/4;
  directory-sync 7/7 and 7/7; notice-channels 7/7 and 7/7; esign-provider 6/6 and 6/6.
- Engine: the on field is removed from the directory and notice setting types.
- Golden (committed files untouched; written to a scratch folder): the
  "unchanged" test only passes in write mode, so the real comparison is the diff:
  hr removed 6, added 703; gm removed 6, added 727. The brief requires removed 0 and
  added only the Setup switch rows. Not yet traced to this branch or to the base.
- Not run: the switched-on leak walk, leak-bank-hidden, blank shards.
