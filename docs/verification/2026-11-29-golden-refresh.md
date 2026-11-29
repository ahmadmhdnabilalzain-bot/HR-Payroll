# Golden text refresh and tenant words (29 Nov 2026)

The HR and General manager golden files (`apps/web/e2e/golden/*.golden.txt`)
were stale before this work: merges since they were written (the density,
reflect and people-overlay work) added or reworded text. They were
regenerated from a fresh build of the final tree (one Playwright run, one
worker, trace off, its own port).

## Method

1. Built the tree before any edit of this work (commit `ba2eee4a`), ran the
   golden walk, and kept the result as "head".
2. Built the final tree (after the tenant-words change) and ran the same
   walk, "final".
3. Compared: head against the committed files (what the merges changed) and
   final against head (what this work changed).

## Result

- final against head: no difference, HR and GM (301 routes each). The demo
  bank's rendered text is unchanged by the tenant-words work.
- head against committed: 300 routes changed in HR (296 in GM), all by these
  lines (every line explained, none left over):

| Change | Lines | Likely cause (read from the wording, not traced to a commit) |
|---|---|---|
| tooltip "Every person, number and amount here is invented. Nothing is saved; reloading starts again." became "... Your entries are kept in this browser tab only." | 300 HR, 296 GM | entries now persist in the tab (persist work merged) |
| banner "Demo scene: sample data. Nothing here is filed, sent or kept after you reload." became "... entries stay in this browser tab only." | 7 each | same |
| `#/setup/data/location`: "Not set up yet: nothing is saved, and a reload starts the story again." became "... entries stay in this browser tab only." | 1 each | same |
| `#/pay-run/gate/holds`: "it is marked do not pay on the salary file list until it is released" became "it leaves the salary file and counts as held out until it is released" | 1 each | pay-side holds merge |
| `#/pay-run/review`: three new lines ("Agreed for the November 2026 run", "Decisions made since the run was prepared...", "Nothing yet. A signed-off expense claim, correction, bonus, loan or recovered fine shows here.") | 3 each | pay-side decisions section merged |
| `#/people`: "Add employee" | 1 (HR) | people-overlay merge |

Nothing could not be explained.

## Tenant words (what the golden cannot see)

The golden walks the demo bank only. The other tenants are covered by
`tenant-forbidden.test.ts` (names, codes, places and client-bank words in
the English and Arabic catalogues and in the whole demo data, with
accessors called), `tenant-words-follow.test.ts` (a tenant with other
salary-file, employer and payroll-bank words reads them) and, in the data
package, `words-load.test.ts` and `words-lazy.test.ts` (no word is read or
captured when a module loads). The browser leak scan for the other tenants
(T4) was not run.
