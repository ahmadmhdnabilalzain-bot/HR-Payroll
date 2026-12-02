STATUS: NOT DONE: 2 of 4 failing tests fixed; test 1 is a stale spec that the brief forbids me to edit, test 4 is caused by the shared filter template, which I may not edit (ui/templates)

Flow fixer W7. Branch claude/flowfix-w7, based on claude/design-joined-c at 3e7adf66 (the runner tested 8df67a34, an ancestor). No sub-agents, no send_message, no pull request, no deploy.

## Results

| # | Test (spec:line) | Cause found | What I changed | Desktop now | Phone now |
|---|---|---|---|---|---|
| 1 | c4-webhooks.spec.ts:51 "add an endpoint: the secret shows once, then only masked" | The spec expects `whsec_demo_hook-n<N>`. The product makes a random secret (`whsec_demo_` + 64 hex, sec-5, commit 01f5428b, hookSign.ts). The spec line was never updated for it on this branch. Commit f6e7a52c changed this one expectation to `/^whsec_demo_[0-9a-f]{64}$/`, but it is on claude/release-candidate-3 only, not on this branch. | Nothing. See "Test 1" below. | FAILS (unchanged) | FAILS (unchanged) |
| 2 | connectors.spec.ts:21 "eight connectors: map, demo run, supplier check, logs, explain" | The error log card had no heading. The restyle dropped the `h2` "Error log" and kept only the card's aria-label. | src/connectors/Logs.tsx: the error card now shows its own `SectionHeader` with the existing `e.title` text. Commit 7aa51d94. | PASS | PASS |
| 3 | setup-erp.spec.ts:32 "erp-ledger-teams-say-nothing-is-connected" | The posting-preview block (a kit Card) was named by its title "Posting preview, October 2026", so the region "Posting preview" matched two elements. The old block was an unnamed section. Fixing that exposed the same problem in the account-mapping card of the shared Accounting view (src/gexport/Accounting.tsx), which made "Account mapping" a duplicate landmark (axe landmark-unique). | src/setup/erp/Preview.tsx: `Block` is no longer named by its title (the heading stays). src/gexport/Accounting.tsx: `MapTable` card is no longer named by its title (the table region keeps "Account mapping"). Commit 6adffe91. | PASS | PASS |
| 4 | setup-structure.spec.ts:4 "setup-structure: jobs, letter preview, holidays, rules page" | On the phone the filter chips (including "Pension") are inside a closed popover filter sheet. The first `getByText("Pension")` match is that chip (a BUTTON, popover closed, hidden). On the desktop the same chip is inline and visible. | Nothing: the cause is in src/ui/templates/FilterList.tsx, which is outside my folders. | PASS | FAILS (blocked, see below) |

Words, figures, guards and who can open each page: unchanged in all edits. Each change is markup only (a heading added, or a name removed from a container). No money, switch, route or permission logic was touched.

## Test 1: why I did not make it pass

The brief asks me to put back a secret that matches `/^whsec_demo_hook-n\d+$/`. I did not, because that would make the signing secret a value derived from the public endpoint id (`hook-n1`, `hook-n2`, ...). Anyone could then compute it. Sec-5 (01f5428b) removed exactly that, and the code comments say "Nothing can re-derive it". Putting it back would be a security regression, not a look-only fix.

The product is correct. Received value on the current build (both projects): `whsec_demo_7bed3fa0...d1a5d2` (64 hex), which matches sec-5.

Decision needed from the controller: bring commit f6e7a52c's one-line spec change (the regex becomes `/^whsec_demo_[0-9a-f]{64}$/`) onto this branch, or otherwise update the spec. I did not edit the spec, as the brief forbids.

## Test 4: why it is blocked

Cause (in ui/templates/FilterList.tsx, the shared template, which the brief keeps out of my reach): the restyle moved the segment chips into a `popover="auto"` filter sheet that is closed on the phone. The probe I ran (signed in as hr, 360 px phone viewport and 1280 px desktop viewport) shows: phone, first "Pension" match = BUTTON in a closed popover, not visible; desktop, same chip is visible inline.

Suggested fix for the owner of ui/templates (not done here): on narrow screens show the segment chips inline (as the old look did) or open the sheet by default in the test flow. Changing the Exclusions page would mean changing its wording or its filters, so I did not.

## Tests run (real exit codes)

Run on the preview server on port 4311 (E2E_PORT), built from this checkout. Port 4173 was not used.

- `pnpm -r typecheck`: exit 0 (run twice, the second after the last edit)
- `pnpm lines` (line length max 80): exit 0 (run twice)
- `pnpm vitest run` on the unit tests that name the changed folders (connectors-gaps, connectors-outbox, demo-connectors-plan, demo-connectors-state, erp-it-mask, gexport-rules, gexport-words): exit 0, 7 files, 75 tests passed
- `playwright test e2e/connectors.spec.ts e2e/setup-erp.spec.ts` (whole files, both projects): exit 0, 6 passed
- `playwright test e2e/setup-structure.spec.ts` (whole file): exit 1, 1 passed (desktop), 1 failed (phone: "Pension" hidden, test 4 above)
- `playwright test e2e/c4-webhooks.spec.ts -g "add an endpoint..."`: exit 1, both projects fail (test 1 above). I did not run the whole c4-webhooks file, since I made no change to its pages.
- Not run, as the brief says: whole shards, the link walk, golden. The golden text files contain no "Error log" line (checked), and the accessible-name removal does not change visible text, so I expect no golden text change. I did not check the golden aria-label listing.
- Screenshots and the no-dead-clicks self-tests: not run (not part of the flow-fixer brief).

## Notes

- Commit messages carry the session URL line only. I left out the model-name co-author line, because the rules forbid model identifiers in commits.
- A stray file `/tc.log` may exist outside the repo. My first typecheck command used an unset shell variable and wrote there. My attempt to delete it was blocked by a safety check and I did not retry. It is outside the repo and not committed; the user can delete it.
- No pull request. Pushed to claude/flowfix-w7 only.
