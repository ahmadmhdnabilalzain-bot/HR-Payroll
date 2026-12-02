STATUS: NOT DONE: the golden walk fails on the changed default-page text (listed below, not regenerated: goldens are not edited), and the added-lines list is capped at 20 entries, so two repeated lines ("Work", "Z") are not yet traced to their page.

# Walk fix 11: letters (branch claude/walkfix-11-letters)

Base: claude/v2-integration at c85585e. Commits: dad394f (the change), 41fd0bf (e2e and signer-switch fixes).

## Step 1: the life of a letter, as the code has it (before this change)

- **Who requests.** Staff ask from the request catalogue (`#/me/ask`, `asks/`), or HR has seeded paper letters (`demo-data/src/papers.ts`).
- **Who drafts.** Seeded paper letters start as `draft`. Catalogue letters are drafted by the requester (`ask-new`).
- **Who signs.** The signing table decides this (`demo-data/src/wpf-signing.ts`, lines 98-118). Salary certificate and visa letter need HR then the General manager; no-objection letter needs HR then GM; experience, bank, employment-proof and address-proof letters need HR only. Nothing in this change alters the table.
- **When it counts as issued.** Before: a paper letter when its step was `issued` (set by the GM's "Sign and issue"); a catalogue letter when its chain was ready (`progressOf` returned `ready`, which the employee downloaded at once). So there was no separate issue step and no "signed, not yet issued" stage.
- **Where the employee gets it.** The requester's request page (`asks/AskRecord.tsx`) for catalogue letters. Seeded paper letters have no employee download route in the code.
- **Status words before.** `people/papers/words.ts` `LETTER_STATUS`: draft "Draft", pending "For signature", issued "Issued", withdrawn "Withdrawn", returned "Returned", declined "Declined"; catalogue ready was read as "Ready: download".

### Findings reproduced from the code

**A (Hessa's salary certificate).** The list reads the store step (`people/papers/model.ts` `letterRows`), so the row shows "For signature". The document page (`docs/catalogue.ts`, the letter branch before this change) read the seed's `base`, so "Source: Draft, not yet issued" came from `base === "pending"`, while "Issued <date>" came from `r.issuedOn = l.requestedOn`. Two readers of two sources gave contradictory statements. Reproduced by code trace, not in a browser. The "Open" status named in the finding: the document page has no field that renders "Open" as a status; the only "Open" text on that path is the finder button (`swProMeDocs.docOpen`). Not reproduced.

**B (James Whitfield's experience letter).** The draft's only action on the document page was Share ("Send to a colleague"); HR had no issue path, because the catalogue has no issue step and the paper letter's only forward action was "Send for signature". The colleague list's notes read "(may not open this)".

## What changed (file:line, branch HEAD)

- `apps/web/src/people/papers/letter-status.ts` (new): one status derivation (`paperLetterState` l.24, `askLetterState` l.40, `needsSignatory`, `actionsFor` l.69 by status and seat, `LETTER_WORD` l.89), and the lifecycle in its header comment.
- `apps/web/src/people/papers/model.ts`: `letterRows` now derives every row's status, issue date (only once issued) and `needsSignatory`; `letterIsOpen` counts draft, for signature and signed.
- `apps/web/src/people/papers/words.ts`: `LETTER_STATUS` takes the five words from `LETTER_WORD`.
- `apps/web/src/people/papers/Letters.tsx`: list row and record page actions come from `actionsFor`; "Send for signature", "Issue to <name>", "Sign off", "Remind", "Withdraw"; the record page states who it waits for; the draft download label when not issued.
- `apps/web/src/asks/model.ts`: `progressOf` l.117 returns `issuedOn` (counts only once ready, l.145); the requester's notice for an issue; a finished letter notifies once, at issue.
- `apps/web/src/asks/AskRecord.tsx`: status word from `LETTER_WORD`; HR "Issue to <name>" once ready; requester download only once issued; unissued downloads are drafts; HR Remind and Withdraw while waiting.
- `apps/web/src/demo/asks-state.ts`: `AskVerdict` gains `issued`; a second issue mark is ignored.
- `apps/web/src/demo/papers-state.ts`: `paper-step` issued cannot repeat; new `paper-remind` action with an optional `letterReminders` list (kept out of the start state).
- `apps/web/src/people/papers/kernel.expect.ts` (new): declares the new `paper-remind` reducer for the kernel registry.
- `apps/web/src/demo/audit-gaps.ts` l.130-139: audit lines "people.letter-issued" and "people.letter-reminded". `apps/web/src/demo/audit-actions.ts`: catalogue issue line.
- `apps/web/src/demo/history-seed.ts` l.128-152: a finished seeded letter is recorded as issued on its last signature day, so the default demo's letter counts do not move.
- `apps/web/src/docs/catalogue.ts` l.227+: the letter's facts (issue date, status, source, draft flag) come from `letterRows`; a "Letter record" link is added.
- `apps/web/src/docs/DocPage.tsx` l.136: a draft's only download is "Download draft" (a copy marked "Draft, not issued"); the original is never offered.
- `apps/web/src/docs/Details.tsx`: a Status row; `Actions.tsx`: the colleague list says "can open it" / "cannot open it".
- `apps/web/src/people/papers/letter-pdf.ts`: the papers letter's PDF carries "Draft, not issued" until issued.
- `apps/web/src/me/requests-model.ts`, `item/resolve-people.ts`, `people/expiry/model.ts`: read the same status (the "waiting for a decision" count still counts for-signature letters only, as before).

## Text changed, per seat (default demo)

The golden walk (desktop, 1440x900) fails for both seats. Its diff output (capped at 20 per list) gives:

- **GM (gm.golden.txt):** removed "Sign and issue" (letters page, GM's row/record action is now "Sign off"); removed "Ready: download" (seeded history: the request now reads "Issued").
- **HR (hr.golden.txt):** removed "Ready: download".
- **Both seats, added (capped list, not yet traced):** repeated "Work" and "Z" lines. Not yet located on a page; needs the full diff.

Surfaces that change text without appearing in the golden walk: the document page of each paper letter (Status row; Source "Waiting for <name>" for Hessa and the NOC, "Draft, not yet issued" for the experience letter; no Issued date on unissued letters; a "Download draft" menu item instead of "Download original"); the colleague list on every document ("can open it"/"cannot open it" replaces "(may not open this)"); the notifications for seeded requests ("Your <name> is ready" becomes "Your <name> has been issued").

Counts that do not move in the default demo: HR "Waiting for a decision" (4), "letters not yet issued" (3), the letters open count, the verification codes.

## Tests

- New: `apps/web/tests/unit/letter-status.test.ts`, 27 tests: one status per seeded letter; the Hessa document page agrees with its row; actions by status and seat (HR sends, HR issues a draft that needs no signatory, HR issues a signed letter, HR cannot issue one waiting, the signatory signs, an employee has no actions, IT never issues); paper flow (GM signs, HR issues once, a second issue is ignored, reminders change no status, audit lines for issue and remind); catalogue flow (signed is not issued, the employee sees the same word and no issue date, HR issues once, an issue before every signature is ignored, the requester notice, the audit line).
- Updated with reasons (asks.test.ts; each expectation moves with the change):
  - "a salary certificate goes to Fatima, then Khalid": `pending` becomes `for-signature` (one status word; "pending" was an internal word).
  - "each signer gets a To do row in turn": a finished chain reads "Signed" (not "Ready: download") until HR issues; the letter row reads "signed" after the GM signs; the verification code appears only once issued; the requester's notice is "is signed" until issued.
- E2E updated with reasons: `e2e/papers.spec.ts` ("letter-requested-then-signed-by-the-general-manager") — the GM signs ("Sign off", was "Sign and issue"), the status reads "Signed", and no issue action is offered to the GM; `e2e/asks-bb1.spec.ts` ("salary certificate: employee asks, HR then the GM sign off") — HR issues the signed letter, and the employee sees "Issued" only after that.

## Exit codes

- `pnpm install --frozen-lockfile`: 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?`: 0.
- `rm -rf apps/web/e2e-progress; pnpm lines`: 0 ("line length ok (max 80)").
- `cd apps/web && npx vitest run tests/unit`: exit 0; 597 files passed, 7225 tests passed, 1 skipped.
- Letter e2e with `node scripts/e2e-shard.mjs serve --rebuild` on port 4273 (`E2E_BASE_URL`): `papers.spec.ts`, `asks-bb1.spec.ts`, `fix4.spec.ts`, `esign-d5.spec.ts`, desktop and phone: 34 passed, 1 failed, 7 skipped. The failure is `esign-d5.spec.ts` "the employee's Documents to sign and the To sign count on Home" on phone; the same test fails on the base commit c85585e, so it predates this change.
- `node scripts/e2e-shard.mjs golden`: exit failed (2 tests, both seats; the text diff above). Golden files untouched.

## Not done / open

- Golden walk: the controller should regenerate goldens with the full diff; the "Work"/"Z" lines need tracing.
- Phone esign test above: pre-existing.
- "Open" status on the document page: not reproduced.
- Employee view of seeded paper letters: no download route exists, so an employee cannot open a seeded letter even once it is issued. Catalogue letters work end to end.
- Print of the record PDF (`docs/record-pdf.ts`) is not drafted when the letter is unissued.
- Arabic strings added for every new word are marked for native review in the existing way (same files as the existing translations).
