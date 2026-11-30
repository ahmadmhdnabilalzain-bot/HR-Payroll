# Bank feeds (Demo feed), 30 November 2026

Branch `claude/build-finance-b-feed`. Not pushed, no pull request.

## Built

- Engine port `packages/engine/src/bankfeed`: `describe`, `pull(since)`
  (statement lines, inclusive of `since`, oldest first) and `status`. No
  credential in any type: a live connector carries only the NAME of a
  secret (`secretRef`, checked as an upper-case name by
  `parseFeedSetting`). `liveFeed` refuses with `NOT_CONNECTED` until a
  `FeedTransport` exists; no bank is assumed. `dedupe` keeps a bank
  reference once.
- Demo feed (`demoFeed`): deterministic, no clock, no randomness, no
  network. Labelled "Demo feed" on every screen, which says plainly that
  nothing real is contacted. It hands over the lines of the
  reconciliation's own October statement (the fictional "Zarqan Demo
  Bank" payroll account), so the reconciliation's statement model is
  reused.
- Web module `apps/web/src/bankfeed` (slice `bankFeed`, action
  `feed-pull`, append-only log of each read: counts only, no amount,
  account or name). "Read the feed" on the reconciliation's load card
  delivers the lines and matches them at once; a second read starts from
  the last day read, so that day is repeated and every repeated reference
  is skipped. A statement already loaded from a file makes the feed's
  lines duplicates.
- Status page `#/ledger/feed` (Reports, Finance links, "Bank feeds"; HR
  and General manager, IT outside): one card per feed (Demo feed, Live
  bank feed which says Not connected), figures last read (the AS_OF
  clock), lines received, lines already matched (read live from the
  reconciliation), duplicates skipped, errors, each with an Explain
  drawer listing the reads behind it; a log of reads; a "Try the live
  feed" button that records the NOT_CONNECTED refusal as an error.
- Reconciliation page: "Read the feed" beside "Load and match", a link to
  Bank feeds, and a "Demo feed" tag on each line that arrived by feed.
- Audit: one line per read (`pay.bank-feed-read`, `pay.bank-feed-failed`),
  naming who and the counts, never a reference or an amount. Arabic for
  every string (marked for native review).

## Not changed

Headline payroll figures, the reconciliation's matching and its sign-off
(`e2e/recon.spec.ts` passes unchanged). No decision is added, so "Waiting
for a decision" does not move. The one repeated bank reference in the
October statement (the bank's own duplicate) counts as a duplicate skipped
on the first read; the reconciliation still lists it as its own exception.

## Tests

- `packages/engine/tests/bank-feed.test.ts` (port, demo, refusal, secret
  name, dedupe).
- `apps/web/tests/unit/bankfeed-rules.test.ts` (log, figures, audit,
  words parity, no claims); `kernel-registry.test.ts` lists the new area,
  action, state key and slice (now 17).
- `apps/web/e2e/bank-feed.spec.ts` in the `ledger` shard, desktop and
  phone; `e2e/recon.spec.ts` re-run alongside.

## What remains

- A real connector: needs a named bank and a `FeedTransport`.
- Finance seats are not given the Bank feeds page (the shared seat list in
  `nav/seats.ts` was left alone); HR and the General manager see it.
- The `pull` of a live feed is one-shot; paging and retries are for the
  transport.
