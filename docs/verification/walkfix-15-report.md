STATUS: NOT DONE: the golden shard fails (rail badge names are new golden text, goldens not edited) and one phone e2e test (privacy-removal) fails on a button name that this change does not touch; base not checked.

# Walk fix 15: navigation (rail, phone bar, Me, More sheet, pay run)

Branch `claude/walkfix-15-nav`. Commits: `5258f4d`-based work, then the e2e
and text record commit `6fa6eda`. No pull request, no deploy.

## Per-seat rail table

Before (from the probe on the base code; the "Pay" target for employee and
finance was the employee's own payslip page):

| Seat | Entries (label -> target) |
| --- | --- |
| Employee | Home -> #/home; Pay -> #/people/<id>/payslip; Operations -> #/time-off; Requests -> #/me/requests; Me -> #/people/team/org/<id> |
| Manager | Home; Pay -> payslip; Operations -> #/time-off; Requests -> #/time-off (same as Operations); Me -> org chart |
| HR | Home; Inbox -> #/home/tasks; People -> #/people; Operations -> #/time-off; Pay -> #/pay-run/review; Reports -> #/reports/summary; Setup -> #/setup |
| GM | as HR |
| IT | Home; Inbox; People -> #/people; Operations -> #/time-off; Reports -> #/reports/audit; Setup -> #/setup |
| Finance (employee + finance officer grant) | Home; People -> #/people/team/cost-centres; Operations -> #/time-off; Pay -> payslip; Reports -> #/reports/journal; Setup -> #/setup/erp; Requests -> #/me/requests (Me not on rail: 8 words) |

After:

| Seat | Entries (label -> target) |
| --- | --- |
| Employee | Home; Pay -> "My payslips" -> #/me/payslips; Time off -> #/time-off; Requests -> #/s/requests; Me -> #/me |
| Manager | Home; Pay -> #/s/pay; Operations -> #/s/time; Requests -> #/s/requests; Me -> #/me |
| HR | Home; Inbox -> #/home/tasks; People -> #/s/people; Operations -> #/s/time; Pay -> #/s/pay; Reports -> #/s/reports; Setup -> #/s/setup |
| GM | as HR |
| IT | Home; Inbox; People -> #/s/people; Operations -> #/s/time; Reports -> #/s/reports; Setup -> #/s/setup |
| Finance | Home; People -> #/s/people; Time off -> #/time-off; Pay -> #/s/pay; Reports -> #/s/reports; Setup -> #/s/setup; Requests -> #/s/requests (Me not on rail) |

Rail order is unchanged. Every target on a seat is unique (unit test).

Decisions behind the table (say so if you want them otherwise):
- A section word opens its hub `#/s/<word>`, titled with the word, so the
  badge's count is explained by the page (requirement 3). This moves HR's
  People, Pay, Reports and Setup one step further from their old first pages.
- Employee and finance get Time off (no operations pages); the hub
  check is `role !== "employee"`.
- A staff Pay (payslips only) opens the payslips page, labelled "My payslips".

## What changed (file:line, from the code as committed)

- `apps/web/src/nav/rail.ts:57` `hasOpsHub`; `:72` `railTarget` (the one table:
  route, title key, count kind); `:127` `railRoute`; `:132` `railCount`;
  `:161` `railCountKey`. Labels in `railFor` come from `railTarget(...).title`.
- `apps/web/src/nav/registry.ts:197` `wordOfRoute` reads `#/s/<word>` as that word.
- `apps/web/src/nav/personal.ts:20` `PERSONAL` groups (new file);
  `:40` `personalFor` (reachable areas per group).
- `apps/web/src/nav/indexStore.ts:27` `openMore`, `:46` `useIndexMore` (new).
- `apps/web/src/nav/IndexSheet.tsx:67` personal mode; `:236` `PersonalMain`
  (personal groups, then "All pages" which opens the full list and its filter).
- `apps/web/src/nav/IndexSheet.module.css` `.quiet` min-height 40 -> 44 px.
- `apps/web/src/me/MeHome.tsx` and `MeHome.module.css` (new): the Me landing
  page with counts per link. `apps/web/src/me/Me.tsx:34` routes `#/me` to it.
- `apps/web/src/shell/Rail.tsx`: links from `railRoute`; badge names via
  `countName` (`:168`); the index button is always shown.
- `apps/web/src/shell/Rail.module.css` `.index` (`:146`): static, 44 px,
  visible on every device (was hover-only and 32 px).
- `apps/web/src/shell/TopBar.tsx:82` `PhoneTabs`: bar links from `railRoute`
  (`:95`); More opens `openMore` (`:107`).
- `apps/web/src/payrun/PayRun.tsx:111` and `:126`: "Checks before pay" link
  for seats that may open pay.gate (HR, GM); `PayRun.module.css` `.gateLink`.
- i18n `en|ar/nav.ts` (personal headings, personalHead), `en|ar/shell.ts`
  (countDecisions, countLeave, countSection). Arabic marked for review.
- `apps/web/src/i18n/LocaleProvider.tsx`: `Locale` exported (type only).

## Rule checks

- Route guard, seat rules, page access: untouched. A unit test checks each
  rail target is one `mayOpen` allows for its seat.
- Hover: `.index:hover` and `.link:hover` sit inside `@media (hover: hover)`;
  nothing is reachable by hover alone.
- Tap targets 44 px: rail index button, MeHome links, Checks link, More "All pages".
- Type sizes: tokens only (13, 15 px).
- Figures: unchanged, except the employee's Time off badge (was 3, the
  employee's own time-card corrections; not on the Time off page). Per
  requirement 3 the badge now counts only leave requests, so employee shows none.
  Manager's Me badge stays 2, now counted from the Me page's own items.
- `pnpm lines`: 80-column limit ok.

## Tests

New:
- `apps/web/tests/unit/nav-walkfix.test.ts` (31 tests): per seat, no shared
  targets; each label is the target's title key; every target passes `mayOpen`;
  badge names; Me opens `#/me`; personal order; More sheet personal items first;
  HR and GM may open pay.gate, employee may not.
- `apps/web/e2e/walkfix-15-nav.spec.ts` (5 tests, registered in the `core`
  shard in `e2e/shards.d/shell.json`): employee Time off; Me page and its groups;
  manager Operations and Requests differ; HR Checks before pay; phone More sheet
  opens on My payslips with All pages.

Existing tests changed: none so far. No existing test clicked the employee's
"Operations" or the manager's "Requests", so no expectation was rewritten.
No test was skipped, deleted or weakened. No allow-list or baseline entry was added.

## Text changed, per seat

Full list with Arabic in `docs/design/visual-v2/text-changes.md` (last section).
- Employee: rail and phone bar "Operations" -> "Time off"; "Pay" -> "My payslips".
- Manager, HR, GM, IT, finance: no rail label changes.
- Employee, manager, finance: new Me page (headings My pay, My time, My requests,
  My record, My team; link counts); phone More sheet with "Your pages" and "All pages".
- HR and GM: "Checks before pay" link on the pay run page.
- Every seat: badge accessible names ("N decisions waiting", "N leave requests
  waiting", "N waiting in <section>"); not visible text, but golden reads them.

## Golden

`e2e/golden` was not edited. The golden text walk (`golden-text.spec.ts`, desktop)
fails for hr and gm. The diff is the new badge names (`[aria-label] 10 waiting
in Reports` etc.) and the old "N waiting" names removed. The added lines
"Work" and "Z" also appear in the diff; they are the visual-v2 rail group label
and the company monogram from `text-changes.md`, and I have not confirmed on the
base commit whether the golden already lacked them. The controller should
regenerate the golden with figure proof.

## Exit codes

| Check | Exit |
| --- | --- |
| `pnpm install --frozen-lockfile` | 0 |
| `pnpm -r typecheck` | 0 (also 0 on the final code) |
| `rm -rf apps/web/e2e-progress; pnpm lines` | 0 |
| `npx vitest run` on 31 nav, shell, registry, seat, route, phone, rail, index, walkfix and related files (final code) | 0 (352 tests) |
| `E2E_PORT=4311 node scripts/e2e-shard.mjs serve` | 0 |
| `e2e/phone-no-sideways.spec.ts`, phone project | 0 (24 pass) |
| `e2e/no-dead-clicks.spec.ts`, `--grep self-test`, desktop | 0 (3 pass) |
| `node scripts/e2e-shard.mjs nodead-home` | 0 (7 pass) |
| `e2e/walkfix-15-nav.spec.ts`, desktop and phone | 0 (5 pass) |
| `node scripts/e2e-shard.mjs core --resume` | 1: 219 passed, 1 failed |
| `node scripts/e2e-shard.mjs golden` | 1: 2 failed (hr, gm; text diff above) |

The one `core` failure: `e2e/privacy-removal.spec.ts:42` (phone) waits for
`button /^Answered/`. The page's button is named "1 Answered: show these"
(the count is in the name). Failed on reruns. This change does not touch the
privacy request view. I did not check it on the base commit, and I did not
change the test.

## Not done

- Golden regeneration (controller task; the diff is listed above).
- The privacy-removal button name: confirm on the base commit whether it already failed.
- The phone bar label "My payslips" has not been visually checked at 360 px.
- Pre-existing "Work" and "Z" golden lines: confirm on the base commit.
