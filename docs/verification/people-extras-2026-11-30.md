# People extras: verification note (30 Nov 2026)

Branch claude/build-people-extras. Five modules, all browser-only demo
data ('Zarqan Demo Bank'); nothing is sent anywhere.

## What was built
- Learning (apps/web/src/learning): catalogue, assign or enrol, paths,
  completion with proof, certificates, expiring trainings, manager view,
  reports. Routes #/learning, /catalogue, /paths, /review, /expiring,
  /certificates, /reports, /mine. Employees now reach the catalogue and
  paths (needed for self-enrol). Full note: learning-2026-11-30.md.
- Engagement (src/engage): survey builder (anonymous option with a
  minimum group size), results by team after close, kudos wall with
  categories, Home tile, profile section. No cash value. Routes #/engage.
- 360 feedback and nine-box (src/review360): raters chosen by manager
  and HR, anonymous aggregation with a minimum rater count, feeds the
  appraisal cycle (Nine-box tab, read-only feedback line). Routes
  #/review360 and the appraisal cycle tab.
- Scheduled reports (src/schedule): schedules for 11 reports, list, run
  log, 'queued to the in-app inbox' (no email claim). Routes #/schedule.
- Assistant and receipts (src/assist): rule-based answers from the
  person's own records with the rule shown (no generative AI claim);
  receipt text scanner into a draft claim. Routes #/assist/ask, /rules,
  /scan, /reports.

## Fixes made on resume
- Merged-tree type errors (assist.spec syntax, learning and 360 tests).
- Security review: a subject can no longer reach the rater chooser
  (mayChoose excludes the subject); a rater cannot be removed once any
  answer exists, and answered/waiting status is shown to HR only, so
  the pooled aggregate cannot be differenced. Unit tests added.
- Recognition Home tile reflected in home-board and tenant tests; blurbs
  for assist.reports and assist.rules; leak-route lists regenerated.

## Checks run on the final tree
- pnpm lines: ok. pnpm -r typecheck: ok.
- npx vitest run tests/unit: all pass.
- e2e (preview on 4391, workers 1, desktop and phone): learning 9
  passed, assist 24 passed, engage + review360 + scheduled-reports 53
  passed; neighbours home-people-d, okr, appraisals, talent,
  policies-h15 48 passed.
- Golden text (desktop hr, gm) differs from the stored files, by added
  text only: the Recognition tile and wall link on Home, the Nine-box
  tab, the Assistant pages, and 'All 12 priorities' becoming 13 (8 to 9
  for gm). Reviewed: no money figure appears in the diff and nothing
  else is removed. The golden files are NOT rewritten here, so parallel
  branches do not conflict; the controller regenerates them once after
  merging (GOLDEN_WRITE=1, see golden-text.spec.ts).

## What remains
- `pnpm e2e:shard verify` fails on the controller branch itself, not on
  these modules: session-reminder.spec.ts is in two shards (core,
  session) and waiting-count.spec.ts is in none. The controller owns
  e2e-shards.mjs for those.
- Arabic text is authored by Claude and needs native review.
- Receipt scanner reads text only; photos and PDFs are refused with a
  link to Read a document.
