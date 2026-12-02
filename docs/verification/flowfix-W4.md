STATUS: NOT DONE: security-review-hr and security-review-it on phone are blocked by ui/templates/FilterList.tsx (segment chips sit in a closed "Filter" popover on phones; the spec expects the chips on the page). The fix is outside my folders; reported below.

# Flow fix W4 (security-platform shard)

Branch: claude/flowfix-w4, base origin/claude/design-joined-c (3e7adf66).
Shard run: `node scripts/e2e-shard.mjs serve` on port 4311, one Playwright run at a time, `--trace off --workers=1`, foreground.
Old look compared with: origin/claude/release-candidate-3.

## Rows

| Test (spec) | What the restyle changed | What I put back (file) | Desktop now | Phone now |
|---|---|---|---|---|
| required notices: the employee's e-mail box stays on (c4-notices) | The shared `Block` gave every titled card an accessible name equal to its heading. The "Notices and where they reach you" table region and the card were two landmarks of one name (axe `landmark-unique`). | `notify/email/common.tsx`: `Block` no longer names its section; the heading stays. | PASS | PASS |
| the daily digest option is offered on my notifications (c4-notices) | Same `Block` naming: the "Digest" card was named "Digest", so `getByLabel('Digest')` matched the card and the select. | `notify/email/common.tsx` (same change). | PASS | PASS |
| chat-cards-flow (notify-cards) | (a) The restyled state cell put the reason ("Delivered to the demo webhook.") in its own span, which also matched `getByText('Delivered')`. (b) The post-log card was named "Log", the same as its scroll region (axe `landmark-unique`). | `notify/cards/ChatCards.tsx`: reason is plain text in the cell (the chip keeps the state word); the log card has no name of its own (its heading stays). | PASS | PASS |
| e-mail notifications through the demo mailbox (notify-email) | Same `Block` naming: the "Log" card and the "Log" table region on the settings page. | `notify/email/common.tsx` (same change). | PASS | PASS |
| configuration-versions-read-flow (config-versions) | The page ends with a "All versions" link; on the phone the docked tab bar and clock bar covered it, because the page did not leave the bottom room the shell describes. | `config-versions/config-versions.module.css`: phone-only `padding-block-end` for `.page` (tab bar + clock bar + safe area), as `App.module.css` describes. | PASS (not affected) | PASS |
| security-review-hr (security-review) | On the phone, `FilterList` shows its segment chips ("Planned, not claimed" etc.) only inside a popover opened by a "Filter" button. The spec clicks the chip directly. | NOT FIXED. Needs `ui/templates/FilterList.tsx` and `templates.module.css` (off-limits to me). | PASS | FAIL (30 s, `getByRole('button', { name: /^Planned, not claimed/ })` not found) |
| security-review-it (security-review) | Same as above. | NOT FIXED (same file). | PASS | FAIL (same) |

Note on the `Block` change: it also removes the accessible region name from every email settings card (Mailbox and SetupEmail use the same `Block`). No test looks for those regions by name, and each card still has its visible heading.

Note on the chat-card reason line: it is no longer muted grey (it is plain text in the cell). The words are unchanged. A muted class would need its own element, which brings back the second match.

## Not changed (per the brief)
- No spec, helper, golden file, allow-list, baseline or unit test was edited.
- No figure, guard, refusal or who-may-open rule changed.
- No text was added or changed.
- `ui/*`, `shell`, `nav`, `demo`, `theme`, `i18n`: not touched.

## Suggested fix for the remaining two (for the controller)
In `ui/templates/FilterList.tsx`, on the phone the chips are only in the "Filter" popover. Either show the chip row inline on the phone for lists that have few segments (the old look did this), or accept a rewrite of the spec to open the Filter sheet first. Changing the spec is not my call. The same template choice may affect other phone specs that click a segment chip; the other FilterList phone specs in the security-platform shard pass.

## Test results (real exit codes)
- `pnpm -r typecheck`: exit 0 (log in the session; web `tsc --noEmit`: exit 0).
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- `cd apps/web && npx vitest run` on the 7 unit files that name the changed folders (notify-email-channel, notices-demo, notices-gate, notify-email-state, notify-cards-cards, notify-cards-webhook, config-versions): exit 0, 7 files, 72 tests passed.
- Whole spec files, desktop and phone, after the last build:
  - `e2e/c4-notices.spec.ts`, `e2e/notify-cards.spec.ts`, `e2e/notify-email.spec.ts`: exit 0 (14 passed).
  - `e2e/config-versions.spec.ts`: 2 passed (desktop and phone).
  - `e2e/security-review.spec.ts`: exit 1 (desktop 2 passed; phone 2 failed, the FilterList case above).
- Phone-no-sideways and the golden shard were not run (not in the brief's required list for this task).

## Commits
- d4154e38 Flow fix W4: email and chat-card blocks no longer share a name with their fields
- eaacff9e Flow fix W4: config versions page clears the phone bars at its end
