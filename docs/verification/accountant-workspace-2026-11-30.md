# Accountant workspace, 2026-11-30

## Built

New kernel module `apps/web/src/accountant/`. An outside accountant is given a
time-boxed, read-only window with comments; the finance officer (or HR / GM)
shares closed periods, system-posted journals and four company-level reports.
It follows the auditor mechanism (grant, end date, end now, undo toasts, view
log, stamped changes) but is its own slice (`acct*` keys, 15 `acct-*` actions),
so the auditor's code is untouched.

Routes (section `accountant`, area `accountant.workspace` in Reports, Finance
links; also on the finance officer seat in `nav/seats.ts`):

- `#/accountant` finance page: status, window, shared items with open-comment
  counts, time box (give, extend, revoke now, undo each), view log.
- `#/accountant/item/<shareId>` shared item with thread; finance replies and
  marks resolved or reopens.
- `#/accountant/room` the accountant's own view (a preview, as the auditor's
  room is). After the end date, or once revoked, it shows "This workspace has
  ended" and lists nothing. A new accountant comment reopens a resolved thread.

Safety: IT is outside (route guard, `noIt`, `maySee`). Item views use the
existing `ReportPage` and `Money`, so Hide amounts masks everywhere. Only
`pay-run`, `salary-file` and `stmt-match` system journals are offered (never a
settlement or manual journal, which can name a person). Journal lines show
account, debit and credit only: no department, note or person. Each shared
total has an explain drawer (sum of lines / of journals). Every action,
including each undo, writes an audit line with no amount and no comment text.
No new numbers on default pages (state starts empty). Words are bilingual pairs
in `accountant/words.ts` (NEEDS NATIVE REVIEW), no "approved".

## Tests

- `apps/web/tests/unit/accountant.test.ts` (time box, reducer, audit lines,
  access, words parity). Registered in `tests/unit/kernel-registry.test.ts`
  (ADDED areas, sections, reducers, stateKeys, slices 17).
- `apps/web/e2e/accountant-workspace.spec.ts` in the `requests` shard. UNRUN.
- `pnpm e2e:shard verify` currently fails for an unrelated pre-existing
  duplicate title (session-reminder spec, shards core and session).

## Remains

- Arabic strings need a native review.
- The accountant has no sign-in; the room is a preview by a manager role.
- Report shares are references (title and line), not report data.
- Not added to leak-routes or blank-pages lists.

## LEDGER paragraph (paste)

24dx Accountant workspace. New module `src/accountant/` (section
`#/accountant`, area `accountant.workspace`, finance seat grant). An outside
accountant gets a time-boxed read-only window (start and end from the demo
clock, max 180 days; extend and revoke now both stamped, audited and
undoable). The finance officer, HR or GM shares closed periods, system-posted
journals and four company-level reports with a note; the accountant reads
them in existing report pages (Hide amounts honoured, explain drawer on each
total, no personal data, IT outside) and comments; finance replies and marks
threads resolved. After the end date the accountant's view says "This
workspace has ended" and shows nothing. Unit and e2e tests added (e2e
unrun).
