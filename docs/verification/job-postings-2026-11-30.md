# Job postings, career page and pool match (2026-11-30)

## Built

Module `apps/web/src/postings/` (kernel module `postings`, one slice
`postLog`/`nextPost`, one action `postings`, section `careers`).

1. Job board postings. A board registry (`boards.ts`: id, name, kind,
   `build`) with one simulated Demo board; no real board is named. A
   posting record per open requisition per board: draft, posted, closed
   or failed with a reason code (no title, summary under 20 characters,
   no duties, no closing date, closing date passed). Post, Close and
   Repost, each with an audit line. HR acts, the General manager reads,
   every other role (IT included) is turned away.
2. Public career page `#/careers` and `#/careers/<requisition>`. App.tsx
   opens it before the sign-in check, outside the shell. It lists open
   requisitions HR marked published (closing date not passed), shows the
   job post (no pay, no staff names, no budget) and takes an application:
   name, email, phone, short note, pasted CV text and a consent tick. The
   reducer hands the application to the recruiting reducer, so a
   candidate (source "Career page") lands on the requisition's pipeline;
   one audit line says it came from the career page and names the
   candidate by reference only. English and Arabic with a language switch.
3. Pool and alumni match `#/people/recruiting/pool-match[/<requisition>]`.
   Rule (shown on the page): 40 same job, 15 per shared skill (max 3),
   15 same department, capped at 100; skills from a fixed table
   (`skills.ts`). Sources: talent pool (consented, keep-until not
   passed, not already on the requisition) and alumni (listed, flag on).
   Explain drawer lists every point. "Invite to apply" records the step
   and an audit line (reference only); nothing is sent.

Nav: `src/nav/areas/postings.ts` (people.rec-postings,
people.rec-pool-match, group hiring, HR and GM). Postings route
`#/people/recruiting/postings`.

## Shared files touched (additive)

- `apps/web/src/App.tsx` (5 lines: public `careers` early return)
- `apps/web/src/people/People.tsx` (3 lines: hand two recruiting
  sub-screens to the postings module; `recruiting/**` untouched)
- `apps/web/src/i18n/en/index.ts`, `ar/index.ts` (one import and one
  key each)
- `apps/web/scripts/e2e-shards.mjs` (`job-postings` in `people`)
- `apps/web/tests/unit/kernel-registry.test.ts` (ADDED lists: two
  areas, section `careers`, reducer `postings`, state keys, slices 17)

## Tests

- `tests/unit/postings.test.ts` (17 tests): board rules, record folds,
  post/close/repost with audit, failed reason, access, career page
  list (no pay), application creates a candidate and audit without PII,
  headline waiting count unchanged, form checks, match scoring, consent
  filtering, invite audit, Arabic key and placeholder parity.
- `e2e/job-postings.spec.ts` (people shard): signed-out career page
  loads, apply, Arabic and RTL, HR finds the candidate; HR post, close,
  repost, explain drawer, invite; IT turned away. NOT RUN (no e2e on this
  machine); the controller runs it after the merge.

## What remains

- Job post text (summary, duties) comes from the demo data and is English
  only; the page chrome, form, errors and match screens are bilingual.
- Arabic strings need native review (flagged in the files).
- No hub link added (the two screens are in the Recruiting tab group).
- Posting a requisition does not change the internal `published` flag;
  the career page keys on that flag, as the brief says.

## For LEDGER

Job postings, the career page and the pool and alumni match (module
`postings`). HR posts open requisitions to a simulated Demo board
(draft, posted, closed, failed with a reason), closes and reposts, with
an audit line each. `#/careers` opens without a sign-in, lists
published open requisitions with no pay, and takes an application that
becomes a "Career page" candidate on the pipeline. `#/people/recruiting/
pool-match` suggests talent pool and alumni people by a shown rule (same
job 40, shared skills 15 each up to three, same department 15) with an
explain drawer, and Invite to apply records an audit line; nothing is
sent. English and Arabic. No headline figure moves.
