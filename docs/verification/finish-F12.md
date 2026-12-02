STATUS: DONE

Finisher F12 (branch claude/finish-f12, base origin/claude/design-joined-c at 701e6ee6). Folders: intranet, jobboards, learning, leaveadv, ledger, loanask, locationtrail, messages, messaging-channel, midmonth, parttime.

## Folders (modaudit.py)

| Folder | Class before | Class after | Pages looked at | Still old, and why |
|---|---|---|---|---|
| midmonth | MIXED | NEW | #/midmonth at 1440 and 390 | nothing |
| parttime | MIXED | NEW | #/parttime at 1440; #/parttime/probation rendered, overflow and errors checked | nothing |
| leaveadv | MIXED | NEW | #/leaveadv/new rendered, overflow and errors checked | nothing |
| loanask | MIXED | NEW | #/loanask at 1440 | nothing |
| locationtrail | MIXED | NEW | #/trail/me at 1440; #/trail/setup rendered, overflow and errors checked | nothing |
| intranet | MIXED | NEW | #/intranet rendered, overflow and errors checked | nothing |
| jobboards | MIXED | NEW | #/job-boards rendered, overflow and errors checked | nothing |
| messaging-channel | MIXED | NEW | #/messaging/setup rendered, overflow and errors checked | nothing |
| messages | MIXED | NEW | #/messages at 1440; the attach popover was not opened in a screenshot | nothing |
| ledger | MIXED | NEW | #/ledger/trial at 1440; #/ledger/journals and #/ledger/periods rendered, overflow and errors checked | nothing |
| learning | MIXED | NEW | #/learning/mine at 1440 and 390; #/learning rendered, overflow and errors checked | nothing |

Every screen above rendered with no horizontal page overflow at 1440 and 390 and no console or page errors. Screenshots were kept out of git as the brief asks. Arabic (RTL) and dark theme were not checked.

## What changed (look only)

- Form controls (inputs, selects, textareas) moved from the surface token to the inset token `--color-surface-2` in intranet, parttime, leaveadv, loanask, locationtrail, midmonth and learning.
- jobboards: row hairlines moved from `--card-line` to `--color-divider`.
- ledger: the private `.card` box in ClaimAccount and PaidCard is now a kit Card (`pad="lg"`); the recon card in PaidCard uses `informational` as before. The `.stack` body class replaces the old card rule.
- learning: sections are kit Cards with a SectionHeader; the figure strip items are flat Cards; the list rows lost their box for a hairline; the forms sit in flat Cards; the current-page nav link text uses `--color-bg`.
- messages: the attach/link popover is wrapped in a kit Card; the chip, the option ring (now an inset outline) and the audience select changed token; the phone pane uses the page token.
- messaging-channel: the received bubble uses `--color-surface-2`.
- No text, label, figure, guard, switch, audit line or route changed. No new strings.

## Shared file touched

- apps/web/tests/unit/ui-conformance.baseline.json: `ledger/PaidCard.tsx:106` moved to `:111` (same suspense site, five lines added above it). This is the line-number update the brief allows; no entry was added or removed.
- docs/verification/ui-conformance.latest.json: not changed (no conformance command was run for these screens).

## Checks (real exit codes)

1. `pnpm -r typecheck`: exit 0.
2. `pnpm lines`: exit 0 ("line length ok (max 80)").
3. Unit tests for these folders, in batches:
   - midmonth, parttime, loanask, locationtrail, b6-refusal, messaging-channel, intranet: 10 files, 208 tests, exit 0.
   - jobboards, learning-model, leaveadv (and its specs), messages (and its specs): 11 files, 200 tests, exit 0.
   - ledger render, claims, supplier, words, props, wiring, books, stock, purchase, gexport and related: 20 files, 261 tests, exit 0.
   - a second ledger batch of 26 files, 400 tests, exit 0.
   - kernel-registry, leak-routes, arabic-shell, engage: 4 files, 73 tests, exit 0.
   - ui-conformance.test.ts and module-state.test.ts: exit 1 before the baseline line update. After it, the `ledger/PaidCard.tsx` failure is gone. What remains is not in my folders: `setup/migration/Fields.tsx` moved from `:31` to `:69` on the base branch, and its baseline row is stale. I did not touch setup, so this failure is inherited from the base commit and needs the setup owner.
4. Preview server: `E2E_PORT=4291 node scripts/e2e-shard.mjs serve` built and served this checkout (exit 0). Playwright screenshots and overflow/console checks were run against that server; it was not stopped with `e2e-shard.mjs stop` before this report, so stop it at the next session start.
5. The e2e shards for these pages were not run (only the brief's own shard command was used for serving; no e2e spec was run).

## Commits (pushed to claude/finish-f12)

midmonth 7f16f2f1, parttime 3a245600, leaveadv 68f7314c, loanask cfcd876b, locationtrail 7ba59673, intranet aba21766, jobboards 0af97387, messaging-channel 94bf082e, messages 00a43b83, ledger e5b1afc9, learning ffad48e8.

## Not done

- The whole ui-conformance ratchet is not green on this base because of setup/migration/Fields.tsx (outside my folders).
- Arabic and dark-theme screenshots, the no-dead-clicks self-tests, and the phone-no-sideways spec were not run.
- The trial-balance screenshot caught rows mid-fade from the list entrance animation. The table file was not changed; this is a capture-timing artefact, not a regression I introduced.
